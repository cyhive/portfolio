import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Layers,
  Library,
  Loader2,
  LogOut,
  Monitor,
  Palette,
  Pencil,
  Plus,
  Redo2,
  Smartphone,
  Tablet,
  Undo2,
  UploadCloud,
} from 'lucide-react';
import { AdminStudio } from '../../components/AdminStudio';
import { resendVerificationEmail, sendAdminPasswordReset, signInWithPassword, signOutUser } from '../../lib/firebase';
import type { ServiceItem, SiteProfile, Testimonial, VideoProject } from '../../types/portfolio';
import { ensureFonts } from '../fonts';
import { BLOCK_MAP, createBlock, reId } from '../registry';
import { clearLocalDraft, loadLocalDraft, publishSite, saveLocalDraft, uploadMedia } from '../store';
import type { Block, BlockStyle, BlockType, FreeElement, Page, SiteSettings, SiteState } from '../types';
import { deepClone, moveItem, slugify, uid } from '../utils';
import { Canvas, type Device } from './Canvas';
import { BlockInspector, PageInspector } from './Inspector';
import { MediaLibrary, ServicesContext, type EditorServices } from './media';
import { AddPanel, DesignPanel, LayersPanel, PagesPanel } from './Sidebar';
import { ui } from './ui';

interface BuilderProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  published: SiteState;
  publishedExists: boolean;
  onPublished: (s: SiteState) => void;
  onExit: () => void;
  // Content library (existing admin studio)
  profile: SiteProfile;
  videos: VideoProject[];
  services: ServiceItem[];
  testimonials: Testimonial[];
  hasRemoteData: boolean;
  onRefresh: () => Promise<void>;
}

type Panel = 'pages' | 'add' | 'layers' | 'design';

interface History {
  past: SiteState[];
  present: SiteState;
  future: SiteState[];
  lastKey?: string;
  lastAt?: number;
}

const same = (a: SiteState, b: SiteState) => JSON.stringify(a) === JSON.stringify(b);

// ====================================================================== Gate

export function Builder(props: BuilderProps) {
  const { user, authReady, isAdmin, onExit } = props;
  if (!authReady) {
    return <Center><Loader2 className="w-5 h-5 animate-spin text-zinc-500" /></Center>;
  }
  if (!user || !isAdmin) return <LoginGate user={user} onExit={onExit} />;
  return <Studio {...props} />;
}

