import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { ArrowDown, ArrowUp, Copy, EyeOff, GripVertical, Plus, Trash2 } from 'lucide-react';
import { VideoLightbox } from '../../components/VideoLightbox';
import type { ServiceItem, Testimonial, VideoProject } from '../../types/portfolio';
import { BLOCK_MAP } from '../registry';
import { SiteContext, type BlockEd, type SiteRuntime, type ViewerMedia } from '../render/context';
import { MediaViewer } from '../render/primitives';
import { BlockSection, PageBlocks, SiteFooter, SiteFrame, SiteNav } from '../render/SiteView';
import type { Block, BlockType, FreeElement, Page, SiteState } from '../types';
import { BlockIcon } from './Sidebar';

export type Device = 'desktop' | 'tablet' | 'mobile';
export const DEVICE_WIDTH: Record<Device, number | null> = { desktop: null, tablet: 820, mobile: 390 };

interface CanvasProps {
  state: SiteState;
  page: Page;
  device: Device;
  preview: boolean;
  data: { videos: VideoProject[]; services: ServiceItem[]; testimonials: Testimonial[] };
  selectedId: string | null;
  selectedElementId: string | null;
  onSelect: (blockId: string | null, elementId?: string | null) => void;
  onPatchProps: (blockId: string, patch: Record<string, unknown>, key?: string) => void;
  onMoveBlock: (from: number, to: number) => void;
  onInsertNew: (type: BlockType, index: number) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onRequestInsert: (index: number) => void;
  onOpenDesign: () => void;
  onGoToPage: (pageId: string) => void;
}

const UI_ZOOM = { zoom: 'var(--ui-zoom, 1)' } as React.CSSProperties;

const isKfDrag = (e: DragEvent) => e.dataTransfer.types.includes('application/x-kf-block') || e.dataTransfer.types.includes('application/x-kf-new');

