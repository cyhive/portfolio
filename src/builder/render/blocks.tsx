import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUpRight, CheckCircle2, Play, Send, Star } from 'lucide-react';
import { submitContactInquiry } from '../../lib/firebase';
import { emailInquiry } from '../notify';
import {
  BLUEPRINT_LIMITS,
  EMAIL_REGEX,
  INQUIRY_PROJECT_TYPES,
  VIDEO_CATEGORIES,
  type InquiryProjectType,
} from '../../types/portfolio';
import type { Block, CardItem, LinkButton, MediaItem, StatItem } from '../types';
import { isExternal, safeHref } from '../utils';
import { useSite, type BlockEd } from './context';
import { Freeform } from './Freeform';
import { aspectStyle, Buttons, Editable, MediaFill, parseVideo, RichEditable, useResolvedSrc } from './primitives';

export interface BlockViewProps {
  block: Block;
  ed: BlockEd | null;
}

const gridCols: Record<string, string> = {
  '1': 'grid-cols-1',
  '2': 'grid-cols-1 @xl:grid-cols-2',
  '3': 'grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3',
  '4': 'grid-cols-2 @4xl:grid-cols-4',
  '5': 'grid-cols-2 @xl:grid-cols-3 @4xl:grid-cols-5',
};

function Kicker({ value, ed, k = 'kicker' }: { value?: string; ed: BlockEd | null; k?: string }) {
  if (!value && !ed) return null;
  return <Editable as="p" className="kf-kicker" value={value} onChange={ed ? (v) => ed.set(k, v) : undefined} placeholder="Label" multiline={false} />;
}

function Heading({ value, ed, as = 'h2', k = 'heading', className = '' }: { value?: string; ed: BlockEd | null; as?: string; k?: string; className?: string }) {
  if (!value && !ed) return null;
  return <Editable as={as} className={`kf-h ${className}`} value={value} onChange={ed ? (v) => ed.set(k, v) : undefined} placeholder="Heading" />;
}

function SectionHead({ block, ed, right }: { block: Block; ed: BlockEd | null; right?: ReactNode }) {
  const p = block.props;
  if (!p.kicker && !p.heading && !ed && !right) return null;
  return (
    <div className="flex flex-col @3xl:flex-row @3xl:items-end justify-between gap-6 mb-10 @3xl:mb-12">
      <div className="space-y-3 kf-measure max-w-2xl">
        <Kicker value={p.kicker} ed={ed} />
        <Heading value={p.heading} ed={ed} />
      </div>
      {right}
    </div>
  );
}

// ------------------------------------------------------------------ Hero

function PlayableMedia({
  src,
  playUrl,
  caption,
  badge,
  aspect,
  className = '',
  ed,
}: {
  src: string;
  playUrl?: string;
  caption?: string;
  badge?: string;
  aspect?: string;
  className?: string;
  ed: BlockEd | null;
}) {
  const { openViewer } = useSite();
  const canPlay = !!playUrl;
  return (
    <div
      className={`group relative w-full overflow-hidden kf-media border kf-border kf-surface ${canPlay && !ed ? 'cursor-pointer' : ''} ${className}`}
      style={aspectStyle(aspect)}
      onClick={() => canPlay && !ed && openViewer({ type: 'video', src: playUrl!, title: caption, poster: src })}
    >
      <MediaFill src={src} alt={caption} className="absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-[1.03]" />
      {(canPlay || caption || badge) && <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent pointer-events-none" />}
      {canPlay && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="w-16 h-16 flex items-center justify-center transition-transform group-hover:scale-110" style={{ background: 'var(--kf-accent)', color: 'var(--kf-accent-text)', borderRadius: 'var(--kf-btn-radius)' }}>
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </span>
        </div>
      )}
      {(caption || badge) && (
        <div className="absolute bottom-0 inset-x-0 px-5 py-4 flex items-end justify-between gap-4 text-white text-left pointer-events-none">
          <span className="text-sm font-medium">{caption}</span>
          {badge && <span className="text-xs font-mono tabular-nums opacity-90">{badge}</span>}
        </div>
      )}
    </div>
  );
}

