import {
  createElement,
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ImageOff, Play, X } from 'lucide-react';
import { resolveMedia } from '../store';
import type { LinkButton } from '../types';
import { isExternal, safeHref, safeSrc } from '../utils';
import { useSite, type ViewerMedia } from './context';

// ---------------------------------------------------------------- Editable text

interface EditableProps {
  value: string | undefined;
  onChange?: (v: string) => void;
  as?: string;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
  multiline?: boolean;
}

/**
 * Plain-text inline editor. When `onChange` is absent it renders static text,
 * so the same component serves the public site and the builder canvas.
 */
export function Editable({ value, onChange, as = 'div', className, style, placeholder = 'Type here…', multiline = true }: EditableProps) {
  const ref = useRef<HTMLElement>(null);
  const editing = !!onChange;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!editing || !el) return;
    if (document.activeElement !== el && el.innerText !== (value ?? '')) {
      el.innerText = value ?? '';
    }
  }, [value, editing]);

  if (!editing) {
    if (!value) return null;
    return createElement(as, { className, style }, value);
  }

  return createElement(as, {
    ref,
    className,
    style: { ...style, whiteSpace: 'pre-wrap' },
    contentEditable: 'plaintext-only',
    suppressContentEditableWarning: true,
    spellCheck: true,
    'data-kf-edit': '',
    'data-placeholder': placeholder,
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      const text = e.currentTarget.innerText.replace(/\n$/, '');
      if (text !== (value ?? '')) onChange!(text);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      e.stopPropagation(); // keep editor shortcuts (Delete, Ctrl+Z…) out of text editing
      if ((!multiline && e.key === 'Enter') || e.key === 'Escape') {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
    onPaste: (e: React.ClipboardEvent<HTMLElement>) => {
      e.preventDefault();
      document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    },
  });
}

// ---------------------------------------------------------------- Mini markdown

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${keyBase}-${i++}`;
    if (m[2]) out.push(<strong key={k}>{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k}>{m[3]}</em>);
    else if (m[4]) {
      const href = safeHref(m[5]);
      out.push(
        <a key={k} href={href || undefined} {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {m[4]}
        </a>
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, className, style }: { text: string; className?: string; style?: CSSProperties }) {
  const { navigate } = useSite();
  const paragraphs = (text || '').split(/\n\s*\n/);
  return (
    <div
      className={`kf-prose ${className || ''}`}
      style={style}
      onClick={(e) => {
        const a = (e.target as HTMLElement).closest('a');
        const href = a?.getAttribute('href') || '';
        if (a && href.startsWith('#')) {
          e.preventDefault();
          navigate(href);
        }
      }}
    >
      {paragraphs.map((para, pi) => {
        const lines = para.split('\n');
        if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
          return (
            <ul key={pi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*[-•]\s+/, ''), `${pi}-${li}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={pi}>
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, `${pi}-${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** Shows formatted text, switching to raw inline editing when clicked in the builder. */
export function RichEditable({
  value,
  onChange,
  className,
  style,
}: {
  value: string;
  onChange?: (v: string) => void;
  className?: string;
  style?: CSSProperties;
}) {
  const [active, setActive] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (active) {
      const el = wrapRef.current?.querySelector<HTMLElement>('[data-kf-edit]');
      if (el) {
        el.focus();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }
  }, [active]);

  if (!onChange) return <RichText text={value} className={className} style={style} />;
  if (!active) {
    return (
      <div data-kf-edit="" onClick={() => setActive(true)} style={{ cursor: 'text' }}>
        {value ? <RichText text={value} className={className} style={style} /> : <p className="opacity-40">Click to write…</p>}
      </div>
    );
  }
  return (
    <div ref={wrapRef} onBlur={() => setActive(false)}>
      <Editable value={value} onChange={onChange} className={className} style={style} />
    </div>
  );
}

// ---------------------------------------------------------------- Media

export function useResolvedSrc(src: string | undefined): string {
  const clean = safeSrc(src);
  const [resolved, setResolved] = useState(clean.startsWith('fsmedia://') ? '' : clean);
  useEffect(() => {
    let alive = true;
    if (clean.startsWith('fsmedia://')) {
      resolveMedia(clean).then((v) => alive && setResolved(v));
    } else {
      setResolved(clean);
    }
    return () => {
      alive = false;
    };
  }, [clean]);
  return resolved;
}

export interface EmbedInfo {
  type: 'youtube' | 'vimeo' | 'file' | 'none';
  id?: string;
  url: string;
}

export function parseVideo(raw: string | undefined): EmbedInfo {
  const url = (raw || '').trim();
  if (!url) return { type: 'none', url };
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/);
  if (yt) return { type: 'youtube', id: yt[1], url };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d{5,15})/);
  if (vm) return { type: 'vimeo', id: vm[1], url };
  return { type: 'file', url };
}

export function isVideoSrc(src: string | undefined): boolean {
  const s = (src || '').trim();
  if (!s) return false;
  if (/^data:video\//.test(s)) return true;
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(s)) return true;
  return /\.(mp4|webm|mov|m4v|ogv)(\?|$|%3F)/i.test(s) || /%2F[^?]*\.(mp4|webm|mov|m4v)/i.test(s);
}

function embedUrl(info: EmbedInfo, opts: { autoplay?: boolean; ambient?: boolean }): string {
  if (info.type === 'youtube') {
    const p = new URLSearchParams({ rel: '0', modestbranding: '1', playsinline: '1' });
    if (opts.autoplay || opts.ambient) p.set('autoplay', '1');
    if (opts.ambient) {
      p.set('mute', '1');
      p.set('loop', '1');
      p.set('controls', '0');
      p.set('playlist', info.id!);
    }
    return `https://www.youtube.com/embed/${info.id}?${p}`;
  }
  if (info.type === 'vimeo') {
    const p = new URLSearchParams({ title: '0', byline: '0', portrait: '0' });
    if (opts.autoplay || opts.ambient) p.set('autoplay', '1');
    if (opts.ambient) {
      p.set('muted', '1');
      p.set('loop', '1');
      p.set('background', '1');
    }
    return `https://player.vimeo.com/video/${info.id}?${p}`;
  }
  return info.url;
}

