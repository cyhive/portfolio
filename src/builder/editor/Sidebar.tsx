import { useState } from 'react';
import {
  BarChart3,
  Clapperboard,
  Code2,
  Columns2,
  Copy,
  Eye,
  EyeOff,
  Film,
  GripVertical,
  Heading,
  Home,
  Image,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  Move,
  MoveHorizontal,
  Plus,
  Quote,
  SeparatorHorizontal,
  Sparkles,
  Trash2,
  Type,
  Wrench,
  X,
} from 'lucide-react';
import { THEME_PRESETS } from '../defaultSite';
import { BLOCK_MAP, BLOCKS, type BlockDef } from '../registry';
import type { Block, BlockType, Page, SiteSettings, Theme } from '../types';
import { FontInput, ListEditor, LinkInput, TextInput } from './fields';
import { MediaInput, useServices } from './media';
import { emailInquiry, isValidNotifyTarget } from '../notify';
import { ColorInput, Section, Segmented, Slider, Toggle, ui } from './ui';
import { uid } from '../utils';

export const BLOCK_ICONS: Record<string, typeof Type> = {
  Sparkles,
  Heading,
  Type,
  Image,
  Film,
  LayoutGrid,
  Columns2,
  LayoutDashboard,
  BarChart3,
  Quote,
  MousePointerClick,
  MoveHorizontal,
  SeparatorHorizontal,
  Minus,
  Move,
  Code2,
  Clapperboard,
  Wrench,
  MessageSquareQuote,
  Mail,
};

export function BlockIcon({ type, className = 'w-4 h-4' }: { type: BlockType; className?: string }) {
  const Icon = BLOCK_ICONS[BLOCK_MAP[type].icon] || Type;
  return <Icon className={className} />;
}

function PanelHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 h-12 border-b border-zinc-800 shrink-0">
      <h2 className="text-[13px] font-semibold text-zinc-100">{title}</h2>
      {children}
    </div>
  );
}

// --------------------------------------------------------------- Pages