export function HeroBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const layout: string = p.layout || 'split';
  const setBtn = ed ? (i: number, v: string) => ed.set('buttons', (p.buttons as LinkButton[]).map((b, j) => (j === i ? { ...b, label: v } : b))) : undefined;

  const text = (
    <div className={`flex flex-col gap-8 ${layout === 'split' ? 'justify-between' : 'items-stretch'}`}>
      <div className="space-y-5">
        <Kicker value={p.kicker} ed={ed} />
        <Heading value={p.heading} ed={ed} as="h1" />
        {(p.text || ed) && (
          <Editable as="p" className="kf-muted kf-measure max-w-[48ch] text-[1.05em] leading-[1.65]" value={p.text} onChange={ed ? (v) => ed.set('text', v) : undefined} placeholder="Intro text" />
        )}
      </div>
      <div className="space-y-5">
        <Buttons buttons={p.buttons} onLabel={setBtn} />
        {(p.footnote || ed) && <Editable as="p" className="text-xs kf-muted" value={p.footnote} onChange={ed ? (v) => ed.set('footnote', v) : undefined} placeholder="Small note" multiline={false} />}
      </div>
    </div>
  );

  if (layout === 'background') {
    return (
      <div className="relative">
        <div className="max-w-3xl kf-measure py-10">{text}</div>
      </div>
    );
  }

  if (layout === 'centered') {
    return (
      <div className="space-y-12">
        <div className="max-w-3xl mx-auto">{text}</div>
        {p.media && <PlayableMedia src={p.media} playUrl={p.playUrl} caption={p.mediaCaption} badge={p.mediaBadge} aspect="16/9" ed={ed} />}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-10 @4xl:gap-12 items-stretch">
      <div className={`@4xl:col-span-5 flex ${p.mediaSide === 'left' ? '@4xl:order-2' : ''}`}>{text}</div>
      <div className="@4xl:col-span-7 flex">
        <PlayableMedia src={p.media} playUrl={p.playUrl} caption={p.mediaCaption} badge={p.mediaBadge} className="min-h-[280px] @xl:min-h-[380px]" ed={ed} />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Text blocks

export function HeadingBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  return (
    <div className="space-y-4">
      <Kicker value={p.kicker} ed={ed} />
      <Heading value={p.heading} ed={ed} as={p.level || 'h2'} />
      {(p.sub || ed) && <Editable as="p" className="kf-muted kf-measure max-w-[60ch] text-[1.1em]" value={p.sub} onChange={ed ? (v) => ed.set('sub', v) : undefined} placeholder="Subtitle (optional)" />}
    </div>
  );
}

export function TextBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  return (
    <RichEditable
      value={p.text || ''}
      onChange={ed ? (v) => ed.set('text', v) : undefined}
      className={`${p.lead ? 'text-[1.3em] leading-[1.55]' : 'leading-[1.75]'} ${p.columns === '2' ? '@3xl:columns-2 @3xl:gap-12' : ''}`}
    />
  );
}

export function QuoteBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const avatar = useResolvedSrc(p.avatar);
  return (
    <figure className="space-y-6">
      <Editable as="blockquote" className="kf-h italic !tracking-normal !leading-[1.35]" value={p.text} onChange={ed ? (v) => ed.set('text', v) : undefined} placeholder="Quote" />
      <figcaption className="kf-row flex items-center gap-3 text-sm">
        {avatar && <img src={avatar} alt="" className="w-11 h-11 rounded-full object-cover" />}
        <div>
          <Editable as="p" className="font-semibold" value={p.author} onChange={ed ? (v) => ed.set('author', v) : undefined} placeholder="Author" multiline={false} />
          <Editable as="p" className="kf-muted" value={p.role} onChange={ed ? (v) => ed.set('role', v) : undefined} placeholder="Role" multiline={false} />
        </div>
      </figcaption>
    </figure>
  );
}

