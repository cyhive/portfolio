import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytesResumable } from 'firebase/storage';
import { app, auth, db } from '../lib/firebase';
import type { Page, SiteSettings, SiteState } from './types';
import { uid } from './utils';

const MAX_DOC_CHARS = 900_000;

// ---------------- Site (pages + settings) ----------------

export async function loadPublishedSite(): Promise<SiteState | null> {
  const settingsSnap = await getDoc(doc(db, 'builder', 'settings'));
  if (!settingsSnap.exists()) return null;
  const settings = JSON.parse(settingsSnap.data().data as string) as SiteSettings;
  const pagesSnap = await getDocs(query(collection(db, 'pages'), orderBy('order', 'asc'), limit(100)));
  const pages = pagesSnap.docs.map((d) => ({ ...(JSON.parse(d.data().data as string) as Page), id: d.id }));
  if (pages.length === 0) return null;
  return { settings, pages };
}

export async function publishSite(state: SiteState, previousPageIds: string[]): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in again to publish.');

  const settingsJson = JSON.stringify(state.settings);
  if (settingsJson.length > MAX_DOC_CHARS) throw new Error('Site settings are too large to save.');

  const batch = writeBatch(db);
  batch.set(doc(db, 'builder', 'settings'), {
    data: settingsJson,
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  });

  state.pages.forEach((page, order) => {
    const json = JSON.stringify(page);
    if (json.length > MAX_DOC_CHARS) {
      throw new Error(
        `Page "${page.title}" is too large to save. Upload large images through the Media library instead of pasting them.`
      );
    }
    batch.set(doc(db, 'pages', page.id), {
      data: json,
      order,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid,
    });
  });

  const keep = new Set(state.pages.map((p) => p.id));
  previousPageIds.filter((id) => !keep.has(id)).forEach((id) => batch.delete(doc(db, 'pages', id)));

  await batch.commit();
}

// ---------------- Local draft (autosave) ----------------

const DRAFT_KEY = 'kinoframe-builder-draft-v1';

export function saveLocalDraft(state: SiteState) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: Date.now(), state }));
  } catch {
    // Quota exceeded – drafts are best-effort.
  }
}

export function loadLocalDraft(): { savedAt: number; state: SiteState } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

// ---------------- Media library ----------------

export interface MediaAsset {
  id: string;
  name: string;
  kind: 'image' | 'video' | 'file';
  src: string; // usable URL (storage URL or fsmedia://id)
  preview: string; // something an <img> can show directly
  mime: string;
  size: number;
}

const storage = getStorage(app);
storage.maxUploadRetryTime = 20_000;
storage.maxOperationRetryTime = 20_000;
let storageUnavailable = false;

const mediaCache = new Map<string, Promise<string>>();

/** Resolve fsmedia://<id> references (images stored inside Firestore). */
export function resolveMedia(src: string): Promise<string> {
  if (!src.startsWith('fsmedia://')) return Promise.resolve(src);
  const id = src.slice('fsmedia://'.length);
  let p = mediaCache.get(id);
  if (!p) {
    p = getDoc(doc(db, 'media', id))
      .then((snap) => (snap.exists() ? ((snap.data().data as string) || (snap.data().url as string) || '') : ''))
      .catch(() => '');
    mediaCache.set(id, p);
  }
  return p;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/** Shrink an image so it fits inside one Firestore document (< ~900 KB). */
async function compressImage(file: File): Promise<string> {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    const data = await readAsDataUrl(file);
    if (data.length < MAX_DOC_CHARS) return data;
    throw new Error('This file is too large. Please use an image under 600 KB.');
  }
  const bitmap = await createImageBitmap(file);
  let maxDim = 2000;
  let quality = 0.85;
  for (let attempt = 0; attempt < 8; attempt++) {
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/webp', quality);
    if (data.length < MAX_DOC_CHARS) return data;
    maxDim = Math.round(maxDim * 0.8);
    quality = Math.max(0.6, quality - 0.05);
  }
  throw new Error('Could not compress this image enough. Try a smaller file.');
}

function kindOf(file: File): MediaAsset['kind'] {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  return 'file';
}

async function uploadToStorage(file: File, onProgress?: (pct: number) => void): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const objectRef = ref(storage, `media/${Date.now()}-${safeName}`);
  const task = uploadBytesResumable(objectRef, file, { contentType: file.type });
  await new Promise<void>((resolve, reject) => {
    task.on(
      'state_changed',
      (s) => onProgress?.(Math.round((s.bytesTransferred / Math.max(1, s.totalBytes)) * 100)),
      reject,
      () => resolve()
    );
  });
  return getDownloadURL(objectRef);
}

export async function uploadMedia(file: File, onProgress?: (pct: number) => void): Promise<MediaAsset> {
  if (!auth.currentUser) throw new Error('Please sign in again to upload.');
  const kind = kindOf(file);
  const id = uid('m');
  let url = '';
  let data = '';

  if (!storageUnavailable) {
    try {
      url = await uploadToStorage(file, onProgress);
    } catch (err) {
      console.warn('Firebase Storage upload failed, falling back to Firestore:', err);
      storageUnavailable = true;
    }
  }

  if (!url) {
    if (kind !== 'image') {
      throw new Error(
        'Video files need Firebase Storage, which is not enabled for this project. Upload the video to YouTube or Vimeo and paste its link instead.'
      );
    }
    onProgress?.(50);
    data = await compressImage(file);
    onProgress?.(90);
  }

  await setDoc(doc(db, 'media', id), {
    name: file.name.slice(0, 200),
    kind,
    url,
    data,
    mime: file.type.slice(0, 100),
    size: file.size,
    createdAt: serverTimestamp(),
  });
  onProgress?.(100);

  const src = url || `fsmedia://${id}`;
  if (data) mediaCache.set(id, Promise.resolve(data));
  return { id, name: file.name, kind, src, preview: url || data, mime: file.type, size: file.size };
}

export async function listMedia(): Promise<MediaAsset[]> {
  const snap = await getDocs(query(collection(db, 'media'), orderBy('createdAt', 'desc'), limit(200)));
  return snap.docs.map((d) => {
    const v = d.data();
    if (v.data) mediaCache.set(d.id, Promise.resolve(v.data as string));
    return {
      id: d.id,
      name: v.name as string,
      kind: v.kind as MediaAsset['kind'],
      src: (v.url as string) || `fsmedia://${d.id}`,
      preview: (v.url as string) || (v.data as string),
      mime: v.mime as string,
      size: v.size as number,
    };
  });
}

export async function deleteMedia(asset: MediaAsset): Promise<void> {
  if (asset.src.startsWith('https://firebasestorage.googleapis.com')) {
    try {
      await deleteObject(ref(storage, asset.src));
    } catch {
      // Already gone or not ours – continue removing the record.
    }
  }
  await deleteDoc(doc(db, 'media', asset.id));
  mediaCache.delete(asset.id);
}
