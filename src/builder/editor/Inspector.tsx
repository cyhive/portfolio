import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BringToFront,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  Heading,
  Image,
  MousePointerClick,
  Paintbrush,
  SendToBack,
  Square,
  Trash2,
  Type,
  Video,
} from 'lucide-react';
import { BLOCK_MAP } from '../registry';
import type { Block, BlockStyle, FreeElement, FreeKind, Page, Theme } from '../types';
import { slugify } from '../utils';
import { FieldControl, FontInput, LinkInput, SelectInput, TextInput } from './fields';
import { MediaInput } from './media';
import { ColorInput, Section, Segmented, Slider, Toggle, ui } from './ui';

export interface InspectorActions {
  setProps: (patch: Record<string, unknown>, key?: string) => void;
  setStyle: (patch: Partial<BlockStyle>, key?: string) => void;
  duplicate: () => void;
  remove: () => void;
  move: (dir: -1 | 1) => void;
  toggleHidden: () => void;
  selectElement: (id: string | null) => void;
}

const ALIGN_OPTS = [
  { value: 'left' as const, label: <AlignLeft className="w-3.5 h-3.5" />, title: 'Left' },
  { value: 'center' as const, label: <AlignCenter className="w-3.5 h-3.5" />, title: 'Center' },
  { value: 'right' as const, label: <AlignRight className="w-3.5 h-3.5" />, title: 'Right' },
];

