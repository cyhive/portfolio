import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Database,
  Film,
  Inbox,
  LayoutTemplate,
  LogOut,
  Mail,
  MessageSquareQuote,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { GENERATED_IMAGE_PRESETS } from '../data/defaults';
import {
  addAdminMember,
  deleteInquiry,
  deleteServiceItem,
  deleteTestimonial,
  deleteVideoProject,
  fetchAdmins,
  fetchInquiries,
  removeAdminMember,
  saveServiceItem,
  saveSiteProfile,
  saveTestimonial,
  saveVideoProject,
  seedStarterContent,
  signInWithGoogle,
  signOutUser,
  updateInquiryStatus,
} from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  INQUIRY_STATUSES,
  VIDEO_CATEGORIES,
  parseVideoUrl,
  type AdminMember,
  type ContactInquiry,
  type InquiryStatus,
  type ServiceItem,
  type SiteProfile,
  type Testimonial,
  type VideoCategory,
  type VideoProject,
} from '../types/portfolio';
import { SmartImage } from './SmartImage';

interface AdminStudioProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: SiteProfile;
  videos: VideoProject[];
  services: ServiceItem[];
  testimonials: Testimonial[];
  hasRemoteData: boolean;
  onRefresh: () => Promise<void>;
  onBackToSite: () => void;
}

type AdminTab =
  | 'site'
  | 'videos'
  | 'services'
  | 'testimonials'
  | 'inquiries'
  | 'access';

const EMPTY_VIDEO: Omit<VideoProject, 'id' | 'createdAt' | 'updatedAt'> = {
  title: '',
  client: '',
  category: 'Commercial',
  year: new Date().getFullYear().toString(),
  duration: '01:00',
  role: 'Lead Editor',
  summary: '',
  outcome: '',
  videoUrl: '',
  thumbnailUrl: GENERATED_IMAGE_PRESETS[1].url,
  tools: 'DaVinci Resolve · Premiere Pro',
  featured: false,
  order: 0,
};

const EMPTY_SERVICE: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'> = {
  number: '05.',
  title: '',
  description: '',
  deliverables: '',
  turnaround: '3–5 business days',
  order: 0,
};

const EMPTY_TESTIMONIAL: Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'> = {
  quote: '',
  authorName: '',
  authorRole: '',
  company: '',
  projectTitle: '',
  rating: 5,
  featured: false,
  order: 0,
};

const inputCls =
  'w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-[#F2B705]';
const labelCls = 'block text-xs font-medium text-[#D4D4D8] mb-1.5';

function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return 'Recent';
}