export function Canvas(props: CanvasProps) {
  const { state, page, device, preview, data, selectedId, selectedElementId, onSelect } = props;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [viewer, setViewer] = useState<ViewerMedia | null>(null);
  const [project, setProject] = useState<VideoProject | null>(null);

  const runtime: SiteRuntime = useMemo(
    () => ({
      settings: state.settings,
      pages: state.pages,
      currentPageId: page.id,
      data,
      editing: !preview,
      openViewer: (m) => preview && setViewer(m),
      openProject: (v) => preview && setProject(v),
      navigate: (href: string) => {
        if (!preview) return;
        if (href.startsWith('#/') || href === '#') {
          const slug = href.slice(2).split(/[?#]/)[0];
          const target = state.pages.find((p, i) => (slug ? p.slug === slug : i === 0));
          if (target) {
            props.onGoToPage(target.id);
            scrollRef.current?.scrollTo({ top: 0 });
          }
        } else if (href.startsWith('#')) {
          const el = scrollRef.current?.querySelector(`[id="${CSS.escape(href.slice(1))}"]`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else if (state.pages[0].id !== page.id) props.onGoToPage(state.pages[0].id);
        } else if (/^https?:/.test(href)) {
          window.open(href, '_blank', 'noopener');
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.settings, state.pages, page.id, data, preview]
  );

  const makeEd = (b: Block): BlockEd => ({
    selected: b.id === selectedId,
    set: (key, value) => props.onPatchProps(b.id, { [key]: value }),
    setItem: (listKey, index, field, value) => {
      const list = (b.props[listKey] as Record<string, unknown>[]).map((it, i) => (i === index ? { ...it, [field]: value } : it));
      props.onPatchProps(b.id, { [listKey]: list });
    },
    selectedElementId: b.id === selectedId ? selectedElementId : null,
    selectElement: (id) => onSelect(b.id, id),
    patchElement: (id, patch) => {
      const els = (b.props.elements as FreeElement[]).map((el) => (el.id === id ? { ...el, ...patch } : el));
      props.onPatchProps(b.id, { elements: els });
    },
  });

  const handleDrop = (e: DragEvent, index: number) => {
    e.preventDefault();
    const newType = e.dataTransfer.getData('application/x-kf-new') as BlockType;
    const moveId = e.dataTransfer.getData('application/x-kf-block');
    setDropIndex(null);
    setDraggingId(null);
    if (newType) props.onInsertNew(newType, index);
    else if (moveId) {
      const from = page.blocks.findIndex((b) => b.id === moveId);
      if (from >= 0 && from !== index && from + 1 !== index) props.onMoveBlock(from, index);
    }
  };

  // Desktop preview renders at a real desktop width and is scaled down to fit,
  // so container-query layouts match what visitors on a laptop will see.
  const [avail, setAvail] = useState(1280);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [page.id]);
  const DESKTOP = 1280;
  const width = DEVICE_WIDTH[device];
  const zoom = !width && avail < DESKTOP ? avail / DESKTOP : 1;

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-auto bg-[#1a1a1e] relative"
      style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '18px 18px' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onSelect(null);
      }}
    >
      <div
        className={`mx-auto flex flex-col transition-[width] duration-300 ${width ? 'my-6 rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10' : ''}`}
        style={{ width: width ?? (zoom < 1 ? DESKTOP : '100%'), minHeight: width ? 'calc(100% - 48px)' : `${100 / zoom}%`, zoom: zoom < 1 ? zoom : undefined, ['--ui-zoom' as string]: String(1 / zoom) }}
        onClickCapture={(e) => {
          if (preview) return;
          const a = (e.target as HTMLElement).closest('a');
          if (a) e.preventDefault();
        }}
      >
        <SiteContext.Provider value={runtime}>
          <SiteFrame settings={state.settings} className="flex-1 flex flex-col">
            <div
              className={preview ? '' : 'relative cursor-pointer hover:outline hover:outline-1 hover:outline-blue-400/60 -outline-offset-1'}
              onClick={() => !preview && props.onOpenDesign()}
              title={preview ? undefined : 'Edit menu & brand in Design'}
            >
              <SiteNav />
            </div>

            {preview ? (
              <div className="flex-1">
                <PageBlocks page={page} />
              </div>
            ) : (
              <div
                className="flex-1"
                onDragOver={(e) => {
                  if (isKfDrag(e) && page.blocks.length === 0) {
                    e.preventDefault();
                    setDropIndex(0);
                  }
                }}
                onDrop={(e) => page.blocks.length === 0 && handleDrop(e, 0)}
              >
                {page.blocks.map((b, i) => (
                  <BlockFrame
                    key={b.id}
                    block={b}
                    index={i}
                    count={page.blocks.length}
                    device={device}
                    selected={b.id === selectedId}
                    dragging={draggingId === b.id}
                    dropBefore={dropIndex === i}
                    dropAfter={dropIndex === i + 1 && i === page.blocks.length - 1}
                    ed={makeEd(b)}
                    onSelect={() => onSelect(b.id)}
                    onDragStartBlock={() => setDraggingId(b.id)}
                    onDragEndBlock={() => {
                      setDraggingId(null);
                      setDropIndex(null);
                    }}
                    onDragOverBlock={(e) => {
                      if (!isKfDrag(e)) return;
                      e.preventDefault();
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      setDropIndex(e.clientY < r.top + r.height / 2 ? i : i + 1);
                    }}
                    onDropBlock={(e) => dropIndex !== null && handleDrop(e, dropIndex)}
                    onMove={(dir) => props.onMoveBlock(i, dir < 0 ? i - 1 : i + 2)}
                    onDuplicate={() => props.onDuplicate(b.id)}
                    onDelete={() => props.onDelete(b.id)}
                    onToggleHidden={() => props.onToggleHidden(b.id)}
                    onInsertAfter={() => props.onRequestInsert(i + 1)}
                  />
                ))}
                {page.blocks.length === 0 && (
                  <div className={`m-8 rounded-xl border-2 border-dashed p-16 text-center transition-colors ${dropIndex === 0 ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-600/60'}`}>
                    <p className="text-base font-medium" style={{ color: 'var(--kf-text)' }}>
                      This page is empty
                    </p>
                    <p className="text-sm mt-1" style={{ color: 'var(--kf-muted)' }}>
                      Drag a section here from the <b>Add</b> panel, or
                    </p>
                    <button
                      type="button"
                      onClick={() => props.onRequestInsert(0)}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add a section
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className={preview ? '' : 'cursor-pointer hover:outline hover:outline-1 hover:outline-blue-400/60 -outline-offset-1'} onClick={() => !preview && props.onOpenDesign()}>
              <SiteFooter />
            </div>
          </SiteFrame>
        </SiteContext.Provider>
      </div>
      <SiteContext.Provider value={runtime}>
        <MediaViewer media={viewer} onClose={() => setViewer(null)} />
      </SiteContext.Provider>
      <VideoLightbox media={project} onClose={() => setProject(null)} />
    </div>
  );
}

function BlockFrame({
  block,
  index,
  count,
  device,
  selected,
  dragging,
  dropBefore,
  dropAfter,
  ed,
  onSelect,
  onDragStartBlock,
  onDragEndBlock,
  onDragOverBlock,
  onDropBlock,
  onMove,
  onDuplicate,
  onDelete,
  onToggleHidden,
  onInsertAfter,
}: {
  block: Block;
  index: number;
  count: number;
  device: Device;
  selected: boolean;
  dragging: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
  ed: BlockEd;
  onSelect: () => void;
  onDragStartBlock: () => void;
  onDragEndBlock: () => void;
  onDragOverBlock: (e: DragEvent) => void;
  onDropBlock: (e: DragEvent) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleHidden: () => void;
  onInsertAfter: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const label = BLOCK_MAP[block.type].label;
  const deviceHidden = (device === 'mobile' && block.style.hideOnMobile) || (device !== 'mobile' && block.style.hideOnDesktop);
  const collapsed = block.hidden || deviceHidden;

  return (
    <div
      ref={frameRef}
      data-block-id={block.id}
      className={`group/frame relative ${dragging ? 'opacity-40' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDragOver={onDragOverBlock}
      onDrop={onDropBlock}
    >
      {dropBefore && <DropLine position="top" />}
      {dropAfter && <DropLine position="bottom" />}

      {collapsed ? (
        <div className="flex items-center gap-2 px-6 py-3 text-xs border-y border-dashed border-zinc-500/40 bg-zinc-500/10" style={{ color: 'var(--kf-muted)' }}>
          <EyeOff className="w-3.5 h-3.5" />
          {label} — {block.hidden ? 'hidden on all devices' : device === 'mobile' ? 'hidden on phones' : 'hidden on computers'}
          {block.hidden && (
            <button
              type="button"
              className="ml-auto underline cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onToggleHidden();
              }}
            >
              Show
            </button>
          )}
        </div>
      ) : (
        <BlockSection block={block} ed={ed} />
      )}

      {/* Selection / hover outline */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 transition-colors ${
          selected ? 'ring-2 ring-inset ring-blue-500' : 'ring-0 group-hover/frame:ring-1 group-hover/frame:ring-inset group-hover/frame:ring-blue-400/70'
        }`}
      />

      {/* Label + drag handle */}
      <div className={`absolute top-0 left-0 z-30 ${selected ? 'flex' : 'hidden group-hover/frame:flex'}`} style={UI_ZOOM}>
        <span
          draggable
          onDragStart={(e) => {
            e.stopPropagation();
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('application/x-kf-block', block.id);
            if (frameRef.current) e.dataTransfer.setDragImage(frameRef.current, 40, 20);
            onDragStartBlock();
          }}
          onDragEnd={onDragEndBlock}
          className="flex items-center gap-1 bg-blue-600 text-white text-[11px] font-medium pl-1 pr-2 py-1 cursor-grab active:cursor-grabbing select-none"
          title="Drag to move this section"
          style={{ fontFamily: 'Manrope, sans-serif' }}
        >
          <GripVertical className="w-3.5 h-3.5" />
          <BlockIcon type={block.type} className="w-3 h-3" />
          {label}
        </span>
      </div>

      {/* Toolbar */}
      <div className={`absolute top-1.5 right-1.5 z-30 items-center gap-0.5 rounded-md bg-zinc-900/95 p-0.5 shadow-lg ring-1 ring-white/10 ${selected ? 'flex' : 'hidden group-hover/frame:flex'}`} style={UI_ZOOM}>
        <ToolBtn title="Move up" disabled={index === 0} onClick={() => onMove(-1)}>
          <ArrowUp className="w-3.5 h-3.5" />
        </ToolBtn>
        <ToolBtn title="Move down" disabled={index === count - 1} onClick={() => onMove(1)}>
          <ArrowDown className="w-3.5 h-3.5" />
        </ToolBtn>
        <ToolBtn title="Duplicate" onClick={onDuplicate}>
          <Copy className="w-3.5 h-3.5" />
        </ToolBtn>
        <ToolBtn title={block.hidden ? 'Show' : 'Hide'} onClick={onToggleHidden}>
          <EyeOff className="w-3.5 h-3.5" />
        </ToolBtn>
        <ToolBtn title="Delete" onClick={onDelete} danger>
          <Trash2 className="w-3.5 h-3.5" />
        </ToolBtn>
      </div>

      {/* Insert below */}
      <button
        type="button"
        title="Add a section here"
        onClick={(e) => {
          e.stopPropagation();
          onInsertAfter();
        }}
        className="absolute left-1/2 -bottom-3 -translate-x-1/2 z-40 hidden group-hover/frame:flex items-center gap-1 rounded-full bg-blue-600 text-white text-[11px] font-medium px-2.5 py-1 shadow-lg hover:bg-blue-500 cursor-pointer"
        style={{ fontFamily: 'Manrope, sans-serif', ...UI_ZOOM }}
      >
        <Plus className="w-3 h-3" /> Add
      </button>
    </div>
  );
}

function ToolBtn({ children, title, onClick, disabled, danger }: { children: React.ReactNode; title: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`w-7 h-7 inline-flex items-center justify-center rounded text-zinc-300 hover:text-white cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${danger ? 'hover:bg-rose-600' : 'hover:bg-zinc-700'}`}
    >
      {children}
    </button>
  );
}

function DropLine({ position }: { position: 'top' | 'bottom' }) {
  return (
    <div className={`absolute inset-x-0 z-50 h-1 bg-blue-500 shadow-[0_0_0_3px_rgba(59,130,246,0.3)] pointer-events-none ${position === 'top' ? '-top-0.5' : '-bottom-0.5'}`}>
      <span className="absolute left-1/2 -translate-x-1/2 -top-2.5 rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-medium text-white whitespace-nowrap" style={{ fontFamily: 'Manrope, sans-serif' }}>
        Drop here
      </span>
    </div>
  );
}
