import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_SERVICES,
  DEFAULT_SITE_PROFILE,
  DEFAULT_TESTIMONIALS,
  DEFAULT_VIDEOS,
} from '../data/defaults';
import {
  BLUEPRINT_LIMITS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  EMAIL_REGEX,
  isSafeMediaUrl,
  sanitizeIdSegment,
  type AdminMember,
  type ContactInquiry,
  type InquiryProjectType,
  type InquiryStatus,
  type ServiceItem,
  type SiteProfile,
  type Testimonial,
  type VideoCategory,
  type VideoProject,
} from '../types/portfolio';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function clampSocialUrl(val: string): string {
  const cleaned = val.trim().slice(0, BLUEPRINT_LIMITS.socialUrl);
  if (!cleaned) return '';
  if (cleaned.startsWith('https://') || cleaned.startsWith('http://')) {
    return cleaned;
  }
  return `https://${cleaned}`.slice(0, BLUEPRINT_LIMITS.socialUrl);
}

export function clampMediaUrl(val: string): string {
  const cleaned = val.trim().slice(0, BLUEPRINT_LIMITS.url);
  if (!cleaned) return '';
  if (isSafeMediaUrl(cleaned)) return cleaned;
  return `https://${cleaned}`.slice(0, BLUEPRINT_LIMITS.url);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

// ---------------- Username / password admin login ----------------

/**
 * The single admin login. The username maps to the owner's Firebase account email
 * (Firebase Authentication → Email/Password). Password resets only go to this email.
 */
export const ADMIN_USERNAMES: Record<string, string> = {
  admin: BOOTSTRAPPED_ADMIN_EMAIL,
};

export function usernameToEmail(identifier: string): string {
  const email = ADMIN_USERNAMES[identifier.trim().toLowerCase()];
  if (!email) throw new Error('Wrong username or password.');
  return email;
}

function friendlyAuthError(err: unknown): Error {
  const code = (err as { code?: string })?.code || '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Wrong username or password.',
    'auth/wrong-password': 'Wrong username or password.',
    'auth/user-not-found': 'Wrong username or password.',
    'auth/invalid-email': 'That email address is not valid.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes or reset your password.',
    'auth/email-already-in-use': 'An account already exists for this admin. Sign in, or use “Forgot password”.',
    'auth/weak-password': 'Password must be at least 8 characters.',
    'auth/operation-not-allowed': 'Email/password sign-in is not enabled. Turn it on in Firebase Console → Authentication → Sign-in method.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return new Error(map[code] || (err instanceof Error ? err.message : 'Sign-in failed.'));
}

export async function signInWithPassword(identifier: string, password: string) {
  const email = usernameToEmail(identifier);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await cred.user.reload();
    await cred.user.getIdToken(true); // pick up a fresh email_verified claim
    return cred.user;
  } catch (err) {
    throw friendlyAuthError(err);
  }
}

export async function sendAdminPasswordReset(identifier: string) {
  try {
    await sendPasswordResetEmail(auth, usernameToEmail(identifier));
  } catch (err) {
    throw friendlyAuthError(err);
  }
}

export async function resendVerificationEmail() {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}

export async function signOutUser() {
  return signOut(auth);
}

export async function checkIsAdminAllowlisted(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export interface PortfolioBundle {
  profile: SiteProfile;
  videos: VideoProject[];
  services: ServiceItem[];
  testimonials: Testimonial[];
  hasRemoteProfile: boolean;
  hasRemoteVideos: boolean;
  hasRemoteServices: boolean;
  hasRemoteTestimonials: boolean;
}

export async function fetchPublicPortfolio(): Promise<PortfolioBundle> {
  let profile = DEFAULT_SITE_PROFILE;
  let videos = DEFAULT_VIDEOS;
  let services = DEFAULT_SERVICES;
  let testimonials = DEFAULT_TESTIMONIALS;

  let hasRemoteProfile = false;
  let hasRemoteVideos = false;
  let hasRemoteServices = false;
  let hasRemoteTestimonials = false;

  try {
    const profileSnap = await getDoc(doc(db, 'site', 'profile'));
    if (profileSnap.exists()) {
      profile = { ...DEFAULT_SITE_PROFILE, ...(profileSnap.data() as SiteProfile) };
      hasRemoteProfile = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site/profile');
  }

  try {
    const videoQ = query(
      collection(db, 'videos'),
      orderBy('order', 'asc'),
      limit(40)
    );
    const snap = await getDocs(videoQ);
    if (!snap.empty) {
      videos = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VideoProject, 'id'>),
      }));
      hasRemoteVideos = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'videos');
  }

  try {
    const serviceQ = query(
      collection(db, 'services'),
      orderBy('order', 'asc'),
      limit(20)
    );
    const snap = await getDocs(serviceQ);
    if (!snap.empty) {
      services = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ServiceItem, 'id'>),
      }));
      hasRemoteServices = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }

  try {
    const testQ = query(
      collection(db, 'testimonials'),
      orderBy('order', 'asc'),
      limit(30)
    );
    const snap = await getDocs(testQ);
    if (!snap.empty) {
      testimonials = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Testimonial, 'id'>),
      }));
      hasRemoteTestimonials = true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'testimonials');
  }

  return {
    profile,
    videos,
    services,
    testimonials,
    hasRemoteProfile,
    hasRemoteVideos,
    hasRemoteServices,
    hasRemoteTestimonials,
  };
}

