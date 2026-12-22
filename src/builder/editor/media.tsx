import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Film, FolderOpen, ImageIcon, Link2, Loader2, Trash2, Upload, X } from 'lucide-react';
import { SAMPLE_IMAGES } from '../registry';
import { deleteMedia, listMedia, uploadMedia, type MediaAsset } from '../store';
import { isVideoSrc, useResolvedSrc } from '../render/primitives';
import { Modal, ui } from './ui';

type Accept = 'image' | 'video' | 'any';

export interface EditorServices {
  pickMedia: (accept: Accept) => Promise<string | null>;
  upload: (file: File) => Promise<string | null>;
  notify: (text: string, type?: 'ok' | 'err') => void;
  linkOptions: { label: string; value: string }[];
}

export const ServicesContext = createContext<EditorServices | null>(null);
export const useServices = () => useContext(ServicesContext)!;

// --------------------------------------------------------------- Thumbnail

export function Thumb({ src, className = '' }: { src: string; className?: string }) {
  const resolved = useResolvedSrc(src);
  if (!src) return <div className={`flex items-center justify-center bg-zinc-950 text-zinc-600 ${className}`}><ImageIcon className="w-5 h-5" /></div>;
  if (isVideoSrc(src)) {
    const yt = src.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/);
    if (yt) return <img src={`https://i.ytimg.com/vi/${yt[1]}/mqdefault.jpg`} alt="" className={`object-cover ${className}`} />;
    if (/vimeo\.com/.test(src)) return <div className={`flex items-center justify-center bg-zinc-950 text-zinc-400 ${className}`}><Film className="w-5 h-5" /></div>;
    return <video src={resolved} muted className={`object-cover bg-black ${className}`} />;
  }
  return resolved ? <img src={resolved} alt="" className={`object-cover ${className}`} referrerPolicy="no-referrer" /> : <div className={`bg-zinc-800 animate-pulse ${className}`} />;
}

// --------------------------------------------------------------- Library modal