/** Renders an image or video source filling its box. */
export function MediaFill({
  src,
  alt = '',
  className = '',
  style,
  fit = 'cover',
  ambient = true,
  poster,
  controls = false,
}: {
  src: string | undefined;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  fit?: 'cover' | 'contain';
  ambient?: boolean;
  poster?: string;
  controls?: boolean;
}) {
  const resolved = useResolvedSrc(src);
  const posterSrc = useResolvedSrc(poster);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [resolved]);
  const { editing } = useSite();

  if (!src || failed) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 kf-surface kf-muted ${className}`} style={style}>
        <ImageOff className="w-7 h-7 opacity-50" />
        {editing && <span className="text-xs opacity-70">{failed ? 'Could not load media' : 'Add a photo or video'}</span>}
      </div>
    );
  }
  if (!resolved) return <div className={`kf-surface animate-pulse ${className}`} style={style} />;

  if (isVideoSrc(src)) {
    const info = parseVideo(resolved);
    if (info.type === 'youtube' || info.type === 'vimeo') {
      return (
        <div className={`relative overflow-hidden ${className}`} style={style}>
          <iframe
            src={embedUrl(info, { ambient })}
            title={alt || 'Video'}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
            style={{ pointerEvents: editing || ambient ? 'none' : 'auto' }}
          />
        </div>
      );
    }
    return (
      <video
        src={resolved}
        poster={posterSrc || undefined}
        className={className}
        style={{ objectFit: fit, ...style }}
        muted={ambient}
        autoPlay={ambient}
        loop={ambient}
        playsInline
        controls={controls}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={className}
      style={{ objectFit: fit, ...style }}
      onError={() => setFailed(true)}
      draggable={false}
    />
  );
}

export function aspectStyle(aspect: string | undefined): CSSProperties {
  if (!aspect || aspect === 'auto') return {};
  return { aspectRatio: aspect.replace('/', ' / ') };
}

// ---------------------------------------------------------------- Buttons

export function Buttons({
  buttons,
  onLabel,
  className = '',
  size = 'md',
}: {
  buttons: LinkButton[] | undefined;
  onLabel?: (index: number, label: string) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const { navigate, openViewer, editing } = useSite();
  if (!buttons || buttons.length === 0) return null;
  return (
    <div className={`kf-row flex flex-wrap items-center gap-3 ${className}`}>
      {buttons.map((btn, i) => {
        const href = safeHref(btn.link);
        const cls = `kf-btn kf-btn-${btn.variant || 'primary'} ${size === 'sm' ? '!py-2 !px-4 !text-xs' : ''}`;
        const label = onLabel ? (
          <Editable as="span" value={btn.label} onChange={(v) => onLabel(i, v)} multiline={false} />
        ) : (
          btn.label
        );
        const icon = btn.videoUrl ? <Play className="w-3.5 h-3.5 fill-current" /> : null;
        if (editing) {
          return (
            <span key={btn.id} className={cls}>
              {icon}
              {label}
            </span>
          );
        }
        return (
          <a
            key={btn.id}
            href={href || '#'}
            className={cls}
            {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={(e) => {
              if (btn.videoUrl) {
                e.preventDefault();
                openViewer({ type: 'video', src: btn.videoUrl, title: btn.label });
              } else if (href.startsWith('#')) {
                e.preventDefault();
                navigate(href);
              }
            }}
          >
            {icon}
            {label}
          </a>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Viewer modal

export function MediaViewer({ media, onClose }: { media: ViewerMedia | null; onClose: () => void }) {
  const resolved = useResolvedSrc(media?.src);
  useEffect(() => {
    if (!media) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [media, onClose]);
  if (!media) return null;
  const info = parseVideo(resolved);
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label={media.title || 'Media viewer'}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 w-11 h-11 flex items-center justify-center bg-white/10 hover:bg-white/20 text-white cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      <div className="w-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
        {media.type === 'image' ? (
          <img src={resolved} alt={media.title || ''} className="max-h-[85vh] mx-auto object-contain" />
        ) : !media.src ? (
          <p className="text-center text-white/70 text-sm">No video link has been added yet.</p>
        ) : (
          <div className="relative aspect-video bg-black">
            {info.type === 'youtube' || info.type === 'vimeo' ? (
              <iframe
                src={embedUrl(info, { autoplay: true })}
                title={media.title || 'Video'}
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
                className="absolute inset-0 w-full h-full border-0"
              />
            ) : (
              <video src={resolved} controls autoPlay playsInline className="absolute inset-0 w-full h-full bg-black" />
            )}
          </div>
        )}
        {media.title && <p className="mt-4 text-center text-sm text-white/80">{media.title}</p>}
      </div>
    </div>
  );
}