export function AdminStudio({
  user,
  authReady,
  isAdmin,
  profile,
  videos,
  services,
  testimonials,
  hasRemoteData,
  onRefresh,
  onBackToSite,
}: AdminStudioProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('site');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Site form state
  const [siteDraft, setSiteDraft] = useState<SiteProfile>(profile);
  useEffect(() => {
    setSiteDraft(profile);
  }, [profile]);

  // Video editor state
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoDraft, setVideoDraft] = useState(EMPTY_VIDEO);
  const [confirmDeleteVideoId, setConfirmDeleteVideoId] = useState<string | null>(null);

  // Service editor state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceDraft, setServiceDraft] = useState(EMPTY_SERVICE);
  const [confirmDeleteServiceId, setConfirmDeleteServiceId] = useState<string | null>(null);

  // Testimonial editor state
  const [editingTestimonialId, setEditingTestimonialId] = useState<string | null>(null);
  const [testimonialDraft, setTestimonialDraft] = useState(EMPTY_TESTIMONIAL);
  const [confirmDeleteTestId, setConfirmDeleteTestId] = useState<string | null>(null);

  // Inquiries state
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [inquiriesLoaded, setInquiriesLoaded] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [confirmDeleteInqId, setConfirmDeleteInqId] = useState<string | null>(null);

  // Admins state
  const [admins, setAdmins] = useState<AdminMember[]>([]);
  const [adminsLoaded, setAdminsLoaded] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    if (type === 'ok') {
      setTimeout(() => {
        setNotice((cur) => (cur?.text === text ? null : cur));
      }, 4000);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === 'inquiries' && !inquiriesLoaded) {
      fetchInquiries()
        .then((rows) => {
          setInquiries(rows);
          setInquiriesLoaded(true);
        })
        .catch((err) => showNotice('err', err instanceof Error ? err.message : 'Failed to load inquiries'));
    }
    if (activeTab === 'access' && !adminsLoaded) {
      fetchAdmins()
        .then((rows) => {
          setAdmins(rows);
          setAdminsLoaded(true);
        })
        .catch((err) => showNotice('err', err instanceof Error ? err.message : 'Failed to load admin list'));
    }
  }, [activeTab, isAdmin, inquiriesLoaded, adminsLoaded]);

  const handleSignIn = async () => {
    setNotice(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      showNotice(
        'err',
        err instanceof Error ? err.message : 'Sign-in was cancelled or failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSite = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveSiteProfile(siteDraft);
      await onRefresh();
      showNotice('ok', 'Site settings published to the live portfolio.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save site settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveVideo = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveVideoProject({
        ...(editingVideoId ? { id: editingVideoId } : {}),
        ...videoDraft,
      });
      await onRefresh();
      setEditingVideoId(null);
      setVideoDraft({ ...EMPTY_VIDEO, order: videos.length });
      showNotice('ok', 'Video project saved.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save video project.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteVideo = async (id: string) => {
    setBusy(true);
    try {
      await deleteVideoProject(id);
      await onRefresh();
      setConfirmDeleteVideoId(null);
      if (editingVideoId === id) {
        setEditingVideoId(null);
        setVideoDraft(EMPTY_VIDEO);
      }
      showNotice('ok', 'Video project removed.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete video project.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveServiceItem({
        ...(editingServiceId ? { id: editingServiceId } : {}),
        ...serviceDraft,
      });
      await onRefresh();
      setEditingServiceId(null);
      setServiceDraft({ ...EMPTY_SERVICE, order: services.length });
      showNotice('ok', 'Service saved.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save service.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    setBusy(true);
    try {
      await deleteServiceItem(id);
      await onRefresh();
      setConfirmDeleteServiceId(null);
      if (editingServiceId === id) {
        setEditingServiceId(null);
        setServiceDraft(EMPTY_SERVICE);
      }
      showNotice('ok', 'Service removed.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete service.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveTestimonial({
        ...(editingTestimonialId ? { id: editingTestimonialId } : {}),
        ...testimonialDraft,
      });
      await onRefresh();
      setEditingTestimonialId(null);
      setTestimonialDraft({ ...EMPTY_TESTIMONIAL, order: testimonials.length });
      showNotice('ok', 'Testimonial saved.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not save testimonial.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTestimonial = async (id: string) => {
    setBusy(true);
    try {
      await deleteTestimonial(id);
      await onRefresh();
      setConfirmDeleteTestId(null);
      if (editingTestimonialId === id) {
        setEditingTestimonialId(null);
        setTestimonialDraft(EMPTY_TESTIMONIAL);
      }
      showNotice('ok', 'Testimonial removed.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete testimonial.');
    } finally {
      setBusy(false);
    }
  };

  const handleInquiryStatus = async (id: string, status: InquiryStatus) => {
    setBusy(true);
    try {
      await updateInquiryStatus(id, status);
      setInquiries((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status } : row))
      );
      showNotice('ok', `Inquiry marked as ${status}.`);
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not update inquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setBusy(true);
    try {
      await deleteInquiry(id);
      setInquiries((prev) => prev.filter((row) => row.id !== id));
      setConfirmDeleteInqId(null);
      showNotice('ok', 'Inquiry deleted.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not delete inquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await addAdminMember({
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
      });
      const rows = await fetchAdmins();
      setAdmins(rows);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showNotice('ok', 'Admin access granted.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not add admin.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    setBusy(true);
    try {
      await removeAdminMember(uid);
      setAdmins((prev) => prev.filter((a) => a.id !== uid));
      showNotice('ok', 'Admin access revoked.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not remove admin.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedStarter = async () => {
    setBusy(true);
    try {
      await seedStarterContent();
      await onRefresh();
      showNotice('ok', 'Starter portfolio content published to Firestore.');
    } catch (err) {
      showNotice('err', err instanceof Error ? err.message : 'Could not seed starter content.');
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex items-center justify-center p-6">
        <p className="text-sm text-[#A1A1AA]">Checking admin session...</p>
      </div>
    );
  }

  // Signed-out gate
  if (!user) {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
        <header className="border-b border-[#27272A] px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {profile.brandName}
          </button>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md border border-[#27272A] bg-[#111114] p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs text-[#F2B705]">Admin Studio</p>
              <h1 className="text-2xl font-semibold tracking-tight">
                Sign in to edit your portfolio
              </h1>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Manage hero copy, videos, services, client testimonials, and private contact inquiries from one workspace.
              </p>
            </div>
            {notice && (
              <p className="text-xs text-rose-400 border border-rose-500/30 bg-rose-500/10 p-3">
                {notice.text}
              </p>
            )}
            <button
              type="button"
              onClick={handleSignIn}
              disabled={busy}
              className="w-full bg-[#F2B705] text-[#09090B] font-semibold text-sm py-3 hover:bg-[#F5C533] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {busy ? 'Opening Google Sign-In...' : 'Sign in with Google'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Signed in, non-admin gate
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
        <header className="border-b border-[#27272A] px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {profile.brandName}
          </button>
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md border border-[#27272A] bg-[#111114] p-8 space-y-5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Access restricted
            </h1>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Signed in as <span className="text-[#F4F4F5] font-medium">{user.email}</span>, which is not authorized as an admin for this portfolio.
            </p>
            <p className="text-xs text-[#71717A] font-mono break-all">
              Your UID: {user.uid}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await signOutUser();
                }}
                className="flex-1 bg-[#F2B705] text-[#09090B] font-semibold text-sm py-2.5 hover:bg-[#F5C533] cursor-pointer"
              >
                Switch account
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="border border-[#27272A] px-4 py-2.5 text-sm text-[#D4D4D8] hover:border-[#F4F4F5] cursor-pointer"
              >
                View site
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const parsedDraftVideo = parseVideoUrl(videoDraft.videoUrl);
  const filteredInquiries = inquiries.filter((row) =>
    inquiryFilter === 'all' ? true : row.status === inquiryFilter
  );
  const newInquiryCount = inquiries.filter((row) => row.status === 'new').length;

  const tabs: { id: AdminTab; label: string; icon: typeof LayoutTemplate; count?: number }[] = [
    { id: 'site', label: 'Site & Hero', icon: LayoutTemplate },
    { id: 'videos', label: 'Videos', icon: Film, count: videos.length },
    { id: 'services', label: 'Services', icon: Wrench, count: services.length },
    { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote, count: testimonials.length },
    { id: 'inquiries', label: 'Inquiries', icon: Inbox, count: inquiriesLoaded ? newInquiryCount : undefined },
    { id: 'access', label: 'Access & Data', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
      {/* Studio Header */}
      <header className="sticky top-0 z-40 h-16 bg-[#09090B]/95 backdrop-blur-md border-b border-[#27272A] px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Live Site
          </button>
          <span className="text-[#27272A]" aria-hidden="true">|</span>
          <h1
            className="text-base font-semibold tracking-tight truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {profile.brandName} Studio
          </h1>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="hidden sm:inline text-xs text-[#A1A1AA] truncate max-w-[200px]">
            {user.email}
          </span>
          <button
            type="button"
            onClick={async () => {
              await signOutUser();
              onBackToSite();
            }}
            className="inline-flex items-center gap-1.5 border border-[#27272A] px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-[#F2B705] hover:text-[#F2B705] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-6">
          <nav
            aria-label="Admin sections"
            className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-[#F2B705] text-[#09090B] border-[#F2B705] font-semibold'
                      : 'text-[#A1A1AA] border-transparent hover:text-[#F4F4F5] hover:bg-[#111114]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isActive ? 'text-[#09090B]/75' : 'text-[#71717A]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!hasRemoteData && (
            <div className="border border-[#F2B705]/40 bg-[#F2B705]/5 p-4 space-y-3">
              <p className="text-xs font-semibold text-[#F2B705]">
                Database is currently empty
              </p>
              <p className="text-xs text-[#D4D4D8] leading-relaxed">
                You are viewing local starter defaults. Save the starter portfolio to Firestore so edits persist across visitors.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleSeedStarter}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#F2B705] text-[#09090B] text-xs font-semibold py-2.5 hover:bg-[#F5C533] disabled:opacity-60 cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                Publish Starter Content
              </button>
            </div>
          )}
        </aside>

        {/* Active Workspace */}
        <main className="lg:col-span-9 min-w-0 space-y-6">
          {notice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-4 px-4 py-3 text-xs border ${
                notice.type === 'ok'
                  ? 'border-[#F2B705]/40 bg-[#F2B705]/10 text-[#F4F4F5]'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {notice.type === 'ok' && <Check className="w-4 h-4 text-[#F2B705]" />}
                {notice.text}
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* TAB 1: SITE & HERO */}
          {activeTab === 'site' && (
            <form onSubmit={handleSaveSite} className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] pb-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Site & Hero Settings
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Edit every headline, showreel link, bio, metric, and contact detail shown on the live site.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="bg-[#F2B705] text-[#09090B] px-5 py-2.5 text-xs font-semibold hover:bg-[#F5C533] disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              <div className="border border-[#27272A] bg-[#111114] p-6 space-y-5">
                <h3 className="text-sm font-semibold text-[#F4F4F5]">
                  Brand & Hero
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Brand / Studio Name</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.brandName}
                      value={siteDraft.brandName}
                      onChange={(e) => setSiteDraft({ ...siteDraft, brandName: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Editor Full Name</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.editorName}
                      value={siteDraft.editorName}
                      onChange={(e) => setSiteDraft({ ...siteDraft, editorName: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Hero Kicker</label>
                  <input
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.heroKicker}
                    value={siteDraft.heroKicker}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroKicker: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Headline</label>
                  <input
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.heroHeadline}
                    value={siteDraft.heroHeadline}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroHeadline: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Lead Paragraph</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.heroLead}
                    value={siteDraft.heroLead}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroLead: e.target.value })}
                  />
                </div>
              </div>

              <div className="border border-[#27272A] bg-[#111114] p-6 space-y-5">
                <h3 className="text-sm font-semibold text-[#F4F4F5]">
                  Featured Showreel
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>
                      Showreel Video URL (YouTube, Vimeo, or MP4)
                    </label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.url}
                      placeholder="https://vimeo.com/... or https://youtu.be/..."
                      value={siteDraft.showreelUrl}
                      onChange={(e) => setSiteDraft({ ...siteDraft, showreelUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Duration</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.duration}
                      placeholder="01:48"
                      value={siteDraft.showreelDuration}
                      onChange={(e) => setSiteDraft({ ...siteDraft, showreelDuration: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Showreel Caption</label>
                  <input
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.caption}
                    value={siteDraft.showreelCaption}
                    onChange={(e) => setSiteDraft({ ...siteDraft, showreelCaption: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Hero Poster Image URL</label>
                  <input
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.url}
                    value={siteDraft.heroImageUrl}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroImageUrl: e.target.value })}
                  />
                  <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {GENERATED_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setSiteDraft({ ...siteDraft, heroImageUrl: preset.url })}
                        className={`relative aspect-video overflow-hidden border cursor-pointer ${
                          siteDraft.heroImageUrl === preset.url
                            ? 'border-[#F2B705]'
                            : 'border-[#27272A] opacity-70 hover:opacity-100'
                        }`}
                        title={preset.label}
                      >
                        <SmartImage
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border border-[#27272A] bg-[#111114] p-6 space-y-5">
                <h3 className="text-sm font-semibold text-[#F4F4F5]">
                  Headline Metrics Row
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {[1, 2, 3, 4].map((num) => {
                    const vKey = `stat${num}Value` as keyof SiteProfile;
                    const lKey = `stat${num}Label` as keyof SiteProfile;
                    const cKey = `stat${num}Context` as keyof SiteProfile;
                    return (
                      <div key={num} className="space-y-2.5 border border-[#27272A] bg-[#0D0D10] p-4">
                        <p className="text-xs font-mono text-[#F2B705]">Metric 0{num}</p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            className={inputCls}
                            placeholder="140+"
                            maxLength={BLUEPRINT_LIMITS.statValue}
                            value={String(siteDraft[vKey] ?? '')}
                            onChange={(e) => setSiteDraft({ ...siteDraft, [vKey]: e.target.value })}
                          />
                          <input
                            className={inputCls}
                            placeholder="Films Delivered"
                            maxLength={BLUEPRINT_LIMITS.statLabel}
                            value={String(siteDraft[lKey] ?? '')}
                            onChange={(e) => setSiteDraft({ ...siteDraft, [lKey]: e.target.value })}
                          />
                        </div>
                        <input
                          className={inputCls}
                          placeholder="Context line"
                          maxLength={BLUEPRINT_LIMITS.statContext}
                          value={String(siteDraft[cKey] ?? '')}
                          onChange={(e) => setSiteDraft({ ...siteDraft, [cKey]: e.target.value })}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-[#27272A] bg-[#111114] p-6 space-y-5">
                <h3 className="text-sm font-semibold text-[#F4F4F5]">
                  About, Contact & Social Links
                </h3>
                <div>
                  <label className={labelCls}>About Heading</label>
                  <input
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.aboutHeading}
                    value={siteDraft.aboutHeading}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutHeading: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>About Biography</label>
                  <textarea
                    rows={4}
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.aboutBio}
                    value={siteDraft.aboutBio}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutBio: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Contact Email *</label>
                    <input
                      type="email"
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.email}
                      value={siteDraft.contactEmail}
                      onChange={(e) => setSiteDraft({ ...siteDraft, contactEmail: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Availability Label</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.availabilityLabel}
                      value={siteDraft.availabilityLabel}
                      onChange={(e) => setSiteDraft({ ...siteDraft, availabilityLabel: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Location / Timezone</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.location}
                      value={siteDraft.location}
                      onChange={(e) => setSiteDraft({ ...siteDraft, location: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Instagram URL</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.socialUrl}
                      value={siteDraft.instagramUrl}
                      onChange={(e) => setSiteDraft({ ...siteDraft, instagramUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Vimeo URL</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.socialUrl}
                      value={siteDraft.vimeoUrl}
                      onChange={(e) => setSiteDraft({ ...siteDraft, vimeoUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>YouTube URL</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.socialUrl}
                      value={siteDraft.youtubeUrl}
                      onChange={(e) => setSiteDraft({ ...siteDraft, youtubeUrl: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>LinkedIn URL</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.socialUrl}
                      value={siteDraft.linkedinUrl}
                      onChange={(e) => setSiteDraft({ ...siteDraft, linkedinUrl: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Footer Note</label>
                  <input
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.footerNote}
                    value={siteDraft.footerNote}
                    onChange={(e) => setSiteDraft({ ...siteDraft, footerNote: e.target.value })}
                  />
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: VIDEOS */}
          {activeTab === 'videos' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] pb-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Video Gallery
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Add, edit, reorder, or remove films shown in the dynamic filterable showcase.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingVideoId(null);
                    setVideoDraft({ ...EMPTY_VIDEO, order: videos.length });
                  }}
                  className="inline-flex items-center gap-1.5 border border-[#27272A] px-4 py-2 text-xs font-medium text-[#F4F4F5] hover:border-[#F2B705] hover:text-[#F2B705] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New Video
                </button>
              </div>

              <form
                onSubmit={handleSaveVideo}
                className="border border-[#27272A] bg-[#111114] p-6 space-y-5"
              >
                <h3 className="text-sm font-semibold text-[#F4F4F5]">
                  {editingVideoId ? 'Edit video project' : 'Add new video project'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2">
                    <label className={labelCls}>Title *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.videoTitle}
                      value={videoDraft.title}
                      onChange={(e) => setVideoDraft({ ...videoDraft, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Client *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.client}
                      value={videoDraft.client}
                      onChange={(e) => setVideoDraft({ ...videoDraft, client: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Category</label>
                    <select
                      className={inputCls}
                      value={videoDraft.category}
                      onChange={(e) =>
                        setVideoDraft({ ...videoDraft, category: e.target.value as VideoCategory })
                      }
                    >
                      {VIDEO_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Year *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.year}
                      value={videoDraft.year}
                      onChange={(e) => setVideoDraft({ ...videoDraft, year: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Duration *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.duration}
                      placeholder="01:24"
                      value={videoDraft.duration}
                      onChange={(e) => setVideoDraft({ ...videoDraft, duration: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Role *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.role}
                      value={videoDraft.role}
                      onChange={(e) => setVideoDraft({ ...videoDraft, role: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Tools</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.tools}
                      value={videoDraft.tools}
                      onChange={(e) => setVideoDraft({ ...videoDraft, tools: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Sort Order</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      className={inputCls}
                      value={videoDraft.order}
                      onChange={(e) =>
                        setVideoDraft({ ...videoDraft, order: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>
                      Video URL (YouTube, Vimeo, or MP4)
                    </label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.url}
                      placeholder="https://youtube.com/watch?v=... or https://vimeo.com/..."
                      value={videoDraft.videoUrl}
                      onChange={(e) => setVideoDraft({ ...videoDraft, videoUrl: e.target.value })}
                    />
                    {videoDraft.videoUrl.trim() && (
                      <p className="text-xs text-[#A1A1AA] mt-1.5">
                        {parsedDraftVideo.type === 'none'
                          ? 'External link saved (won’t auto-embed).'
                          : `Embed detected: ${parsedDraftVideo.type.toUpperCase()}`}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Thumbnail Image URL *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.url}
                      value={videoDraft.thumbnailUrl}
                      onChange={(e) => setVideoDraft({ ...videoDraft, thumbnailUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {GENERATED_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setVideoDraft({ ...videoDraft, thumbnailUrl: preset.url })}
                      className={`relative aspect-video overflow-hidden border cursor-pointer ${
                        videoDraft.thumbnailUrl === preset.url
                          ? 'border-[#F2B705]'
                          : 'border-[#27272A] opacity-70 hover:opacity-100'
                      }`}
                      title={preset.label}
                    >
                      <SmartImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                <div>
                  <label className={labelCls}>Project Summary *</label>
                  <textarea
                    required
                    rows={3}
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.summary}
                    value={videoDraft.summary}
                    onChange={(e) => setVideoDraft({ ...videoDraft, summary: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Outcome / Result</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.outcome}
                      placeholder="e.g. 2.1M organic views in first 14 days"
                      value={videoDraft.outcome}
                      onChange={(e) => setVideoDraft({ ...videoDraft, outcome: e.target.value })}
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-[#D4D4D8] pb-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={videoDraft.featured}
                      onChange={(e) => setVideoDraft({ ...videoDraft, featured: e.target.checked })}
                      className="w-4 h-4 accent-[#F2B705]"
                    />
                    Featured cut
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-[#F2B705] text-[#09090B] px-5 py-2.5 text-xs font-semibold hover:bg-[#F5C533] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Saving...' : editingVideoId ? 'Update Video' : 'Add Video'}
                  </button>
                  {editingVideoId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVideoId(null);
                        setVideoDraft({ ...EMPTY_VIDEO, order: videos.length });
                      }}
                      className="border border-[#27272A] px-4 py-2.5 text-xs text-[#D4D4D8] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Existing Videos List */}
              <div className="divide-y divide-[#27272A] border border-[#27272A] bg-[#111114]">
                {[...videos]
                  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                  .map((v) => (
                    <div
                      key={v.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-24 aspect-video shrink-0 overflow-hidden border border-[#27272A] bg-[#09090B]">
                          <SmartImage
                            src={v.thumbnailUrl}
                            alt={v.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F4F4F5] truncate">
                            {v.title}
                          </p>
                          <p className="text-xs text-[#A1A1AA] truncate mt-0.5">
                            {v.category} · {v.client} · {v.year} ·{' '}
                            <span className="font-mono tabular-nums">{v.duration}</span> · Order {v.order}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVideoId(v.id);
                            setVideoDraft({
                              title: v.title,
                              client: v.client,
                              category: v.category,
                              year: v.year,
                              duration: v.duration,
                              role: v.role,
                              summary: v.summary,
                              outcome: v.outcome,
                              videoUrl: v.videoUrl,
                              thumbnailUrl: v.thumbnailUrl,
                              tools: v.tools,
                              featured: v.featured,
                              order: v.order,
                            });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="border border-[#27272A] px-3 py-1.5 text-xs text-[#F4F4F5] hover:border-[#F2B705] hover:text-[#F2B705] cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDeleteVideoId === v.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteVideo(v.id)}
                              className="bg-rose-600 text-white px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteVideoId(null)}
                              className="text-xs text-[#A1A1AA] px-2 py-1.5 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteVideoId(v.id)}
                            aria-label={`Delete ${v.title}`}
                            className="border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-rose-400 hover:border-rose-500/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 3: SERVICES */}
          {activeTab === 'services' && (
            <div className="space-y-8">
              <div className="border-b border-[#27272A] pb-4">
                <h2 className="text-2xl font-semibold tracking-tight">Services</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Customize the editing packages, deliverables, and turnaround windows.
                </p>
              </div>

              <form
                onSubmit={handleSaveService}
                className="border border-[#27272A] bg-[#111114] p-6 space-y-4"
              >
                <h3 className="text-sm font-semibold">
                  {editingServiceId ? 'Edit service' : 'Add new service'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                  <div>
                    <label className={labelCls}>Index *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.serviceNumber}
                      placeholder="01."
                      value={serviceDraft.number}
                      onChange={(e) => setServiceDraft({ ...serviceDraft, number: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelCls}>Title *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.serviceTitle}
                      value={serviceDraft.title}
                      onChange={(e) => setServiceDraft({ ...serviceDraft, title: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Turnaround *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.turnaround}
                      value={serviceDraft.turnaround}
                      onChange={(e) => setServiceDraft({ ...serviceDraft, turnaround: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Description *</label>
                  <textarea
                    required
                    rows={2}
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.serviceDescription}
                    value={serviceDraft.description}
                    onChange={(e) => setServiceDraft({ ...serviceDraft, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-3">
                    <label className={labelCls}>Deliverables *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.deliverables}
                      placeholder="16:9 Master · 9:16 Cutdowns · Stems"
                      value={serviceDraft.deliverables}
                      onChange={(e) => setServiceDraft({ ...serviceDraft, deliverables: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Order</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      className={inputCls}
                      value={serviceDraft.order}
                      onChange={(e) =>
                        setServiceDraft({ ...serviceDraft, order: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-[#F2B705] text-[#09090B] px-5 py-2.5 text-xs font-semibold hover:bg-[#F5C533] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Saving...' : editingServiceId ? 'Update Service' : 'Add Service'}
                  </button>
                  {editingServiceId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingServiceId(null);
                        setServiceDraft(EMPTY_SERVICE);
                      }}
                      className="border border-[#27272A] px-4 py-2.5 text-xs text-[#D4D4D8] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="divide-y divide-[#27272A] border border-[#27272A] bg-[#111114]">
                {[...services]
                  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                  .map((s) => (
                    <div
                      key={s.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-semibold text-[#F4F4F5]">
                          <span className="font-mono text-[#F2B705] mr-2">{s.number}</span>
                          {s.title}
                        </p>
                        <p className="text-xs text-[#A1A1AA] truncate">
                          {s.deliverables} · {s.turnaround}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingServiceId(s.id);
                            setServiceDraft({
                              number: s.number,
                              title: s.title,
                              description: s.description,
                              deliverables: s.deliverables,
                              turnaround: s.turnaround,
                              order: s.order,
                            });
                          }}
                          className="border border-[#27272A] px-3 py-1.5 text-xs hover:border-[#F2B705] hover:text-[#F2B705] cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDeleteServiceId === s.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteService(s.id)}
                              className="bg-rose-600 text-white px-2.5 py-1.5 text-xs cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteServiceId(null)}
                              className="text-xs text-[#A1A1AA] px-2 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteServiceId(s.id)}
                            aria-label={`Delete ${s.title}`}
                            className="border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 4: TESTIMONIALS */}
          {activeTab === 'testimonials' && (
            <div className="space-y-8">
              <div className="border-b border-[#27272A] pb-4">
                <h2 className="text-2xl font-semibold tracking-tight">
                  Client Testimonials
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Manage client reviews displayed in the portfolio proof section.
                </p>
              </div>

              <form
                onSubmit={handleSaveTestimonial}
                className="border border-[#27272A] bg-[#111114] p-6 space-y-4"
              >
                <h3 className="text-sm font-semibold">
                  {editingTestimonialId ? 'Edit testimonial' : 'Add testimonial'}
                </h3>
                <div>
                  <label className={labelCls}>Client Quote *</label>
                  <textarea
                    required
                    rows={3}
                    className={inputCls}
                    maxLength={BLUEPRINT_LIMITS.quote}
                    value={testimonialDraft.quote}
                    onChange={(e) => setTestimonialDraft({ ...testimonialDraft, quote: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Client Name *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.authorName}
                      value={testimonialDraft.authorName}
                      onChange={(e) => setTestimonialDraft({ ...testimonialDraft, authorName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Role *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.authorRole}
                      value={testimonialDraft.authorRole}
                      onChange={(e) => setTestimonialDraft({ ...testimonialDraft, authorRole: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Company *</label>
                    <input
                      required
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.company}
                      value={testimonialDraft.company}
                      onChange={(e) => setTestimonialDraft({ ...testimonialDraft, company: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Related Project</label>
                    <input
                      className={inputCls}
                      maxLength={BLUEPRINT_LIMITS.projectTitle}
                      value={testimonialDraft.projectTitle}
                      onChange={(e) => setTestimonialDraft({ ...testimonialDraft, projectTitle: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Rating (1–5)</label>
                    <select
                      className={inputCls}
                      value={testimonialDraft.rating}
                      onChange={(e) => setTestimonialDraft({ ...testimonialDraft, rating: Number(e.target.value) })}
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>{r} stars</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Order</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      className={inputCls}
                      value={testimonialDraft.order}
                      onChange={(e) =>
                        setTestimonialDraft({ ...testimonialDraft, order: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-[#F2B705] text-[#09090B] px-5 py-2.5 text-xs font-semibold hover:bg-[#F5C533] disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Saving...' : editingTestimonialId ? 'Update Testimonial' : 'Add Testimonial'}
                  </button>
                  {editingTestimonialId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTestimonialId(null);
                        setTestimonialDraft(EMPTY_TESTIMONIAL);
                      }}
                      className="border border-[#27272A] px-4 py-2.5 text-xs text-[#D4D4D8] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="divide-y divide-[#27272A] border border-[#27272A] bg-[#111114]">
                {[...testimonials]
                  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                  .map((t) => (
                    <div
                      key={t.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm text-[#E4E4E7] line-clamp-2 italic">
                          “{t.quote}”
                        </p>
                        <p className="text-xs text-[#A1A1AA]">
                          {t.authorName} · {t.authorRole}, {t.company} ({t.rating}/5)
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTestimonialId(t.id);
                            setTestimonialDraft({
                              quote: t.quote,
                              authorName: t.authorName,
                              authorRole: t.authorRole,
                              company: t.company,
                              projectTitle: t.projectTitle,
                              rating: t.rating,
                              featured: t.featured,
                              order: t.order,
                            });
                          }}
                          className="border border-[#27272A] px-3 py-1.5 text-xs hover:border-[#F2B705] hover:text-[#F2B705] cursor-pointer"
                        >
                          Edit
                        </button>
                        {confirmDeleteTestId === t.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteTestimonial(t.id)}
                              className="bg-rose-600 text-white px-2.5 py-1.5 text-xs cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTestId(null)}
                              className="text-xs text-[#A1A1AA] px-2 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTestId(t.id)}
                            aria-label={`Delete review from ${t.authorName}`}
                            className="border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 5: INQUIRIES */}
          {activeTab === 'inquiries' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#27272A] pb-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    Contact Inquiries
                  </h2>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Private submissions sent through your portfolio contact form.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#111114] border border-[#27272A]">
                  {(['all', ...INQUIRY_STATUSES] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setInquiryFilter(status)}
                      className={`px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                        inquiryFilter === status
                          ? 'bg-[#F2B705] text-[#09090B] font-semibold'
                          : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {!inquiriesLoaded ? (
                <p className="text-sm text-[#A1A1AA]">Loading inquiries...</p>
              ) : filteredInquiries.length === 0 ? (
                <div className="border border-[#27272A] bg-[#111114] p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-[#F4F4F5]">
                    No inquiries matching this view.
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    New contact form submissions will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredInquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="border border-[#27272A] bg-[#111114] p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={`font-semibold uppercase tracking-wide ${
                                inq.status === 'new'
                                  ? 'text-[#F2B705]'
                                  : inq.status === 'replied'
                                    ? 'text-emerald-400'
                                    : 'text-[#71717A]'
                              }`}
                            >
                              {inq.status}
                            </span>
                            <span className="text-[#52525B]">·</span>
                            <span className="text-[#A1A1AA]">
                              {inq.projectType}
                            </span>
                            {inq.budgetRange && (
                              <>
                                <span className="text-[#52525B]">·</span>
                                <span className="text-[#A1A1AA]">{inq.budgetRange}</span>
                              </>
                            )}
                            <span className="text-[#52525B]">·</span>
                            <span className="text-[#71717A]">
                              {formatTimestamp(inq.createdAt)}
                            </span>
                          </div>
                          <h3 className="text-lg font-semibold text-[#F4F4F5]">
                            {inq.name}
                            {inq.company && (
                              <span className="text-[#A1A1AA] font-normal">
                                {' '}
                                — {inq.company}
                              </span>
                            )}
                          </h3>
                          <p className="text-xs text-[#D4D4D8]">
                            {inq.email}
                            {inq.timeline ? ` · Timeline: ${inq.timeline}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.projectType} inquiry — ${profile.brandName}`)}`}
                            className="inline-flex items-center gap-1.5 bg-[#F2B705] text-[#09090B] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5C533]"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Reply
                          </a>
                          <select
                            aria-label={`Change status for ${inq.name}`}
                            value={inq.status}
                            onChange={(e) =>
                              handleInquiryStatus(inq.id, e.target.value as InquiryStatus)
                            }
                            className="bg-[#09090B] border border-[#27272A] px-2.5 py-1.5 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#F2B705]"
                          >
                            {INQUIRY_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                Mark {st}
                              </option>
                            ))}
                          </select>
                          {confirmDeleteInqId === inq.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq.id)}
                                className="bg-rose-600 text-white px-2.5 py-1.5 text-xs cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteInqId(null)}
                                className="text-xs text-[#A1A1AA] px-1.5 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteInqId(inq.id)}
                              aria-label={`Delete inquiry from ${inq.name}`}
                              className="border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-[#D4D4D8] leading-relaxed whitespace-pre-wrap border-t border-[#27272A] pt-4">
                        {inq.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ACCESS & DATA */}
          {activeTab === 'access' && (
            <div className="space-y-8">
              <div className="border-b border-[#27272A] pb-4">
                <h2 className="text-2xl font-semibold tracking-tight">
                  Access & Starter Data
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Manage who can edit this portfolio and publish starter sample records when needed.
                </p>
              </div>

              <div className="border border-[#27272A] bg-[#111114] p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="w-4 h-4 text-[#F2B705]" />
                  Starter Content Publishing
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-2xl">
                  Writes the default site profile, 5 curated video case studies, 4 editing services, and 4 client testimonials into your live Firestore database. You can edit or delete any item afterward.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeedStarter}
                  className="inline-flex items-center gap-2 bg-[#F2B705] text-[#09090B] px-5 py-2.5 text-xs font-semibold hover:bg-[#F5C533] disabled:opacity-60 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  {busy ? 'Publishing...' : 'Publish Starter Content'}
                </button>
              </div>

              <form
                onSubmit={handleAddAdmin}
                className="border border-[#27272A] bg-[#111114] p-6 space-y-4"
              >
                <h3 className="text-sm font-semibold">Add an Additional Admin</h3>
                <p className="text-xs text-[#A1A1AA]">
                  Your signed-in owner UID: <span className="font-mono text-[#D4D4D8]">{user.uid}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelCls}>Firebase User UID *</label>
                    <input
                      required
                      className={inputCls}
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder="abc123UID..."
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Email *</label>
                    <input
                      required
                      type="email"
                      className={inputCls}
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="editor@studio.com"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Display Name *</label>
                    <input
                      required
                      className={inputCls}
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder="Studio Assistant"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="border border-[#27272A] px-5 py-2.5 text-xs font-semibold text-[#F4F4F5] hover:border-[#F2B705] hover:text-[#F2B705] cursor-pointer"
                >
                  Grant Admin Access
                </button>
              </form>

              <div className="divide-y divide-[#27272A] border border-[#27272A] bg-[#111114]">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#F4F4F5]">
                      Primary Owner (Bootstrapped)
                    </p>
                    <p className="text-xs text-[#A1A1AA]">
                      mailtoashik2012@gmail.com
                    </p>
                  </div>
                  <span className="text-xs text-[#F2B705]">Permanent</span>
                </div>
                {admins.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F4F4F5] truncate">
                        {a.displayName}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate">
                        {a.email} · <span className="font-mono">{a.id}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAdmin(a.id)}
                      className="border border-[#27272A] px-3 py-1.5 text-xs text-rose-400 hover:border-rose-500/40 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