function LoginGate({ user, onExit }: { user: User | null; onExit: () => void }) {
  const [mode, setMode] = useState<'signin' | 'reset'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    setInfo('');
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const card = (title: string, body: React.ReactNode) => (
    <Center>
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900 p-8 space-y-5 shadow-2xl">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-blue-400">Site Studio</p>
          <h1 className="text-xl font-semibold text-zinc-100">{title}</h1>
        </div>
        {err && <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded p-2.5">{err}</p>}
        {info && <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded p-2.5">{info}</p>}
        {body}
        <button type="button" onClick={onExit} className={`${ui.btn} ${ui.btnGhost} w-full`}>
          <ArrowLeft className="w-3.5 h-3.5" /> Back to website
        </button>
      </div>
    </Center>
  );

  // Signed in, but the email address is not verified yet.
  if (user && !user.emailVerified) {
    return card(
      'Verify your email',
      <div className="space-y-3 text-sm text-zinc-400 leading-relaxed">
        <p>
          We sent a verification link to <span className="text-zinc-200">{user.email}</span>. Open it, then sign in again.
        </p>
        <button type="button" disabled={busy} className={`${ui.btn} ${ui.btnPrimary} w-full !py-2.5 !text-sm`} onClick={() => run(async () => { await signOutUser(); })}>
          I’ve verified — sign in again
        </button>
        <button type="button" disabled={busy} className={`${ui.btn} ${ui.btnOutline} w-full`} onClick={() => run(async () => { await resendVerificationEmail(); setInfo('Verification email sent again.'); })}>
          Resend verification email
        </button>
      </div>
    );
  }

  // Signed in with a verified account that is not an admin.
  if (user) {
    return card(
      'Access restricted',
      <div className="space-y-3 text-sm text-zinc-400 leading-relaxed">
        <p>
          <span className="text-zinc-200">{user.email}</span> is not an admin for this site.
        </p>
        <p className="text-[11px] text-zinc-600 font-mono break-all">UID: {user.uid}</p>
        <button type="button" disabled={busy} className={`${ui.btn} ${ui.btnPrimary} w-full !py-2.5 !text-sm`} onClick={() => run(async () => { await signOutUser(); })}>
          Sign in with another account
        </button>
      </div>
    );
  }

  const field = 'w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500';

  if (mode === 'reset') {
    return card(
      'Reset password',
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await sendAdminPasswordReset(username); setInfo('A link to set a new password has been sent to the admin’s email inbox.'); }); }}>
        <input className={field} autoFocus autoComplete="username" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <button type="submit" disabled={busy || !username.trim()} className={`${ui.btn} ${ui.btnPrimary} w-full !py-2.5 !text-sm`}>
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
        <button type="button" className="w-full text-xs text-zinc-400 hover:text-white cursor-pointer" onClick={() => setMode('signin')}>
          Back to sign in
        </button>
      </form>
    );
  }

  return card(
    'Sign in to edit your site',
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { await signInWithPassword(username, password); }); }}>
      <label className="block">
        <span className="block text-[11px] font-medium text-zinc-400 mb-1">Username</span>
        <input className={field} autoFocus autoComplete="username" placeholder="admin" value={username} onChange={(e) => setUsername(e.target.value)} />
      </label>
      <label className="block">
        <span className="block text-[11px] font-medium text-zinc-400 mb-1">Password</span>
        <div className="relative">
          <input className={`${field} pr-14`} type={showPw ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-zinc-400 hover:text-white cursor-pointer">
            {showPw ? 'Hide' : 'Show'}
          </button>
        </div>
      </label>
      <button type="submit" disabled={busy || !username.trim() || !password} className={`${ui.btn} ${ui.btnPrimary} w-full !py-2.5 !text-sm`}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
      <div className="text-xs">
        <button type="button" className="text-zinc-400 hover:text-white cursor-pointer" onClick={() => { setErr(''); setMode('reset'); }}>
          Forgot password?
        </button>
      </div>
    </form>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6" style={{ fontFamily: 'Manrope, sans-serif' }}>{children}</div>;
}

// ====================================================================== Studio