export function MediaLibrary({ accept, onPick, onClose }: { accept: Accept; onPick?: (src: string) => void; onClose: () => void }) {
  const { notify } = useServices();
  const [assets, setAssets] = useState<MediaAsset[] | null>(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState<{ name: string; pct: number }[]>([]);
  const [url, setUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    listMedia()
      .then(setAssets)
      .catch((e) => {
        console.error(e);
        setAssets([]);
        setError('Could not load the media library. Check that the latest Firestore rules are deployed.');
      });
  }, []);
  useEffect(refresh, [refresh]);

  const handleFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      setUploading((u) => [...u, { name: file.name, pct: 0 }]);
      try {
        const asset = await uploadMedia(file, (pct) => setUploading((u) => u.map((x) => (x.name === file.name ? { ...x, pct } : x))));
        setAssets((a) => [asset, ...(a || [])]);
        notify(`Uploaded ${file.name}`);
      } catch (e) {
        notify(e instanceof Error ? e.message : 'Upload failed', 'err');
      } finally {
        setUploading((u) => u.filter((x) => x.name !== file.name));
      }
    }
  };

  const visible = (assets || []).filter((a) => accept === 'any' || a.kind === accept);
  const samples = Object.values(SAMPLE_IMAGES);

  return (
    <Modal title={onPick ? 'Choose media' : 'Media library'} onClose={onClose} wide>
      <div
        className="p-5 space-y-5"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
        }}
      >
        <div className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${dragOver ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-700'}`}>
          <Upload className="w-6 h-6 mx-auto text-zinc-500" />
          <p className="mt-2 text-sm text-zinc-300">Drag photos or videos here, or</p>
          <button type="button" onClick={() => fileRef.current?.click()} className={`${ui.btn} ${ui.btnPrimary} mt-3`}>
            Choose files
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : 'image/*,video/*'}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <p className="mt-3 text-[11px] text-zinc-500">Images are optimised automatically. For long videos, YouTube or Vimeo links play best.</p>
        </div>

        {onPick && (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input className={`${ui.input} pl-8`} placeholder="…or paste a link (image URL, YouTube, Vimeo, MP4)" value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
            <button type="button" disabled={!url.trim()} onClick={() => onPick(url.trim())} className={`${ui.btn} ${ui.btnOutline}`}>
              Use link
            </button>
          </div>
        )}

        {uploading.map((u) => (
          <div key={u.name} className="flex items-center gap-3 text-xs text-zinc-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="flex-1 truncate">{u.name}</span>
            <span className="w-24 h-1.5 rounded bg-zinc-800 overflow-hidden">
              <span className="block h-full bg-blue-500 transition-all" style={{ width: `${u.pct}%` }} />
            </span>
          </div>
        ))}

        {error && <p className="text-xs text-rose-300">{error}</p>}

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">Your uploads</h3>
          {assets === null ? (
            <p className="text-xs text-zinc-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading…</p>
          ) : visible.length === 0 ? (
            <p className="text-xs text-zinc-500">Nothing uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {visible.map((a) => (
                <div key={a.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onPick?.(a.src)}
                    className={`block w-full aspect-square rounded-md overflow-hidden border border-zinc-800 ${onPick ? 'hover:border-blue-500 cursor-pointer' : 'cursor-default'}`}
                    title={a.name}
                  >
                    <Thumb src={a.kind === 'video' ? a.src : a.preview || a.src} className="w-full h-full" />
                  </button>
                  <button
                    type="button"
                    title="Delete from library"
                    onClick={async () => {
                      if (!confirm(`Delete "${a.name}"? Sections using it will show an empty placeholder.`)) return;
                      try {
                        await deleteMedia(a);
                        setAssets((list) => (list || []).filter((x) => x.id !== a.id));
                      } catch (e) {
                        notify(e instanceof Error ? e.message : 'Delete failed', 'err');
                      }
                    }}
                    className="absolute top-1 right-1 hidden group-hover:flex w-6 h-6 items-center justify-center rounded bg-black/70 text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <p className="mt-1 text-[10px] text-zinc-500 truncate">{a.name}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {onPick && accept !== 'video' && (
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">Built-in images</h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {samples.map((s) => (
                <button key={s} type="button" onClick={() => onPick(s)} className="aspect-square rounded-md overflow-hidden border border-zinc-800 hover:border-blue-500 cursor-pointer">
                  <Thumb src={s} className="w-full h-full" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

// --------------------------------------------------------------- Field

export function MediaInput({ label, value, accept, onChange }: { label: string; value: string | undefined; accept: Accept; onChange: (v: string) => void }) {
  const { pickMedia, upload } = useServices();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const doUpload = async (file: File) => {
    setBusy(true);
    const src = await upload(file);
    setBusy(false);
    if (src) onChange(src);
  };

  return (
    <div>
      <span className={ui.label}>{label}</span>
      <div
        className={`flex gap-2.5 rounded-md p-1.5 border ${over ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-800 bg-zinc-950'}`}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          setOver(false);
          const f = e.dataTransfer.files[0];
          if (f) {
            e.preventDefault();
            void doUpload(f);
          }
        }}
      >
        <button type="button" onClick={async () => { const v = await pickMedia(accept); if (v !== null) onChange(v); }} className="relative w-16 h-12 shrink-0 rounded overflow-hidden cursor-pointer border border-zinc-800 hover:border-blue-500">
          <Thumb src={value || ''} className="w-full h-full" />
          {busy && <span className="absolute inset-0 flex items-center justify-center bg-black/60"><Loader2 className="w-4 h-4 animate-spin text-white" /></span>}
        </button>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex gap-1">
            <button type="button" onClick={() => fileRef.current?.click()} className={`${ui.btn} ${ui.btnOutline} !px-2 !py-1 flex-1`} disabled={busy}>
              <Upload className="w-3 h-3" /> Upload
            </button>
            <button type="button" onClick={async () => { const v = await pickMedia(accept); if (v !== null) onChange(v); }} className={`${ui.btn} ${ui.btnOutline} !px-2 !py-1 flex-1`}>
              <FolderOpen className="w-3 h-3" /> Library
            </button>
            {value && (
              <button type="button" onClick={() => onChange('')} className={ui.iconBtn} title="Remove">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <input
            className={`${ui.input} !py-1 !text-[11px]`}
            placeholder={accept === 'image' ? 'or paste image URL' : 'or paste URL / YouTube / Vimeo'}
            value={value?.startsWith('fsmedia://') ? 'Uploaded image' : value || ''}
            readOnly={value?.startsWith('fsmedia://')}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept={accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : 'image/*,video/*'}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doUpload(f);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

export function MediaPickerHost({ children, request, onDone }: { children?: ReactNode; request: { accept: Accept } | null; onDone: (src: string | null) => void }) {
  return (
    <>
      {children}
      {request && <MediaLibrary accept={request.accept} onPick={(src) => onDone(src)} onClose={() => onDone(null)} />}
    </>
  );
}