export function ButtonsBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const setBtn = ed ? (i: number, v: string) => ed.set('buttons', (p.buttons as LinkButton[]).map((b, j) => (j === i ? { ...b, label: v } : b))) : undefined;
  if (!p.buttons?.length && ed) return <p className="text-sm kf-muted">Add buttons in the panel on the right →</p>;
  return <Buttons buttons={p.buttons} onLabel={setBtn} />;
}

export function StatsBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const items: StatItem[] = p.items || [];
  return (
    <div className={`grid ${gridCols[p.columns || '4']} gap-8 ${p.divider ? 'pt-8 border-t kf-border' : ''}`}>
      {items.map((s, i) => (
        <div key={s.id} className="space-y-1">
          <Editable as="p" className="kf-h tabular-nums" value={s.value} onChange={ed ? (v) => ed.setItem('items', i, 'value', v) : undefined} multiline={false} />
          <Editable as="p" className="text-sm font-medium" value={s.label} onChange={ed ? (v) => ed.setItem('items', i, 'label', v) : undefined} multiline={false} />
          {(s.context || ed) && <Editable as="p" className="text-xs kf-muted" value={s.context} onChange={ed ? (v) => ed.setItem('items', i, 'context', v) : undefined} placeholder="Small text" multiline={false} />}
        </div>
      ))}
    </div>
  );
}