function buildSiteProfilePayload(input: SiteProfile, uid: string) {
  const email = clampStr(input.contactEmail, BLUEPRINT_LIMITS.email);
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid contact email address.');
  }
  const brandName = clampStr(input.brandName, BLUEPRINT_LIMITS.brandName);
  const editorName = clampStr(input.editorName, BLUEPRINT_LIMITS.editorName);
  const heroHeadline = clampStr(input.heroHeadline, BLUEPRINT_LIMITS.heroHeadline);
  if (!brandName || !editorName || !heroHeadline) {
    throw new Error('Brand name, editor name, and hero headline are required.');
  }

  return {
    brandName,
    editorName,
    heroKicker: clampStr(input.heroKicker, BLUEPRINT_LIMITS.heroKicker),
    heroHeadline,
    heroLead: clampStr(input.heroLead, BLUEPRINT_LIMITS.heroLead),
    heroImageUrl:
      clampMediaUrl(input.heroImageUrl) || DEFAULT_SITE_PROFILE.heroImageUrl,
    showreelUrl: clampMediaUrl(input.showreelUrl),
    showreelDuration: clampStr(input.showreelDuration, BLUEPRINT_LIMITS.duration),
    showreelCaption: clampStr(input.showreelCaption, BLUEPRINT_LIMITS.caption),
    aboutHeading: clampStr(input.aboutHeading, BLUEPRINT_LIMITS.aboutHeading),
    aboutBio: clampStr(input.aboutBio, BLUEPRINT_LIMITS.aboutBio),
    availabilityLabel: clampStr(
      input.availabilityLabel,
      BLUEPRINT_LIMITS.availabilityLabel
    ),
    location: clampStr(input.location, BLUEPRINT_LIMITS.location),
    contactEmail: email,
    instagramUrl: clampSocialUrl(input.instagramUrl),
    vimeoUrl: clampSocialUrl(input.vimeoUrl),
    youtubeUrl: clampSocialUrl(input.youtubeUrl),
    linkedinUrl: clampSocialUrl(input.linkedinUrl),
    stat1Value: clampStr(input.stat1Value, BLUEPRINT_LIMITS.statValue),
    stat1Label: clampStr(input.stat1Label, BLUEPRINT_LIMITS.statLabel),
    stat1Context: clampStr(input.stat1Context, BLUEPRINT_LIMITS.statContext),
    stat2Value: clampStr(input.stat2Value, BLUEPRINT_LIMITS.statValue),
    stat2Label: clampStr(input.stat2Label, BLUEPRINT_LIMITS.statLabel),
    stat2Context: clampStr(input.stat2Context, BLUEPRINT_LIMITS.statContext),
    stat3Value: clampStr(input.stat3Value, BLUEPRINT_LIMITS.statValue),
    stat3Label: clampStr(input.stat3Label, BLUEPRINT_LIMITS.statLabel),
    stat3Context: clampStr(input.stat3Context, BLUEPRINT_LIMITS.statContext),
    stat4Value: clampStr(input.stat4Value, BLUEPRINT_LIMITS.statValue),
    stat4Label: clampStr(input.stat4Label, BLUEPRINT_LIMITS.statLabel),
    stat4Context: clampStr(input.stat4Context, BLUEPRINT_LIMITS.statContext),
    footerNote: clampStr(input.footerNote, BLUEPRINT_LIMITS.footerNote),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
}