export function PagesPanel({
  pages,
  currentId,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onMove,
  onToggleNav,
  onMakeHome,
}: {
  pages: Page[];
  currentId: string;
  onSelect: (id: string) => void;
  onAdd: (title: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onToggleNav: (id: string) => void;
  onMakeHome: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  return (
    <div className="flex flex-col h-full">
      <PanelHeader title="Pages">
        <button type="button" onClick={() => setAdding(true)} className={`${ui.btn} ${ui.btnPrimary} !py-1`}>
          <Plus className="w-3.5 h-3.5" /> New page
        </button>
      </PanelHeader>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {adding && (
          <form
            className="p-2 rounded-md border border-blue-500/50 bg-blue-500/5 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return;
              onAdd(title.trim());
              setTitle('');
              setAdding(false);
            }}
          >
            <input autoFocus className={ui.input} placeholder="Page name, e.g. Projects" value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="flex gap-1.5">
              <button type="submit" className={`${ui.btn} ${ui.btnPrimary} flex-1`}>
                Create page
              </button>
              <button type="button" onClick={() => setAdding(false)} className={`${ui.btn} ${ui.btnGhost}`}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {pages.map((p, i) => {
          const isHome = i === 0;
          return (
            <div
              key={p.id}
              className={`relative group rounded-md ${drag === i ? 'opacity-40' : ''}`}
              onDragOver={(e) => {
                if (drag === null || isHome) return;
                e.preventDefault();
                const r = e.currentTarget.getBoundingClientRect();
                setOver(Math.max(1, e.clientY < r.top + r.height / 2 ? i : i + 1));
              }}
              onDrop={(e) => {
                if (drag === null || over === null) return;
                e.preventDefault();
                onMove(drag, over);
                setDrag(null);
                setOver(null);
              }}
            >
              {over === i && <div className="absolute -top-px inset-x-2 h-0.5 bg-blue-500" />}
              {over === i + 1 && i === pages.length - 1 && <div className="absolute -bottom-px inset-x-2 h-0.5 bg-blue-500" />}
              <div
                onClick={() => onSelect(p.id)}
                className={`flex items-center gap-1.5 px-2 py-2 rounded-md cursor-pointer ${p.id === currentId ? 'bg-zinc-800 text-white' : 'text-zinc-300 hover:bg-zinc-800/60'}`}
              >
                {isHome ? (
                  <Home className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                ) : (
                  <span
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/x-kf-page', p.id);
                      setDrag(i);
                    }}
                    onDragEnd={() => {
                      setDrag(null);
                      setOver(null);
                    }}
                    className="cursor-grab text-zinc-600 hover:text-zinc-300"
                    title="Drag to reorder"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] truncate">{p.title || 'Untitled'}</p>
                  <p className="text-[10.5px] text-zinc-500 truncate">/{p.slug}</p>
                </div>
                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className={`${ui.iconBtn} !w-6 !h-6`} title={p.showInNav ? 'Shown in menu — click to hide' : 'Hidden from menu — click to show'} onClick={() => onToggleNav(p.id)}>
                    {p.showInNav ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                  {!isHome && (
                    <button type="button" className={`${ui.iconBtn} !w-6 !h-6`} title="Make this the home page" onClick={() => onMakeHome(p.id)}>
                      <Home className="w-3 h-3" />
                    </button>
                  )}
                  <button type="button" className={`${ui.iconBtn} !w-6 !h-6`} title="Duplicate page" onClick={() => onDuplicate(p.id)}>
                    <Copy className="w-3 h-3" />
                  </button>
                  {!isHome && (
                    <button
                      type="button"
                      className={`${ui.iconBtn} !w-6 !h-6 hover:!text-rose-300`}
                      title="Delete page"
                      onClick={() => confirm(`Delete the page "${p.title}"? (You can undo with Ctrl+Z.)`) && onDelete(p.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <p className="px-2 pt-3 text-[11px] text-zinc-500 leading-relaxed">
          The first page is your home page. Drag pages to change their order in the menu. Click a page to edit it; page name, address and menu visibility are on the right.
        </p>
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Add sections

export function AddPanel({ onAdd, insertHint, onCancelInsert }: { onAdd: (t: BlockType) => void; insertHint: string | null; onCancelInsert: () => void }) {
  const cats: BlockDef['category'][] = ['Layout', 'Text', 'Media', 'Portfolio', 'Advanced'];
  return (
    <div className="flex flex-col h-full">
      <PanelHeader title="Add a section" />
      {insertHint && (
        <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-md bg-blue-500/10 border border-blue-500/40 px-2.5 py-1.5 text-[11px] text-blue-200">
          <span className="truncate">{insertHint}</span>
          <button type="button" onClick={onCancelInsert} className="shrink-0 cursor-pointer hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        <p className="text-[11px] text-zinc-500">Drag a section onto the page, or click to add it.</p>
        {cats.map((cat) => (
          <div key={cat}>
            <h3 className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">{cat}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {BLOCKS.filter((b) => b.category === cat).map((b) => (
                <button
                  key={b.type}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'copy';
                    e.dataTransfer.setData('application/x-kf-new', b.type);
                  }}
                  onClick={() => onAdd(b.type)}
                  title={b.description}
                  className="group flex flex-col items-start gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/60 p-2.5 text-left hover:border-blue-500 hover:bg-zinc-900 cursor-grab active:cursor-grabbing"
                >
                  <span className="w-7 h-7 rounded-md bg-zinc-800 group-hover:bg-blue-600 flex items-center justify-center text-zinc-300 group-hover:text-white transition-colors">
                    <BlockIcon type={b.type} className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[12px] font-medium text-zinc-200 leading-tight">{b.label}</span>
                  <span className="text-[10.5px] text-zinc-500 leading-snug line-clamp-2">{b.description}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Layers

export function LayersPanel({
  blocks,
  selectedId,
  onSelect,
  onMove,
  onToggleHidden,
}: {
  blocks: Block[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onToggleHidden: (id: string) => void;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const summary = (b: Block) => String(b.props.heading || b.props.text || b.props.caption || b.props.kicker || '').split('\n')[0].slice(0, 40);
  return (
    <div className="flex flex-col h-full">
      <PanelHeader title="Sections on this page" />
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {blocks.length === 0 && <p className="p-3 text-[12px] text-zinc-500">This page is empty. Add a section to begin.</p>}
        {blocks.map((b, i) => (
          <div
            key={b.id}
            className={`relative ${drag === i ? 'opacity-40' : ''}`}
            onDragOver={(e) => {
              if (drag === null) return;
              e.preventDefault();
              const r = e.currentTarget.getBoundingClientRect();
              setOver(e.clientY < r.top + r.height / 2 ? i : i + 1);
            }}
            onDrop={(e) => {
              if (drag === null || over === null) return;
              e.preventDefault();
              onMove(drag, over);
              setDrag(null);
              setOver(null);
            }}
          >
            {over === i && <div className="absolute -top-px inset-x-2 h-0.5 bg-blue-500 z-10" />}
            {over === i + 1 && i === blocks.length - 1 && <div className="absolute -bottom-px inset-x-2 h-0.5 bg-blue-500 z-10" />}
            <div
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-kf-layer', b.id);
                setDrag(i);
              }}
              onDragEnd={() => {
                setDrag(null);
                setOver(null);
              }}
              onClick={() => onSelect(b.id)}
              className={`group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer ${b.id === selectedId ? 'bg-blue-600/20 text-white ring-1 ring-blue-500/50' : 'text-zinc-300 hover:bg-zinc-800/70'} ${b.hidden ? 'opacity-50' : ''}`}
            >
              <GripVertical className="w-3.5 h-3.5 text-zinc-600 cursor-grab shrink-0" />
              <BlockIcon type={b.type} className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] truncate">{BLOCK_MAP[b.type].label}</p>
                {summary(b) && <p className="text-[10.5px] text-zinc-500 truncate">{summary(b)}</p>}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleHidden(b.id);
                }}
                className={`${ui.iconBtn} !w-6 !h-6 ${b.hidden ? '' : 'opacity-0 group-hover:opacity-100'}`}
                title={b.hidden ? 'Show' : 'Hide'}
              >
                {b.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Design (theme, header, footer)

export function DesignPanel({ settings, onChange }: { settings: SiteSettings; onChange: (fn: (s: SiteSettings) => SiteSettings, key?: string) => void }) {
  const t = settings.theme;
  const setT = (patch: Partial<Theme>, key?: string) => onChange((s) => ({ ...s, theme: { ...s.theme, ...patch } }), key && `theme:${key}`);
  const setNav = (patch: Partial<SiteSettings['nav']>, key?: string) => onChange((s) => ({ ...s, nav: { ...s.nav, ...patch } }), key && `nav:${key}`);
  const setFooter = (patch: Partial<SiteSettings['footer']>, key?: string) => onChange((s) => ({ ...s, footer: { ...s.footer, ...patch } }), key && `footer:${key}`);

  return (
    <div className="flex flex-col h-full">
      <PanelHeader title="Site design" />
      <div className="flex-1 overflow-y-auto">
        <Section title="Quick themes">
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_PRESETS.map((p) => {
              const th = { ...t, ...p.theme };
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setT(p.theme)}
                  className="rounded-md border border-zinc-800 hover:border-blue-500 overflow-hidden text-left cursor-pointer"
                >
                  <div className="h-12 px-2.5 py-2 flex flex-col justify-between" style={{ background: th.bg, color: th.text }}>
                    <span className="text-[13px] leading-none" style={{ fontFamily: `"${th.headingFont}"` }}>
                      Aa
                    </span>
                    <span className="flex gap-1">
                      {[th.accent, th.text, th.muted, th.surface].map((c, i) => (
                        <span key={i} className="w-3 h-3 rounded-full border border-black/20" style={{ background: c }} />
                      ))}
                    </span>
                  </div>
                  <p className="px-2 py-1 text-[11px] text-zinc-300 bg-zinc-950">{p.name}</p>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Brand">
          <TextInput label="Site name" value={settings.brandName} onChange={(v) => onChange((s) => ({ ...s, brandName: v }), 'brand')} />
          <MediaInput label="Logo (optional)" accept="image" value={settings.logoUrl} onChange={(v) => onChange((s) => ({ ...s, logoUrl: v }))} />
          {settings.logoUrl && <Slider label="Logo height" value={settings.logoHeight} min={14} max={80} unit="px" onChange={(v) => onChange((s) => ({ ...s, logoHeight: v ?? 28 }), 'logoH')} />}
        </Section>

        <Section title="Colors">
          <ColorInput label="Page background" value={t.bg} noReset onChange={(v) => v && setT({ bg: v }, 'bg')} />
          <ColorInput label="Cards & panels" value={t.surface} noReset onChange={(v) => v && setT({ surface: v }, 'surface')} />
          <ColorInput label="Main text" value={t.text} noReset onChange={(v) => v && setT({ text: v }, 'text')} />
          <ColorInput label="Secondary text" value={t.muted} noReset onChange={(v) => v && setT({ muted: v }, 'muted')} />
          <ColorInput label="Accent" value={t.accent} noReset onChange={(v) => v && setT({ accent: v }, 'accent')} />
          <ColorInput label="Text on accent buttons" value={t.accentText} noReset onChange={(v) => v && setT({ accentText: v }, 'accentText')} />
          <ColorInput label="Lines & borders" value={t.border} noReset onChange={(v) => v && setT({ border: v }, 'border')} />
        </Section>

        <Section title="Typography">
          <FontInput label="Headings" value={t.headingFont} allowDefault={false} onChange={(v) => v && setT({ headingFont: v })} />
          <FontInput label="Body text" value={t.bodyFont} allowDefault={false} onChange={(v) => v && setT({ bodyFont: v })} />
          <Slider label="Base text size" value={t.baseSize} min={12} max={22} unit="px" onChange={(v) => setT({ baseSize: v ?? 16 }, 'base')} />
          <Slider label="Heading weight" value={t.headingWeight} min={100} max={900} step={100} onChange={(v) => setT({ headingWeight: v ?? 600 }, 'hw')} />
        </Section>

        <Section title="Shapes & layout">
          <div>
            <span className={ui.label}>Button shape</span>
            <Segmented
              value={t.buttonStyle}
              onChange={(v) => setT({ buttonStyle: v })}
              options={[
                { value: 'square', label: 'Square' },
                { value: 'rounded', label: 'Rounded' },
                { value: 'pill', label: 'Pill' },
              ]}
            />
          </div>
          <Slider label="Corner rounding" value={t.radius} min={0} max={40} unit="px" onChange={(v) => setT({ radius: v ?? 0 }, 'radius')} />
          <Slider label="Wide content width" value={t.maxWidth} min={960} max={1680} step={10} unit="px" onChange={(v) => setT({ maxWidth: v ?? 1280 }, 'max')} />
        </Section>

        <Section title="Top menu" defaultOpen={false}>
          <Toggle label="Show top menu" checked={settings.nav.show} onChange={(v) => setNav({ show: v })} />
          <Toggle label="Stick to top when scrolling" checked={settings.nav.sticky} onChange={(v) => setNav({ sticky: v })} />
          <div>
            <span className={ui.label}>Menu position</span>
            <Segmented value={settings.nav.align} onChange={(v) => setNav({ align: v })} options={[{ value: 'right', label: 'Right' }, { value: 'center', label: 'Center' }]} />
          </div>
          <p className="text-[11px] text-zinc-500">Pages marked “show in menu” appear automatically. Add extra links below (e.g. to sections like #work).</p>
          <ListEditor
            field={{
              kind: 'list',
              key: 'extraLinks',
              label: 'Extra menu links',
              itemLabel: 'Link',
              titleKey: 'label',
              itemFields: [
                { kind: 'text', key: 'label', label: 'Label' },
                { kind: 'link', key: 'link', label: 'Link' },
              ],
              newItem: () => ({ id: uid('nl'), label: 'New link', link: '#/' }),
            }}
            value={settings.nav.extraLinks}
            onChange={(v) => setNav({ extraLinks: v })}
          />
          <TextInput label="Highlighted button label (empty = none)" value={settings.nav.ctaLabel} onChange={(v) => setNav({ ctaLabel: v }, 'cta')} />
          <LinkInput label="Highlighted button link" value={settings.nav.ctaLink} onChange={(v) => setNav({ ctaLink: v }, 'ctaL')} />
        </Section>

        <Section title="Contact form emails">
          <ContactEmailSettings
            value={settings.contact?.notifyEmail || ''}
            siteName={settings.brandName}
            onChange={(v) => onChange((s) => ({ ...s, contact: { ...s.contact, notifyEmail: v } }), 'notifyEmail')}
          />
        </Section>

        <Section title="Footer & social links" defaultOpen={false}>
          <Toggle label="Show footer" checked={settings.footer.show} onChange={(v) => setFooter({ show: v })} />
          <TextInput label="Footer text" multiline value={settings.footer.text} onChange={(v) => setFooter({ text: v }, 'text')} />
          <TextInput label="Copyright line" value={settings.footer.copyright} onChange={(v) => setFooter({ copyright: v }, 'copy')} />
          <ListEditor
            field={{
              kind: 'list',
              key: 'socials',
              label: 'Social links',
              itemLabel: 'Social link',
              titleKey: 'label',
              itemFields: [
                { kind: 'text', key: 'label', label: 'Name (e.g. Instagram)' },
                { kind: 'link', key: 'url', label: 'URL' },
              ],
              newItem: () => ({ id: uid('so'), label: 'Instagram', url: 'https://instagram.com/' }),
            }}
            value={settings.footer.socials}
            onChange={(v) => setFooter({ socials: v })}
          />
        </Section>
      </div>
    </div>
  );
}


function ContactEmailSettings({ value, siteName, onChange }: { value: string; siteName: string; onChange: (v: string) => void }) {
  const { notify } = useServices();
  const [testing, setTesting] = useState(false);
  const valid = !value.trim() || isValidNotifyTarget(value);
  return (
    <div className="space-y-2.5">
      <TextInput label="Send enquiries to this email" value={value} placeholder="you@example.com" onChange={(v) => onChange(v.trim())} />
      {!valid && <p className="text-[11px] text-rose-300">That doesn’t look like a valid email address.</p>}
      <p className="text-[11px] text-zinc-500 leading-relaxed">
        Every message from the contact form is emailed here and also saved in <b className="text-zinc-300">Content &amp; Inbox</b>. Leave empty to only use the Inbox. Press <b className="text-zinc-300">Publish</b> after changing it.
      </p>
      <button
        type="button"
        disabled={testing || !value.trim() || !valid}
        className={`${ui.btn} ${ui.btnOutline} w-full`}
        onClick={async () => {
          setTesting(true);
          try {
            await emailInquiry(value, siteName, {
              name: 'Test message',
              email: 'test@example.com',
              message: 'This is a test from your site editor. If you can read this, contact-form emails are working.',
            });
            notify('Test sent. Check the inbox (and spam). The first time, click “Activate Form” in the email from FormSubmit.');
          } catch (e) {
            notify(e instanceof Error ? e.message : 'Could not send the test email.', 'err');
          } finally {
            setTesting(false);
          }
        }}
      >
        {testing ? 'Sending…' : 'Send test email'}
      </button>
      <p className="text-[10.5px] text-zinc-500 leading-relaxed">
        First time with a new address: FormSubmit sends an “Activate Form” email to it. Click it once; after that every enquiry arrives normally.
      </p>
    </div>
  );
}