function Studio({ user, published, publishedExists, onPublished, onExit, ...lib }: BuilderProps) {
  const [hist, setHist] = useState<History>(() => ({ past: [], present: deepClone(published), future: [] }));
  const state = hist.present;
  const [savedState, setSavedState] = useState<SiteState>(published);
  const [savedPageIds, setSavedPageIds] = useState<string[]>(() => (publishedExists ? published.pages.map((p) => p.id) : []));
  const [draftOffer, setDraftOffer] = useState<{ savedAt: number; state: SiteState } | null>(() => {
    const d = loadLocalDraft();
    return d && !same(d.state, published) ? d : null;
  });

  const [pageId, setPageId] = useState(state.pages[0].id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [elementId, setElementId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>('add');
  const [device, setDevice] = useState<Device>('desktop');
  const [preview, setPreview] = useState(false);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [contentOpen, setContentOpen] = useState(false);
  const [styleClipboard, setStyleClipboard] = useState<BlockStyle | null>(null);
  const [pickRequest, setPickRequest] = useState<{ accept: 'image' | 'video' | 'any'; resolve: (v: string | null) => void } | null>(null);

  const page = state.pages.find((p) => p.id === pageId) || state.pages[0];
  const pageIndex = state.pages.indexOf(page);
  const selected = page.blocks.find((b) => b.id === selectedId) || null;
  const dirty = !same(state, savedState);

  // ------------------------------------------------------------ helpers

  const notify = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), type === 'err' ? 6000 : 2500);
  }, []);

  /** Apply a change. Changes with the same `key` within ~1s merge into one undo step. */
  const commit = useCallback((fn: (s: SiteState) => SiteState, key?: string) => {
    setHist((h) => {
      const next = fn(h.present);
      if (next === h.present) return h;
      const now = Date.now();
      const merge = key && h.lastKey === key && now - (h.lastAt || 0) < 1000;
      return {
        past: merge ? h.past : [...h.past.slice(-79), h.present],
        present: next,
        future: [],
        lastKey: key,
        lastAt: now,
      };
    });
  }, []);

  const undo = useCallback(() => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h)), []);
  const redo = useCallback(() => setHist((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h)), []);

  const updatePage = useCallback(
    (id: string, fn: (p: Page) => Page, key?: string) => commit((s) => ({ ...s, pages: s.pages.map((p) => (p.id === id ? fn(p) : p)) }), key),
    [commit]
  );
  const updateBlocks = useCallback((fn: (blocks: Block[]) => Block[], key?: string) => updatePage(page.id, (p) => ({ ...p, blocks: fn(p.blocks) }), key), [updatePage, page.id]);
  const updateBlock = useCallback((id: string, fn: (b: Block) => Block, key?: string) => updateBlocks((bs) => bs.map((b) => (b.id === id ? fn(b) : b)), key), [updateBlocks]);

  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const select = useCallback((blockId: string | null, elId?: string | null) => {
    if (elId !== undefined) setElementId(elId);
    else if (blockId !== selectedRef.current) setElementId(null);
    setSelectedId(blockId);
  }, []);

  const insertBlock = useCallback(
    (type: BlockType, index?: number) => {
      const block = createBlock(type);
      const at = index ?? insertAt ?? (selected ? page.blocks.indexOf(selected) + 1 : page.blocks.length);
      updateBlocks((bs) => [...bs.slice(0, at), block, ...bs.slice(at)]);
      setInsertAt(null);
      select(block.id);
      requestAnimationFrame(() => document.querySelector(`[data-block-id="${block.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    },
    [insertAt, selected, page.blocks, updateBlocks, select]
  );

  const duplicateBlock = useCallback(
    (id: string) => {
      const i = page.blocks.findIndex((b) => b.id === id);
      if (i < 0) return;
      const copy = reId(page.blocks[i]);
      if (copy.style.anchor) copy.style = { ...copy.style, anchor: undefined };
      updateBlocks((bs) => [...bs.slice(0, i + 1), copy, ...bs.slice(i + 1)]);
      select(copy.id);
    },
    [page.blocks, updateBlocks, select]
  );

  const deleteBlock = useCallback(
    (id: string) => {
      updateBlocks((bs) => bs.filter((b) => b.id !== id));
      if (selectedId === id) select(null);
      notify('Section deleted — press Ctrl+Z to undo');
    },
    [updateBlocks, selectedId, select, notify]
  );

  const moveBlock = useCallback((from: number, to: number) => updateBlocks((bs) => moveItem(bs, from, to)), [updateBlocks]);
  const toggleHidden = useCallback((id: string) => updateBlock(id, (b) => ({ ...b, hidden: !b.hidden })), [updateBlock]);
  const setSettings = useCallback((fn: (s: SiteSettings) => SiteSettings, key?: string) => commit((s) => ({ ...s, settings: fn(s.settings) }), key), [commit]);

  // ------------------------------------------------------------ pages

  const uniqueSlug = (base: string, pages: Page[]) => {
    let slug = slugify(base) || 'page';
    let n = 2;
    while (pages.some((p) => p.slug === slug)) slug = `${slugify(base) || 'page'}-${n++}`;
    return slug;
  };

  const addPage = (title: string) => {
    const heading = createBlock('heading');
    heading.props = { ...heading.props, kicker: '', heading: title, level: 'h1', sub: '' };
    heading.style = { ...heading.style, paddingTop: 96, headingSize: 56, width: 'wide' };
    const text = createBlock('text');
    text.style = { ...text.style, width: 'wide' };
    const newPage: Page = { id: uid('pg'), title, slug: uniqueSlug(title, state.pages), showInNav: true, blocks: [heading, text] };
    commit((s) => ({ ...s, pages: [...s.pages, newPage] }));
    setPageId(newPage.id);
    select(null);
    notify(`Page "${title}" created`);
  };

  const duplicatePage = (id: string) => {
    const src = state.pages.find((p) => p.id === id);
    if (!src) return;
    const copy: Page = { ...deepClone(src), id: uid('pg'), title: `${src.title} copy`, slug: uniqueSlug(`${src.slug || 'home'}-copy`, state.pages), blocks: src.blocks.map(reId) };
    commit((s) => ({ ...s, pages: [...s.pages, copy] }));
    setPageId(copy.id);
  };

  const deletePage = (id: string) => {
    commit((s) => ({ ...s, pages: s.pages.filter((p) => p.id !== id) }));
    if (pageId === id) setPageId(state.pages[0].id);
    select(null);
  };

  const makeHome = (id: string) =>
    commit((s) => {
      const target = s.pages.find((p) => p.id === id)!;
      const oldHome = s.pages[0];
      const rest = s.pages.filter((p) => p.id !== id && p.id !== oldHome.id);
      return {
        ...s,
        pages: [
          { ...target, slug: '' },
          { ...oldHome, slug: uniqueSlug(oldHome.title || 'old-home', rest.concat(target)) },
          ...rest,
        ],
      };
    });

  // ------------------------------------------------------------ publish & drafts

  useEffect(() => {
    if (!dirty) return;
    const t = window.setTimeout(() => saveLocalDraft(state), 600);
    return () => window.clearTimeout(t);
  }, [state, dirty]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const publish = useCallback(async () => {
    const slugs = state.pages.slice(1).map((p) => p.slug);
    if (slugs.some((s) => !s) || new Set(slugs).size !== slugs.length) {
      notify('Two pages share the same web address (or one is empty). Fix it in page settings before publishing.', 'err');
      return;
    }
    setPublishing(true);
    try {
      await publishSite(state, savedPageIds);
      setSavedState(state);
      setSavedPageIds(state.pages.map((p) => p.id));
      clearLocalDraft();
      onPublished(state);
      notify('Published! Your changes are live.');
    } catch (e) {
      console.error(e);
      const msg = e instanceof Error ? e.message : String(e);
      notify(/permission|insufficient/i.test(msg) ? 'Publishing was blocked by the database rules. Deploy the updated firestore.rules (see README) and try again.' : msg, 'err');
    } finally {
      setPublishing(false);
    }
  }, [state, savedPageIds, onPublished, notify]);

  // ------------------------------------------------------------ keyboard

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void publish();
        return;
      }
      if (typing) return;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === 'd' && selected) {
        e.preventDefault();
        duplicateBlock(selected.id);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        e.preventDefault();
        if (elementId && selected.type === 'freeform') {
          updateBlock(selected.id, (b) => ({ ...b, props: { ...b.props, elements: (b.props.elements as FreeElement[]).filter((el) => el.id !== elementId) } }));
          setElementId(null);
        } else deleteBlock(selected.id);
      } else if (e.key === 'Escape') {
        if (elementId) setElementId(null);
        else select(null);
        setPreview(false);
      } else if (elementId && selected?.type === 'freeform' && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step / 2 : e.key === 'ArrowRight' ? step / 2 : 0;
        const dy = e.key === 'ArrowUp' ? -step * 2 : e.key === 'ArrowDown' ? step * 2 : 0;
        updateBlock(
          selected.id,
          (b) => ({
            ...b,
            props: {
              ...b.props,
              elements: (b.props.elements as FreeElement[]).map((el) => (el.id === elementId ? { ...el, x: Math.max(0, Math.min(100 - el.w, el.x + dx)), y: Math.max(0, el.y + dy) } : el)),
            },
          }),
          `${elementId}:nudge`
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [publish, undo, redo, selected, elementId, duplicateBlock, deleteBlock, updateBlock, select]);

  // ------------------------------------------------------------ fonts & services

  useEffect(() => {
    const names = new Set<string | undefined>([state.settings.theme.headingFont, state.settings.theme.bodyFont]);
    state.pages.forEach((p) =>
      p.blocks.forEach((b) => {
        names.add(b.style.headingFont);
        names.add(b.style.bodyFont);
        if (b.type === 'freeform') (b.props.elements as FreeElement[]).forEach((el) => names.add(el.fontFamily));
      })
    );
    ensureFonts([...names]);
  }, [state]);

  const linkOptions = useMemo(() => {
    const opts: { label: string; value: string }[] = [];
    state.pages.forEach((p, i) => {
      opts.push({ label: `📄 ${p.title}`, value: i === 0 ? '#/' : `#/${p.slug}` });
      p.blocks.forEach((b) => b.style.anchor && opts.push({ label: `   ↳ ${BLOCK_MAP[b.type].label} (#${b.style.anchor})`, value: `#${b.style.anchor}` }));
    });
    return opts;
  }, [state.pages]);

  const services: EditorServices = useMemo(
    () => ({
      notify,
      linkOptions,
      pickMedia: (accept) => new Promise((resolve) => setPickRequest({ accept, resolve })),
      upload: async (file) => {
        try {
          const asset = await uploadMedia(file);
          notify(`Uploaded ${file.name}`);
          return asset.src;
        } catch (e) {
          notify(e instanceof Error ? e.message : 'Upload failed', 'err');
          return null;
        }
      },
    }),
    [notify, linkOptions]
  );

  const insertHint = insertAt !== null ? (insertAt === 0 ? 'Adding at the top of the page' : `Adding after “${BLOCK_MAP[page.blocks[insertAt - 1]?.type]?.label ?? 'section'}”`) : null;

  // ------------------------------------------------------------ render

  const rail: { id: Panel; label: string; icon: typeof Plus }[] = [
    { id: 'add', label: 'Add', icon: Plus },
    { id: 'layers', label: 'Sections', icon: Layers },
    { id: 'pages', label: 'Pages', icon: FileText },
    { id: 'design', label: 'Design', icon: Palette },
  ];

  return (
    <ServicesContext.Provider value={services}>
      <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden" style={{ fontFamily: 'Manrope, sans-serif' }}>
        {/* ---------------- Top bar ---------------- */}
        <header className="h-12 shrink-0 flex items-center gap-3 px-3 border-b border-zinc-800 bg-zinc-900">
          <button type="button" onClick={onExit} className={`${ui.btn} ${ui.btnGhost}`} title="Back to website">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-semibold truncate">{state.settings.brandName || 'Site'} Studio</span>
            <span className="text-zinc-700">/</span>
            <select
              value={page.id}
              onChange={(e) => {
                setPageId(e.target.value);
                select(null);
              }}
              className="bg-transparent text-[13px] text-zinc-300 hover:text-white focus:outline-none cursor-pointer max-w-[160px]"
            >
              {state.pages.map((p) => (
                <option key={p.id} value={p.id} className="bg-zinc-900">
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 flex items-center justify-center gap-3">
            <div className="flex items-center rounded-md border border-zinc-800 bg-zinc-950 p-0.5">
              {(
                [
                  ['desktop', Monitor, 'Computer'],
                  ['tablet', Tablet, 'Tablet'],
                  ['mobile', Smartphone, 'Phone'],
                ] as const
              ).map(([d, Icon, label]) => (
                <button
                  key={d}
                  type="button"
                  title={`Preview on ${label}`}
                  onClick={() => setDevice(d)}
                  className={`w-8 h-7 inline-flex items-center justify-center rounded cursor-pointer ${device === d ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
            <div className="flex items-center">
              <button type="button" className={ui.iconBtn} onClick={undo} disabled={!hist.past.length} title="Undo (Ctrl+Z)">
                <Undo2 className="w-4 h-4" />
              </button>
              <button type="button" className={ui.iconBtn} onClick={redo} disabled={!hist.future.length} title="Redo (Ctrl+Shift+Z)">
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
            <button type="button" onClick={() => setPreview((p) => !p)} className={`${ui.btn} ${preview ? ui.btnPrimary : ui.btnOutline}`}>
              {preview ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {preview ? 'Back to editing' : 'Preview'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className={`hidden lg:inline text-[11px] ${dirty || !publishedExists ? 'text-amber-300' : 'text-zinc-500'}`}>{dirty ? '● Unpublished changes' : publishedExists ? 'All changes live' : 'Not published yet'}</span>
            <button type="button" onClick={() => setLibraryOpen(true)} className={`${ui.btn} ${ui.btnGhost}`} title="Media library">
              <FolderOpen className="w-4 h-4" />
              <span className="hidden xl:inline">Media</span>
            </button>
            <button type="button" onClick={() => setContentOpen(true)} className={`${ui.btn} ${ui.btnGhost}`} title="Projects, services, testimonials, inbox">
              <Library className="w-4 h-4" />
              <span className="hidden xl:inline">Content & Inbox</span>
            </button>
            <a href={`#/${page.slug}`} target="_blank" rel="noopener noreferrer" className={`${ui.btn} ${ui.btnGhost}`} title="Open live site in new tab">
              <ExternalLink className="w-4 h-4" />
            </a>
            <button type="button" onClick={() => void publish()} disabled={publishing || (!dirty && publishedExists)} className={`${ui.btn} ${ui.btnPrimary} !px-3.5`}>
              {publishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
              Publish
            </button>
            <button
              type="button"
              className={ui.iconBtn}
              title={`Sign out (${user?.email})`}
              onClick={async () => {
                if (dirty && !confirm('You have unpublished changes. They are kept as a draft on this computer. Sign out anyway?')) return;
                await signOutUser();
                onExit();
              }}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {draftOffer && (
          <div className="shrink-0 flex items-center justify-center gap-3 px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-[12px] text-amber-200">
            You have unpublished edits from {new Date(draftOffer.savedAt).toLocaleString()}.
            <button
              type="button"
              className={`${ui.btn} bg-amber-400 text-zinc-950 hover:bg-amber-300 !py-1`}
              onClick={() => {
                commit(() => draftOffer.state);
                setPageId(draftOffer.state.pages[0].id);
                setDraftOffer(null);
              }}
            >
              Restore them
            </button>
            <button
              type="button"
              className={`${ui.btn} ${ui.btnGhost} !py-1`}
              onClick={() => {
                clearLocalDraft();
                setDraftOffer(null);
              }}
            >
              Discard
            </button>
          </div>
        )}

        {!publishedExists && !dirty && (
          <div className="shrink-0 flex items-center justify-center gap-3 px-4 py-2 bg-blue-500/10 border-b border-blue-500/30 text-[12px] text-blue-200">
            Your site is showing the starter layout. Press <b>Publish</b> once to save it, then edit freely.
          </div>
        )}

        <div className="flex-1 flex min-h-0">
          {/* ---------------- Left rail + panel ---------------- */}
          {!preview && (
            <>
              <nav className="w-[60px] shrink-0 flex flex-col items-center gap-1 py-2 border-r border-zinc-800 bg-zinc-900">
                {rail.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPanel(id)}
                    className={`w-12 py-2 flex flex-col items-center gap-1 rounded-lg text-[10px] font-medium cursor-pointer transition-colors ${panel === id ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </nav>
              <aside className="w-[272px] shrink-0 border-r border-zinc-800 bg-zinc-900/60 min-h-0">
                {panel === 'add' && <AddPanel onAdd={(t) => insertBlock(t)} insertHint={insertHint} onCancelInsert={() => setInsertAt(null)} />}
                {panel === 'layers' && <LayersPanel blocks={page.blocks} selectedId={selectedId} onSelect={(id) => { select(id); document.querySelector(`[data-block-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} onMove={moveBlock} onToggleHidden={toggleHidden} />}
                {panel === 'pages' && (
                  <PagesPanel
                    pages={state.pages}
                    currentId={page.id}
                    onSelect={(id) => {
                      setPageId(id);
                      select(null);
                    }}
                    onAdd={addPage}
                    onDuplicate={duplicatePage}
                    onDelete={deletePage}
                    onMove={(from, to) => commit((s) => ({ ...s, pages: moveItem(s.pages, from, to) }))}
                    onToggleNav={(id) => updatePage(id, (p) => ({ ...p, showInNav: !p.showInNav }))}
                    onMakeHome={makeHome}
                  />
                )}
                {panel === 'design' && <DesignPanel settings={state.settings} onChange={setSettings} />}
              </aside>
            </>
          )}

          {/* ---------------- Canvas ---------------- */}
          <Canvas
            state={state}
            page={page}
            device={device}
            preview={preview}
            data={{ videos: lib.videos, services: lib.services, testimonials: lib.testimonials }}
            selectedId={selectedId}
            selectedElementId={elementId}
            onSelect={select}
            onPatchProps={(id, patch, key) => updateBlock(id, (b) => ({ ...b, props: { ...b.props, ...patch } }), key)}
            onMoveBlock={moveBlock}
            onInsertNew={(t, i) => insertBlock(t, i)}
            onDuplicate={duplicateBlock}
            onDelete={deleteBlock}
            onToggleHidden={toggleHidden}
            onRequestInsert={(i) => {
              setInsertAt(i);
              setPanel('add');
            }}
            onOpenDesign={() => {
              select(null);
              setPanel('design');
            }}
            onGoToPage={(id) => setPageId(id)}
          />

          {/* ---------------- Inspector ---------------- */}
          {!preview && (
            <aside className="w-[316px] shrink-0 border-l border-zinc-800 bg-zinc-900/60 min-h-0">
              {selected ? (
                <BlockInspector
                  key={selected.id}
                  block={selected}
                  theme={state.settings.theme}
                  elementId={elementId}
                  styleClipboard={styleClipboard}
                  setStyleClipboard={(s) => {
                    setStyleClipboard(s);
                    notify('Design copied — select another section and press “Paste design”');
                  }}
                  actions={{
                    setProps: (patch, key) => updateBlock(selected.id, (b) => ({ ...b, props: { ...b.props, ...patch } }), key),
                    setStyle: (patch, key) => updateBlock(selected.id, (b) => ({ ...b, style: { ...b.style, ...patch } }), key),
                    duplicate: () => duplicateBlock(selected.id),
                    remove: () => deleteBlock(selected.id),
                    move: (dir) => {
                      const i = page.blocks.indexOf(selected);
                      if (dir < 0 && i > 0) moveBlock(i, i - 1);
                      if (dir > 0 && i < page.blocks.length - 1) moveBlock(i, i + 2);
                    },
                    toggleHidden: () => toggleHidden(selected.id),
                    selectElement: (id) => setElementId(id),
                  }}
                />
              ) : (
                <PageInspector page={page} isHome={pageIndex === 0} pages={state.pages} onChange={(patch, key) => updatePage(page.id, (p) => ({ ...p, ...patch }), key)} />
              )}
            </aside>
          )}
        </div>

        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[400] flex items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] shadow-2xl ${
              toast.type === 'ok' ? 'bg-zinc-100 text-zinc-900' : 'bg-rose-600 text-white max-w-lg'
            }`}
          >
            {toast.type === 'ok' && <Check className="w-4 h-4 text-emerald-600" />}
            {toast.text}
          </div>
        )}

        {libraryOpen && <MediaLibrary accept="any" onClose={() => setLibraryOpen(false)} />}
        {pickRequest && (
          <MediaLibrary
            accept={pickRequest.accept}
            onPick={(src) => {
              pickRequest.resolve(src);
              setPickRequest(null);
            }}
            onClose={() => {
              pickRequest.resolve(null);
              setPickRequest(null);
            }}
          />
        )}

        {contentOpen && (
          <div className="fixed inset-0 z-[250] overflow-y-auto bg-[#09090B]">
            <AdminStudio
              user={user}
              authReady
              isAdmin
              profile={lib.profile}
              videos={lib.videos}
              services={lib.services}
              testimonials={lib.testimonials}
              hasRemoteData={lib.hasRemoteData}
              onRefresh={lib.onRefresh}
              onBackToSite={() => setContentOpen(false)}
              backLabel="Back to editor"
            />
          </div>
        )}
      </div>
    </ServicesContext.Provider>
  );
}