export function BlockInspector({
  block,
  theme,
  elementId,
  actions,
  styleClipboard,
  setStyleClipboard,
}: {
  block: Block;
  theme: Theme;
  elementId: string | null;
  actions: InspectorActions;
  styleClipboard: BlockStyle | null;
  setStyleClipboard: (s: BlockStyle) => void;
}) {
  const [tab, setTab] = useState<'content' | 'style' | 'advanced'>('content');
  const def = BLOCK_MAP[block.type];
  const s = block.style;
  const setS = (patch: Partial<BlockStyle>, key?: string) => actions.setStyle(patch, key);
  const element = block.type === 'freeform' && elementId ? (block.props.elements as FreeElement[]).find((e) => e.id === elementId) : undefined;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-3 pb-2 border-b border-zinc-800">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Section</p>
            <h2 className="text-sm font-semibold text-zinc-100 truncate">{def.label}</h2>
          </div>
          <div className="flex items-center">
            <button type="button" className={ui.iconBtn} title="Move up" onClick={() => actions.move(-1)}>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button type="button" className={ui.iconBtn} title="Move down" onClick={() => actions.move(1)}>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button type="button" className={ui.iconBtn} title="Duplicate (Ctrl+D)" onClick={actions.duplicate}>
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button type="button" className={ui.iconBtn} title={block.hidden ? 'Show section' : 'Hide section'} onClick={actions.toggleHidden}>
              {block.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
            <button type="button" className={`${ui.iconBtn} hover:!text-rose-300`} title="Delete (Del)" onClick={actions.remove}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="mt-3">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'content', label: 'Content' },
              { value: 'style', label: 'Design' },
              { value: 'advanced', label: 'Settings' },
            ]}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {tab === 'content' && (
          <>
            {block.type === 'freeform' && <FreeformTools block={block} element={element} actions={actions} />}
            <div className="p-4 space-y-3.5">
              {def.fields.map((f) => (
                <FieldControl key={f.key} field={f} value={block.props[f.key]} onChange={(v) => actions.setProps({ [f.key]: v }, `${block.id}:${f.key}`)} />
              ))}
              <p className="text-[11px] text-zinc-500 leading-relaxed pt-2">
                Tip: you can also click any text in the preview and type directly.
              </p>
            </div>
          </>
        )}

        {tab === 'style' && (
          <>
            <Section title="Layout">
              <div>
                <span className={ui.label}>Content width</span>
                <Segmented
                  value={s.width || 'normal'}
                  onChange={(v) => setS({ width: v })}
                  options={[
                    { value: 'narrow', label: 'Narrow' },
                    { value: 'normal', label: 'Normal' },
                    { value: 'wide', label: 'Wide' },
                    { value: 'full', label: 'Full' },
                  ]}
                />
              </div>
              <div>
                <span className={ui.label}>Text alignment</span>
                <Segmented value={s.align || 'left'} onChange={(v) => setS({ align: v })} options={ALIGN_OPTS} />
              </div>
              <Slider label="Space above" value={s.paddingTop} placeholder={48} min={0} max={320} unit="px" onChange={(v) => setS({ paddingTop: v }, `${block.id}:pt`)} />
              <Slider label="Space below" value={s.paddingBottom} placeholder={48} min={0} max={320} unit="px" onChange={(v) => setS({ paddingBottom: v }, `${block.id}:pb`)} />
              <Slider label="Minimum height" value={s.minHeight} placeholder={0} min={0} max={1200} step={10} unit="px" onChange={(v) => setS({ minHeight: v || undefined }, `${block.id}:mh`)} />
            </Section>

            <Section title="Text">
              <Slider label="Heading size" value={s.headingSize} placeholder={40} min={14} max={160} unit="px" onChange={(v) => setS({ headingSize: v }, `${block.id}:hs`)} />
              <Slider label="Body text size" value={s.textSize} placeholder={theme.baseSize} min={11} max={32} unit="px" onChange={(v) => setS({ textSize: v }, `${block.id}:ts`)} />
              <FontInput label="Heading font" value={s.headingFont} onChange={(v) => setS({ headingFont: v })} />
              <FontInput label="Body font" value={s.bodyFont} onChange={(v) => setS({ bodyFont: v })} />
              <Slider label="Heading weight" value={s.headingWeight} placeholder={theme.headingWeight} min={100} max={900} step={100} onChange={(v) => setS({ headingWeight: v }, `${block.id}:hw`)} />
            </Section>

            <Section title="Colors">
              <ColorInput label="Background" value={s.bgColor} placeholder={theme.bg} onChange={(v) => setS({ bgColor: v }, `${block.id}:bg`)} />
              <ColorInput label="Text" value={s.textColor} placeholder={theme.text} onChange={(v) => setS({ textColor: v }, `${block.id}:tc`)} />
              <ColorInput label="Secondary text" value={s.mutedColor} placeholder={theme.muted} onChange={(v) => setS({ mutedColor: v }, `${block.id}:mc`)} />
              <ColorInput label="Accent (labels, buttons)" value={s.accentColor} placeholder={theme.accent} onChange={(v) => setS({ accentColor: v }, `${block.id}:ac`)} />
            </Section>

            <Section title="Background image" defaultOpen={!!s.bgImage}>
              <MediaInput label="Image or video behind this section" accept="any" value={s.bgImage} onChange={(v) => setS({ bgImage: v || undefined })} />
              {(s.bgImage || (block.type === 'hero' && block.props.layout === 'background')) && (
                <Slider label="Darken" value={s.bgOverlay} placeholder={block.type === 'hero' ? 55 : 0} min={0} max={90} unit="%" onChange={(v) => setS({ bgOverlay: v }, `${block.id}:ov`)} />
              )}
            </Section>

            <Section title="Shape" defaultOpen={false}>
              <Slider label="Corner rounding (images & cards)" value={s.radius} placeholder={theme.radius} min={0} max={48} unit="px" onChange={(v) => setS({ radius: v }, `${block.id}:rad`)} />
              <Toggle label="Line above section" checked={!!s.borderTop} onChange={(v) => setS({ borderTop: v })} />
            </Section>

            <div className="p-4 flex gap-2">
              <button type="button" className={`${ui.btn} ${ui.btnOutline} flex-1`} onClick={() => setStyleClipboard(s)}>
                <Paintbrush className="w-3.5 h-3.5" /> Copy design
              </button>
              <button type="button" disabled={!styleClipboard} className={`${ui.btn} ${ui.btnOutline} flex-1`} onClick={() => styleClipboard && setS({ ...styleClipboard, anchor: s.anchor })}>
                <ClipboardPaste className="w-3.5 h-3.5" /> Paste design
              </button>
            </div>
          </>
        )}

        {tab === 'advanced' && (
          <div className="p-4 space-y-4">
            <div>
              <TextInput label="Section ID (for links)" value={s.anchor} placeholder="e.g. work" onChange={(v) => setS({ anchor: slugify(v) || undefined }, `${block.id}:anchor`)} />
              {s.anchor && (
                <p className="text-[11px] text-zinc-500 mt-1">
                  Link to it from buttons or the menu with <code className="text-zinc-300">#{s.anchor}</code>
                </p>
              )}
            </div>
            <SelectInput
              label="Entrance animation"
              value={s.animation || 'none'}
              onChange={(v) => setS({ animation: v as BlockStyle['animation'] })}
              options={[
                { value: 'none', label: 'None' },
                { value: 'fade', label: 'Fade in' },
                { value: 'rise', label: 'Fade & rise' },
              ]}
            />
            <Toggle label="Hide on phones" checked={!!s.hideOnMobile} onChange={(v) => setS({ hideOnMobile: v })} />
            <Toggle label="Hide on computers & tablets" checked={!!s.hideOnDesktop} onChange={(v) => setS({ hideOnDesktop: v })} />
            <Toggle label="Hide everywhere (keep as draft)" checked={!!block.hidden} onChange={actions.toggleHidden} />
          </div>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Free canvas tools

const ADD_ELEMENTS: { kind: FreeKind; label: string; icon: typeof Type }[] = [
  { kind: 'heading', label: 'Heading', icon: Heading },
  { kind: 'text', label: 'Text', icon: Type },
  { kind: 'image', label: 'Image', icon: Image },
  { kind: 'video', label: 'Video', icon: Video },
  { kind: 'button', label: 'Button', icon: MousePointerClick },
  { kind: 'box', label: 'Shape', icon: Square },
];

function newElement(kind: FreeKind, z: number, y: number): FreeElement {
  const id = `el${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const base = { id, kind, x: 8, y, z };
  switch (kind) {
    case 'heading':
      return { ...base, w: 40, h: 80, text: 'New heading', fontSize: 40, fontWeight: 600 };
    case 'text':
      return { ...base, w: 36, h: 72, text: 'Write something here.', fontSize: 16 };
    case 'image':
      return { ...base, w: 30, h: 240, src: '/src/assets/images/work_brand_launch_1797852023388.jpg', fit: 'cover' };
    case 'video':
      return { ...base, w: 40, h: 260, src: '' };
    case 'button':
      return { ...base, w: 16, h: 48, text: 'Click me', link: '#contact' };
    case 'box':
      return { ...base, w: 20, h: 120, bg: '', radius: 0 };
  }
}

function FreeformTools({ block, element, actions }: { block: Block; element: FreeElement | undefined; actions: InspectorActions }) {
  const elements: FreeElement[] = block.props.elements || [];
  const setElements = (next: FreeElement[], key?: string) => actions.setProps({ elements: next }, key);
  const patchEl = (patch: Partial<FreeElement>, key?: string) =>
    element && setElements(elements.map((e) => (e.id === element.id ? { ...e, ...patch } : e)), key ? `${element.id}:${key}` : undefined);
  const maxZ = Math.max(0, ...elements.map((e) => e.z));
  const minZ = Math.min(0, ...elements.map((e) => e.z));

  return (
    <div className="border-b border-zinc-800">
      <div className="p-4 space-y-2">
        <span className={ui.label}>Add to canvas</span>
        <div className="grid grid-cols-3 gap-1.5">
          {ADD_ELEMENTS.map(({ kind, label, icon: Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => {
                const lowest = Math.max(20, ...elements.map((e) => e.y + 24)) % Math.max(200, (block.props.height || 400) - 100);
                const el = newElement(kind, maxZ + 1, lowest);
                setElements([...elements, el]);
                actions.selectElement(el.id);
              }}
              className="flex flex-col items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 py-2 text-[11px] text-zinc-300 hover:border-blue-500 hover:text-white cursor-pointer"
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
        {!element && <p className="text-[11px] text-zinc-500">Click an element on the canvas to edit it. Drag to move, pull the handles to resize. Hold Shift for free movement.</p>}
      </div>

      {element && (
        <div className="mx-3 mb-3 rounded-lg border border-blue-500/40 bg-blue-500/5">
          <div className="flex items-center justify-between px-3 py-2 border-b border-blue-500/20">
            <span className="text-[12px] font-semibold text-blue-200 capitalize">Selected: {element.kind}</span>
            <div className="flex">
              <button type="button" className={ui.iconBtn} title="Bring to front" onClick={() => patchEl({ z: maxZ + 1 })}>
                <BringToFront className="w-3.5 h-3.5" />
              </button>
              <button type="button" className={ui.iconBtn} title="Send to back" onClick={() => patchEl({ z: minZ - 1 })}>
                <SendToBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                className={ui.iconBtn}
                title="Duplicate"
                onClick={() => {
                  const copy = { ...element, id: `el${Date.now().toString(36)}`, x: Math.min(element.x + 3, 100 - element.w), y: element.y + 24, z: maxZ + 1 };
                  setElements([...elements, copy]);
                  actions.selectElement(copy.id);
                }}
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                className={`${ui.iconBtn} hover:!text-rose-300`}
                title="Delete element"
                onClick={() => {
                  setElements(elements.filter((e) => e.id !== element.id));
                  actions.selectElement(null);
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="p-3 space-y-3">
            {(element.kind === 'heading' || element.kind === 'text' || element.kind === 'button') && (
              <TextInput label="Text" multiline={element.kind !== 'button'} value={element.text} onChange={(v) => patchEl({ text: v }, 'text')} />
            )}
            {(element.kind === 'image' || element.kind === 'video') && (
              <>
                <MediaInput label={element.kind === 'image' ? 'Image' : 'Video'} accept={element.kind} value={element.src} onChange={(v) => patchEl({ src: v })} />
                <Segmented value={element.fit || 'cover'} onChange={(v) => patchEl({ fit: v })} options={[{ value: 'cover', label: 'Fill box' }, { value: 'contain', label: 'Fit inside' }]} />
              </>
            )}
            {element.kind !== 'heading' && element.kind !== 'text' && <LinkInput label="Link (optional)" value={element.link} onChange={(v) => patchEl({ link: v }, 'link')} />}
            {(element.kind === 'heading' || element.kind === 'text' || element.kind === 'button') && (
              <>
                <Slider label="Font size" value={element.fontSize} placeholder={element.kind === 'heading' ? 40 : 16} min={8} max={200} unit="px" onChange={(v) => patchEl({ fontSize: v }, 'fs')} />
                <Slider label="Weight" value={element.fontWeight} placeholder={400} min={100} max={900} step={100} onChange={(v) => patchEl({ fontWeight: v }, 'fw')} />
                <FontInput label="Font" value={element.fontFamily} onChange={(v) => patchEl({ fontFamily: v })} />
                <div>
                  <span className={ui.label}>Align</span>
                  <Segmented value={element.align || 'left'} onChange={(v) => patchEl({ align: v })} options={ALIGN_OPTS} />
                </div>
                <ColorInput label="Text color" value={element.color} onChange={(v) => patchEl({ color: v }, 'color')} />
              </>
            )}
            {(element.kind === 'box' || element.kind === 'button') && <ColorInput label="Fill color" value={element.bg} onChange={(v) => patchEl({ bg: v }, 'bg')} />}
            {element.kind !== 'heading' && element.kind !== 'text' && (
              <Slider label="Corner rounding" value={element.radius} placeholder={0} min={0} max={200} unit="px" onChange={(v) => patchEl({ radius: v }, 'rad')} />
            )}
            <Slider label="Rotate" value={element.rotate} placeholder={0} min={-180} max={180} unit="°" onChange={(v) => patchEl({ rotate: v }, 'rot')} />
            <Slider label="Opacity" value={element.opacity !== undefined ? Math.round(element.opacity * 100) : undefined} placeholder={100} min={0} max={100} unit="%" onChange={(v) => patchEl({ opacity: v === undefined ? undefined : v / 100 }, 'op')} />
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['x', 'X %'],
                  ['y', 'Y px'],
                  ['w', 'W %'],
                  ['h', 'H px'],
                ] as const
              ).map(([k, l]) => (
                <label key={k} className="block">
                  <span className="text-[10px] text-zinc-500">{l}</span>
                  <input type="number" className={`${ui.input} !px-1.5 !py-1 !text-[11px]`} value={Math.round(element[k] * 10) / 10} onChange={(e) => patchEl({ [k]: Number(e.target.value) }, k)} />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------------------- Page settings (nothing selected)

export function PageInspector({ page, isHome, pages, onChange }: { page: Page; isHome: boolean; pages: Page[]; onChange: (patch: Partial<Page>, key?: string) => void }) {
  const slugTaken = !isHome && pages.some((p) => p.id !== page.id && p.slug === page.slug);
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-zinc-800">
        <p className="text-[10px] uppercase tracking-wider text-zinc-500">Page</p>
        <h2 className="text-sm font-semibold text-zinc-100 truncate">{page.title}</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <TextInput label="Page name" value={page.title} onChange={(v) => onChange({ title: v }, `${page.id}:title`)} />
        {!isHome && (
          <div>
            <TextInput label="Web address" value={page.slug} onChange={(v) => onChange({ slug: slugify(v) }, `${page.id}:slug`)} />
            <p className={`text-[11px] mt-1 ${slugTaken ? 'text-rose-300' : 'text-zinc-500'}`}>
              {slugTaken ? 'Another page already uses this address.' : `yoursite.com/#/${page.slug || '…'}`}
            </p>
          </div>
        )}
        <Toggle label="Show in top menu" checked={page.showInNav} onChange={(v) => onChange({ showInNav: v })} />
        <Section title="Search engines & sharing" defaultOpen={false}>
          <TextInput label="Title in browser tab / Google" value={page.seoTitle} onChange={(v) => onChange({ seoTitle: v }, `${page.id}:seoT`)} />
          <TextInput label="Description" multiline value={page.seoDescription} onChange={(v) => onChange({ seoDescription: v }, `${page.id}:seoD`)} />
        </Section>
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3 text-[12px] text-zinc-400 leading-relaxed space-y-1.5">
          <p className="text-zinc-200 font-medium">How to edit</p>
          <p>• Click a section in the preview to change its content and design.</p>
          <p>• Drag sections by their ⠿ handle to reorder them.</p>
          <p>• Drag new sections from <b className="text-zinc-200">Add</b> on the left.</p>
          <p>• Click any text to type over it.</p>
          <p>• Nothing goes live until you press <b className="text-zinc-200">Publish</b>.</p>
        </div>
      </div>
    </div>
  );
}