export async function saveSiteProfile(input: SiteProfile): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in as admin to save changes.');
  const payload = buildSiteProfilePayload(input, uid);
  const path = 'site/profile';
  try {
    const ref = doc(db, 'site', 'profile');
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveVideoProject(
  input: Omit<VideoProject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = input.id?.trim() || sanitizeIdSegment('vid');
  const title = clampStr(input.title, BLUEPRINT_LIMITS.videoTitle);
  const client = clampStr(input.client, BLUEPRINT_LIMITS.client);
  const year = clampStr(input.year, BLUEPRINT_LIMITS.year);
  const duration = clampStr(input.duration, BLUEPRINT_LIMITS.duration);
  const role = clampStr(input.role, BLUEPRINT_LIMITS.role);
  const summary = clampStr(input.summary, BLUEPRINT_LIMITS.summary);
  const thumbnailUrl = clampMediaUrl(input.thumbnailUrl);

  if (!title || !client || year.length < 4 || !duration || !role || !summary || !thumbnailUrl) {
    throw new Error('Please fill in all required project fields including a thumbnail.');
  }

  const baseData = {
    title,
    client,
    category: input.category as VideoCategory,
    year,
    duration,
    role,
    summary,
    outcome: clampStr(input.outcome, BLUEPRINT_LIMITS.outcome),
    videoUrl: clampMediaUrl(input.videoUrl),
    thumbnailUrl,
    tools: clampStr(input.tools, BLUEPRINT_LIMITS.tools),
    featured: Boolean(input.featured),
    order: Math.max(0, Math.min(999, Math.round(Number(input.order) || 0))),
    updatedAt: serverTimestamp(),
  };

  const path = `videos/${id}`;
  try {
    const ref = doc(db, 'videos', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVideoProject(id: string): Promise<void> {
  const path = `videos/${id}`;
  try {
    await deleteDoc(doc(db, 'videos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveServiceItem(
  input: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = input.id?.trim() || sanitizeIdSegment('svc');
  const number = clampStr(input.number, BLUEPRINT_LIMITS.serviceNumber);
  const title = clampStr(input.title, BLUEPRINT_LIMITS.serviceTitle);
  const description = clampStr(input.description, BLUEPRINT_LIMITS.serviceDescription);
  const deliverables = clampStr(input.deliverables, BLUEPRINT_LIMITS.deliverables);
  const turnaround = clampStr(input.turnaround, BLUEPRINT_LIMITS.turnaround);

  if (!number || !title || !description || !deliverables || !turnaround) {
    throw new Error('Please fill in all required service fields.');
  }

  const baseData = {
    number,
    title,
    description,
    deliverables,
    turnaround,
    order: Math.max(0, Math.min(999, Math.round(Number(input.order) || 0))),
    updatedAt: serverTimestamp(),
  };

  const path = `services/${id}`;
  try {
    const ref = doc(db, 'services', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteServiceItem(id: string): Promise<void> {
  const path = `services/${id}`;
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTestimonial(
  input: Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = input.id?.trim() || sanitizeIdSegment('rev');
  const quote = clampStr(input.quote, BLUEPRINT_LIMITS.quote);
  const authorName = clampStr(input.authorName, BLUEPRINT_LIMITS.authorName);
  const authorRole = clampStr(input.authorRole, BLUEPRINT_LIMITS.authorRole);
  const company = clampStr(input.company, BLUEPRINT_LIMITS.company);

  if (!quote || !authorName || !authorRole || !company) {
    throw new Error('Please fill in quote, name, role, and company.');
  }

  const baseData = {
    quote,
    authorName,
    authorRole,
    company,
    projectTitle: clampStr(input.projectTitle, BLUEPRINT_LIMITS.projectTitle),
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
    featured: Boolean(input.featured),
    order: Math.max(0, Math.min(999, Math.round(Number(input.order) || 0))),
    updatedAt: serverTimestamp(),
  };

  const path = `testimonials/${id}`;
  try {
    const ref = doc(db, 'testimonials', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTestimonial(id: string): Promise<void> {
  const path = `testimonials/${id}`;
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitContactInquiry(input: {
  name: string;
  email: string;
  company: string;
  projectType: InquiryProjectType;
  budgetRange: string;
  timeline: string;
  message: string;
}): Promise<string> {
  const id = sanitizeIdSegment('inq');
  const name = clampStr(input.name, BLUEPRINT_LIMITS.inquiryName);
  const email = clampStr(input.email, BLUEPRINT_LIMITS.email);
  const message = clampStr(input.message, BLUEPRINT_LIMITS.messageMax);

  if (!name) throw new Error('Please enter your name.');
  if (!EMAIL_REGEX.test(email)) throw new Error('Please enter a valid email address.');
  if (message.length < BLUEPRINT_LIMITS.messageMin) {
    throw new Error('Please tell me a bit more about your project (at least 5 characters).');
  }

  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      name,
      email,
      company: clampStr(input.company, BLUEPRINT_LIMITS.inquiryCompany),
      projectType: input.projectType,
      budgetRange: clampStr(input.budgetRange, BLUEPRINT_LIMITS.budgetRange),
      timeline: clampStr(input.timeline, BLUEPRINT_LIMITS.timeline),
      message,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchInquiries(): Promise<ContactInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ContactInquiry, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryStatus
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdmins(): Promise<AdminMember[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminMember, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminMember(input: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<void> {
  const uid = input.uid.trim();
  const email = clampStr(input.email, BLUEPRINT_LIMITS.email);
  const displayName = clampStr(input.displayName, 100);
  if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
    throw new Error('Please provide a valid Firebase User UID.');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please provide a valid email address.');
  }
  if (!displayName) {
    throw new Error('Please provide a display name.');
  }
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      email,
      displayName,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminMember(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterContent(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in is required to seed starter content.');

  const path = 'batch-seed';
  try {
    const batch = writeBatch(db);

    const profileRef = doc(db, 'site', 'profile');
    batch.set(profileRef, buildSiteProfilePayload(DEFAULT_SITE_PROFILE, uid));

    for (const vid of DEFAULT_VIDEOS) {
      const { id, ...rest } = vid;
      batch.set(doc(db, 'videos', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const svc of DEFAULT_SERVICES) {
      const { id, ...rest } = svc;
      batch.set(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const rev of DEFAULT_TESTIMONIALS) {
      const { id, ...rest } = rev;
      batch.set(doc(db, 'testimonials', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