export function MarqueeBlock({ block }: BlockViewProps) {
  const p = block.props;
  const words = String(p.items || '').split('\n').map((w) => w.trim()).filter(Boolean);
  return (
    <div className="overflow-hidden select-none -mx-6" aria-hidden="true">
      <div className="marquee-track items-center gap-10 kf-muted tracking-[0.06em]" style={{ animationDuration: `${p.speed || 38}s` }}>
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center gap-10 shrink-0 pr-10">
            {words.map((w, i) => (
              <span key={i} className="flex items-center gap-10 whitespace-nowrap">
                <span>{w}</span>
                <span className="kf-accent">{p.separator || '·'}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SpacerBlock({ block, ed }: BlockViewProps) {
  return (
    <div style={{ height: block.props.height ?? 64 }} className={ed ? 'flex items-center justify-center text-[11px] kf-muted opacity-60' : ''}>
      {ed && `Space · ${block.props.height ?? 64}px`}
    </div>
  );
}

export function DividerBlock({ block }: BlockViewProps) {
  const p = block.props;
  return <hr style={{ borderTop: `${p.thickness || 1}px ${p.lineStyle || 'solid'} ${p.color || 'var(--kf-border)'}`, borderBottom: 0 }} />;
}

// ------------------------------------------------------------------ Media blocks

export function ImageBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { navigate } = useSite();
  const href = safeHref(p.link);
  const img = (
    <div className="kf-media relative w-full" style={aspectStyle(p.aspect)}>
      <MediaFill src={p.src} alt={p.alt} className={p.aspect && p.aspect !== 'auto' ? 'absolute inset-0 w-full h-full' : 'w-full h-auto min-h-[120px]'} />
    </div>
  );
  return (
    <figure className="kf-measure" style={{ maxWidth: `${p.maxWidth ?? 100}%` }}>
      {href && !ed ? (
        <a href={href} {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} onClick={(e) => href.startsWith('#') && (e.preventDefault(), navigate(href))}>
          {img}
        </a>
      ) : (
        img
      )}
      {(p.caption || ed) && <Editable as="figcaption" className="mt-3 text-sm kf-muted" value={p.caption} onChange={ed ? (v) => ed.set('caption', v) : undefined} placeholder="Caption (optional)" />}
    </figure>
  );
}

export function VideoBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const info = parseVideo(p.url);
  const [playing, setPlaying] = useState(false);
  const embed = info.type === 'youtube' || info.type === 'vimeo';
  return (
    <figure className="kf-measure" style={{ maxWidth: `${p.maxWidth ?? 100}%` }}>
      <div className="kf-media relative w-full bg-black" style={aspectStyle(p.aspect || '16/9')}>
        {info.type === 'none' ? (
          <MediaFill src={p.poster} className="absolute inset-0 w-full h-full" />
        ) : embed && !playing ? (
          <button type="button" className="group absolute inset-0 w-full h-full cursor-pointer" onClick={() => !ed && setPlaying(true)} aria-label="Play video">
            {p.poster ? (
              <MediaFill src={p.poster} className="absolute inset-0 w-full h-full" />
            ) : info.type === 'youtube' ? (
              <img src={`https://i.ytimg.com/vi/${info.id}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
            ) : null}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="w-16 h-16 flex items-center justify-center transition-transform group-hover:scale-110" style={{ background: 'var(--kf-accent)', color: 'var(--kf-accent-text)', borderRadius: 'var(--kf-btn-radius)' }}>
                <Play className="w-6 h-6 fill-current ml-0.5" />
              </span>
            </span>
          </button>
        ) : embed ? (
          <MediaFill src={p.url} ambient={false} className="absolute inset-0 w-full h-full" />
        ) : (
          <MediaFill src={p.url} poster={p.poster} ambient={!!p.autoplay} controls={!p.autoplay} fit="contain" className="absolute inset-0 w-full h-full" />
        )}
        {info.type === 'none' && ed && (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-white/80 bg-black/40">Add a video link or upload in the panel →</span>
        )}
      </div>
      {(p.caption || ed) && <Editable as="figcaption" className="mt-3 text-sm kf-muted" value={p.caption} onChange={ed ? (v) => ed.set('caption', v) : undefined} placeholder="Caption (optional)" />}
    </figure>
  );
}

export function GalleryBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { openViewer, navigate } = useSite();
  const items: MediaItem[] = p.items || [];
  return (
    <div>
      <SectionHead block={block} ed={ed} />
      <div className={`grid ${gridCols[p.columns || '3']}`} style={{ gap: p.gap ?? 16 }}>
        {items.map((it, i) => (
          <figure key={it.id} className="group">
            <div
              className={`kf-media relative w-full overflow-hidden ${!ed && (p.lightbox || it.videoUrl || it.link) ? 'cursor-pointer' : ''}`}
              style={aspectStyle(p.aspect === 'auto' ? undefined : p.aspect || '4/3')}
              onClick={() => {
                if (ed) return;
                if (it.videoUrl) openViewer({ type: 'video', src: it.videoUrl, title: it.caption });
                else if (it.link) navigate(it.link);
                else if (p.lightbox) openViewer({ type: 'image', src: it.src, title: it.caption });
              }}
            >
              <MediaFill src={it.src} alt={it.caption} className={`${p.aspect === 'auto' ? 'w-full h-auto' : 'absolute inset-0 w-full h-full'} transition-transform duration-500 group-hover:scale-[1.04]`} />
              {it.videoUrl && (
                <span className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-black/60 text-white">
                  <Play className="w-4 h-4 fill-current" />
                </span>
              )}
            </div>
            {(it.caption || ed) && <Editable as="figcaption" className="mt-2 text-sm kf-muted" value={it.caption} onChange={ed ? (v) => ed.setItem('items', i, 'caption', v) : undefined} placeholder="Caption" multiline={false} />}
          </figure>
        ))}
      </div>
    </div>
  );
}

export function SplitBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const setBtn = ed ? (i: number, v: string) => ed.set('buttons', (p.buttons as LinkButton[]).map((b, j) => (j === i ? { ...b, label: v } : b))) : undefined;
  const ratio: Record<string, [string, string]> = {
    '1-1': ['@4xl:col-span-6', '@4xl:col-span-6'],
    '2-3': ['@4xl:col-span-5', '@4xl:col-span-7'],
    '3-2': ['@4xl:col-span-7', '@4xl:col-span-5'],
  };
  const [tc, mc] = ratio[p.ratio || '1-1'];
  const items = { start: 'items-start', center: 'items-center', end: 'items-end' }[(p.vAlign as 'start') || 'center'];
  return (
    <div className={`grid grid-cols-1 @4xl:grid-cols-12 gap-10 @4xl:gap-16 ${items}`}>
      <div className={`${tc} space-y-5 ${p.mediaSide === 'left' ? '@4xl:order-2' : ''}`}>
        <Kicker value={p.kicker} ed={ed} />
        <Heading value={p.heading} ed={ed} />
        <RichEditable value={p.text || ''} onChange={ed ? (v) => ed.set('text', v) : undefined} className="kf-muted leading-[1.75]" />
        <Buttons buttons={p.buttons} onLabel={setBtn} className="pt-2" />
      </div>
      <div className={mc}>
        <PlayableMedia src={p.media} playUrl={p.playUrl} aspect={p.aspect === 'auto' ? '4/3' : p.aspect} ed={ed} />
      </div>
    </div>
  );
}

export function CardsBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { navigate } = useSite();
  const items: CardItem[] = p.items || [];
  const variant = p.variant || 'bordered';
  const cardCls = variant === 'bordered' ? 'border kf-border p-6' : variant === 'filled' ? 'kf-surface p-6' : '';
  return (
    <div>
      <SectionHead block={block} ed={ed} />
      <div className={`grid ${gridCols[p.columns || '3']} gap-6`}>
        {items.map((c, i) => {
          const href = safeHref(c.link);
          return (
            <article key={c.id} className={`flex flex-col gap-4 ${cardCls}`} style={{ borderRadius: 'var(--kf-radius)' }}>
              {c.image && (
                <div className={`kf-media relative w-full ${variant !== 'plain' ? '-mt-1' : ''}`} style={aspectStyle(p.aspect || '16/9')}>
                  <MediaFill src={c.image} alt={c.title} className="absolute inset-0 w-full h-full" />
                </div>
              )}
              <Editable as="h3" className="kf-h-sm text-[1.3em]" value={c.title} onChange={ed ? (v) => ed.setItem('items', i, 'title', v) : undefined} multiline={false} />
              <Editable as="p" className="text-[0.92em] kf-muted leading-relaxed" value={c.text} onChange={ed ? (v) => ed.setItem('items', i, 'text', v) : undefined} />
              {href && (
                <a
                  href={ed ? undefined : href}
                  className="kf-accent text-sm font-medium inline-flex items-center gap-1 mt-auto"
                  {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  onClick={(e) => href.startsWith('#') && (e.preventDefault(), navigate(href))}
                >
                  {c.linkLabel || 'Learn more'} <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function EmbedBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const url = safeHref(p.url);
  if (!url.startsWith('https://')) {
    return ed ? (
      <div className="border border-dashed kf-border p-10 text-center text-sm kf-muted">Paste an https:// embed URL in the panel →</div>
    ) : null;
  }
  return (
    <iframe
      src={url}
      title={p.title || 'Embedded content'}
      className="w-full border-0 kf-media"
      style={{ height: p.height || 420, pointerEvents: ed ? 'none' : 'auto' }}
      loading="lazy"
      allow="autoplay; fullscreen; clipboard-write; encrypted-media; picture-in-picture"
      sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
    />
  );
}

// ------------------------------------------------------------------ Portfolio data blocks

export function WorkBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { data, openProject } = useSite();
  const [cat, setCat] = useState<string>('All');

  const base = useMemo(() => {
    let list = [...data.videos].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    if (p.featuredOnly) list = list.filter((v) => v.featured);
    if (p.limit > 0) list = list.slice(0, p.limit);
    return list;
  }, [data.videos, p.featuredOnly, p.limit]);

  const cats = useMemo(() => {
    const present = new Set(base.map((v) => v.category));
    return ['All', ...VIDEO_CATEGORIES.filter((c) => present.has(c))];
  }, [base]);

  const list = cat === 'All' ? base : base.filter((v) => v.category === cat);
  const three = p.columns !== '2';

  const filter = p.showFilter && cats.length > 2 && (
    <div className="flex flex-wrap items-center gap-1 p-1 kf-surface border kf-border" role="tablist" style={{ borderRadius: 'var(--kf-radius)' }}>
      {cats.map((c) => (
        <button
          key={c}
          type="button"
          role="tab"
          aria-selected={cat === c}
          onClick={() => setCat(c)}
          className="px-3.5 py-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
          style={cat === c ? { background: 'var(--kf-accent)', color: 'var(--kf-accent-text)', borderRadius: 'var(--kf-btn-radius)' } : { color: 'var(--kf-muted)' }}
        >
          {c}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      <SectionHead block={block} ed={ed} right={filter} />
      {list.length === 0 ? (
        <div className="border kf-border kf-surface p-12 text-center text-sm kf-muted">
          {ed ? 'No projects yet — add them in Content Library → Videos.' : 'No projects in this category yet.'}
        </div>
      ) : (
        <div className={`grid grid-cols-1 @xl:grid-cols-2 ${three ? '@4xl:grid-cols-3' : ''} gap-8`}>
          {list.map((v, idx) => {
            const lead = p.featureFirst && cat === 'All' && idx === 0 && list.length >= 3;
            return (
              <article key={v.id} className={`group flex flex-col ${lead ? (three ? '@xl:col-span-2' : '@xl:col-span-2') : ''}`}>
                <button
                  type="button"
                  onClick={() => !ed && openProject(v)}
                  className="relative w-full overflow-hidden border kf-border kf-surface text-left cursor-pointer kf-media"
                  style={{ aspectRatio: lead ? '16 / 9' : '16 / 10' }}
                >
                  <MediaFill src={v.thumbnailUrl} alt={v.title} className="absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-[1.03]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-black/65 border border-white/20 text-white transition-colors group-hover:border-transparent" style={{ borderRadius: 'var(--kf-btn-radius)' }}>
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-xs text-zinc-200">
                    <span>{v.client}</span>
                    <span className="font-mono tabular-nums">{v.duration}</span>
                  </div>
                </button>
                <div className="pt-4 space-y-1.5 text-left">
                  <div className="flex items-center gap-2 text-xs kf-muted">
                    <span>{v.category}</span>
                    <span aria-hidden>·</span>
                    <span className="font-mono tabular-nums">{v.year}</span>
                  </div>
                  <h3 className="kf-h-sm text-xl transition-colors group-hover:text-[var(--kf-accent)]">{v.title}</h3>
                  <p className="text-sm kf-muted leading-relaxed line-clamp-2 max-w-[60ch]">{v.summary}</p>
                  {v.outcome && <p className="text-xs pt-1 opacity-80">{v.outcome}</p>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ServicesBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { data } = useSite();
  const services = [...data.services].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return (
    <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-14 text-left">
      <div className="@4xl:col-span-5 space-y-6">
        <Kicker value={p.kicker} ed={ed} />
        <Heading value={p.heading} ed={ed} />
        {(p.text || ed) && <Editable as="p" className="kf-muted leading-[1.7] max-w-[55ch]" value={p.text} onChange={ed ? (v) => ed.set('text', v) : undefined} placeholder="Intro text" />}
        {(p.details || ed) && (
          <Editable as="div" className="pt-4 border-t kf-border text-sm leading-7 whitespace-pre-line" value={p.details} onChange={ed ? (v) => ed.set('details', v) : undefined} placeholder="Name, location, availability…" />
        )}
      </div>
      <div className="@4xl:col-span-7 divide-y border-y kf-border [&>*]:border-[var(--kf-border)]">
        {services.length === 0 && <p className="py-8 text-sm kf-muted">{ed ? 'No services yet — add them in Content Library → Services.' : ''}</p>}
        {services.map((s) => (
          <div key={s.id} className="py-7 grid grid-cols-1 @xl:grid-cols-12 gap-4">
            <div className="@xl:col-span-2 text-sm font-mono tabular-nums kf-accent">{s.number}</div>
            <div className="@xl:col-span-10 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="kf-h-sm text-xl">{s.title}</h3>
                <span className="text-xs font-mono tabular-nums kf-muted">{s.turnaround}</span>
              </div>
              <p className="text-sm leading-relaxed kf-muted max-w-[60ch]">{s.description}</p>
              <p className="text-xs pt-1 opacity-80">{s.deliverables}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TestimonialsBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { data } = useSite();
  let list = [...data.testimonials].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (p.featuredOnly) list = list.filter((t) => t.featured);
  return (
    <div>
      <SectionHead block={block} ed={ed} />
      {list.length === 0 && ed && <p className="text-sm kf-muted">No testimonials yet — add them in Content Library → Testimonials.</p>}
      <div className={`grid ${gridCols[p.columns || '2']} gap-x-12 gap-y-12 text-left`}>
        {list.map((t) => (
          <figure key={t.id} className="flex flex-col justify-between gap-6 border-t kf-border pt-7">
            <div className="space-y-4">
              {p.showRating !== false && (
                <div className="flex items-center gap-1 kf-accent" aria-label={`Rated ${t.rating} out of 5`}>
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" aria-hidden />
                  ))}
                </div>
              )}
              <blockquote className="text-xl leading-[1.45] italic" style={{ fontFamily: 'var(--kf-qfont, var(--font-serif))' }}>
                “{t.quote}”
              </blockquote>
            </div>
            <figcaption className="text-sm space-y-0.5">
              <p className="font-semibold">{t.authorName}</p>
              <p className="kf-muted">
                {t.authorRole} · {t.company}
              </p>
              {t.projectTitle && <p className="text-xs kf-muted opacity-75">Project: {t.projectTitle}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function ContactBlock({ block, ed }: BlockViewProps) {
  const p = block.props;
  const { settings } = useSite();
  const [form, setForm] = useState({ name: '', email: '', company: '', projectType: 'Commercial' as InquiryProjectType, budgetRange: '$3k – $7k', timeline: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (ed) return;
    setError('');
    if (!form.name.trim()) return setError('Please enter your name.');
    if (!EMAIL_REGEX.test(form.email.trim())) return setError('Please enter a valid email address.');
    if (form.message.trim().length < BLUEPRINT_LIMITS.messageMin) return setError('Please share a brief note about your project.');
    setBusy(true);
    const clean = { ...form, name: form.name.trim(), email: form.email.trim(), company: form.company.trim(), timeline: form.timeline.trim(), message: form.message.trim() };
    const notifyTo = settings.contact?.notifyEmail?.trim();
    try {
      // Save to the admin Inbox and email the admin in parallel; succeed if either works.
      const results = await Promise.allSettled([
        submitContactInquiry(clean),
        notifyTo ? emailInquiry(notifyTo, settings.brandName, clean) : Promise.reject(new Error('no email')),
      ]);
      if (results.every((r) => r.status === 'rejected')) {
        const first = results[0] as PromiseRejectedResult;
        throw first.reason;
      }
      results.forEach((r) => r.status === 'rejected' && (r.reason as Error)?.message !== 'no email' && console.warn('Contact delivery issue:', r.reason));
      setSentTo(clean.name);
      setForm((f) => ({ ...f, name: '', email: '', company: '', message: '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send right now. Please email directly.');
    } finally {
      setBusy(false);
    }
  };

  const socials = settings.footer.socials.filter((s) => /^https?:\/\//.test(s.url));

  return (
    <div className="grid grid-cols-1 @4xl:grid-cols-12 gap-14 text-left">
      <div className="@4xl:col-span-5 space-y-8">
        <div className="space-y-3">
          <Kicker value={p.kicker} ed={ed} />
          <Heading value={p.heading} ed={ed} />
          {(p.text || ed) && <Editable as="p" className="kf-muted leading-relaxed max-w-[44ch]" value={p.text} onChange={ed ? (v) => ed.set('text', v) : undefined} placeholder="Text" />}
        </div>
        <div className="space-y-4 pt-4 border-t kf-border text-sm">
          {(p.email || ed) && (
            <div>
              <p className="text-xs kf-muted">Direct email</p>
              {ed ? (
                <Editable as="p" className="mt-1 font-medium" value={p.email} onChange={(v) => ed.set('email', v)} placeholder="you@example.com" multiline={false} />
              ) : (
                <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1.5 mt-1 font-medium hover:text-[var(--kf-accent)] transition-colors">
                  {p.email}
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
          {(p.availability || ed) && (
            <div>
              <p className="text-xs kf-muted">Current schedule</p>
              <Editable as="p" className="mt-1" value={p.availability} onChange={ed ? (v) => ed.set('availability', v) : undefined} placeholder="Availability" multiline={false} />
            </div>
          )}
          {p.showSocials && socials.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-5">
              {socials.map((s) => (
                <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" className="text-xs kf-muted hover:text-[var(--kf-text)] underline underline-offset-4">
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="@4xl:col-span-7">
        {sentTo ? (
          <div className="border kf-border kf-surface p-8 space-y-5" style={{ borderRadius: 'var(--kf-radius)' }}>
            <div className="inline-flex items-center gap-2.5 kf-accent">
              <CheckCircle2 className="w-6 h-6" />
              <span className="text-sm font-semibold">Message received</span>
            </div>
            <h3 className="kf-h-sm text-2xl">Thank you, {sentTo}.</h3>
            <p className="text-sm kf-muted leading-relaxed max-w-md">{p.successText}</p>
            <button type="button" onClick={() => setSentTo('')} className="kf-btn kf-btn-outline !text-xs">
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="border kf-border kf-surface p-6 @xl:p-8 space-y-5" style={{ borderRadius: 'var(--kf-radius)' }}>
            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-5">
              <label className="space-y-1.5 text-xs font-medium">
                <span>Your name *</span>
                <input className="kf-input" value={form.name} onChange={set('name')} maxLength={BLUEPRINT_LIMITS.inquiryName} placeholder="Alex Rivera" />
              </label>
              <label className="space-y-1.5 text-xs font-medium">
                <span>Email address *</span>
                <input className="kf-input" type="email" value={form.email} onChange={set('email')} maxLength={BLUEPRINT_LIMITS.email} placeholder="alex@studio.com" />
              </label>
              <label className="space-y-1.5 text-xs font-medium">
                <span>Brand or company</span>
                <input className="kf-input" value={form.company} onChange={set('company')} maxLength={BLUEPRINT_LIMITS.inquiryCompany} />
              </label>
              <label className="space-y-1.5 text-xs font-medium">
                <span>Project type</span>
                <select className="kf-input" value={form.projectType} onChange={set('projectType')}>
                  {INQUIRY_PROJECT_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              {p.showBudget && (
                <>
                  <label className="space-y-1.5 text-xs font-medium">
                    <span>Estimated budget</span>
                    <select className="kf-input" value={form.budgetRange} onChange={set('budgetRange')}>
                      {['Under $3k', '$3k – $7k', '$7k – $15k', '$15k+', 'Monthly retainer'].map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1.5 text-xs font-medium">
                    <span>Timeline</span>
                    <input className="kf-input" value={form.timeline} onChange={set('timeline')} maxLength={BLUEPRINT_LIMITS.timeline} placeholder="Next 2–4 weeks" />
                  </label>
                </>
              )}
            </div>
            <label className="block space-y-1.5 text-xs font-medium">
              <span>Project details *</span>
              <textarea className="kf-input min-h-[140px]" value={form.message} onChange={set('message')} maxLength={BLUEPRINT_LIMITS.messageMax} placeholder="Footage, deliverables, references…" />
            </label>
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button type="submit" disabled={busy} className="kf-btn kf-btn-primary w-full justify-center disabled:opacity-60">
              <Send className="w-4 h-4" />
              {busy ? 'Sending…' : p.submitLabel || 'Send'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export const BLOCK_VIEWS: Record<Block['type'], (p: BlockViewProps) => ReactNode> = {
  hero: HeroBlock,
  heading: HeadingBlock,
  text: TextBlock,
  image: ImageBlock,
  video: VideoBlock,
  gallery: GalleryBlock,
  split: SplitBlock,
  cards: CardsBlock,
  stats: StatsBlock,
  quote: QuoteBlock,
  buttons: ButtonsBlock,
  marquee: MarqueeBlock,
  spacer: SpacerBlock,
  divider: DividerBlock,
  embed: EmbedBlock,
  freeform: Freeform,
  work: WorkBlock,
  services: ServicesBlock,
  testimonials: TestimonialsBlock,
  contact: ContactBlock,
};
