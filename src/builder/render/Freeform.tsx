import { useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { fontStack } from '../fonts';
import type { FreeElement } from '../types';
import { clamp, isExternal, safeHref } from '../utils';
import type { BlockViewProps } from './blocks';
import { useSite } from './context';
import { Editable, MediaFill } from './primitives';

type DragMode = 'move' | 'resize-se' | 'resize-e' | 'resize-s';

interface DragState {
  id: string;
  mode: DragMode;
  startX: number;
  startY: number;
  orig: FreeElement;
  width: number; // container px width (visual)
  scale: number; // visual px per layout px (editor zoom)
}

export function Freeform({ block, ed }: BlockViewProps) {
  const p = block.props;
  const elements: FreeElement[] = p.elements || [];
  const { navigate } = useSite();
  const boxRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [live, setLive] = useState<Partial<FreeElement> | null>(null);
  const [textEditId, setTextEditId] = useState<string | null>(null);

  const active = !!ed && ed.selected;

  const onPointerDown = (e: RPointerEvent, el: FreeElement, mode: DragMode) => {
    if (!ed) return;
    if (textEditId === el.id && mode === 'move') return; // let the user select text
    e.stopPropagation();
    ed.selectElement(el.id);
    if (!active && mode === 'move') return; // first click only selects the block
    const box = boxRef.current;
    const width = box?.getBoundingClientRect().width || 1;
    const scale = box && box.offsetWidth ? width / box.offsetWidth : 1;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ id: el.id, mode, startX: e.clientX, startY: e.clientY, orig: el, width, scale });
    setLive(null);
  };

  const onPointerMove = (e: RPointerEvent) => {
    if (!drag) return;
    const dxPct = ((e.clientX - drag.startX) / drag.width) * 100;
    const dy = (e.clientY - drag.startY) / drag.scale;
    const o = drag.orig;
    const snapPct = (v: number) => (e.shiftKey ? v : Math.round(v * 2) / 2);
    const snapPx = (v: number) => (e.shiftKey ? v : Math.round(v / 4) * 4);
    if (drag.mode === 'move') {
      setLive({ x: clamp(snapPct(o.x + dxPct), 0, 100 - o.w), y: Math.max(0, snapPx(o.y + dy)) });
    } else {
      const patch: Partial<FreeElement> = {};
      if (drag.mode !== 'resize-s') patch.w = clamp(snapPct(o.w + dxPct), 3, 100 - o.x);
      if (drag.mode !== 'resize-e') patch.h = Math.max(16, snapPx(o.h + dy));
      setLive(patch);
    }
  };

  const onPointerUp = () => {
    if (drag && live && ed) ed.patchElement(drag.id, live);
    setDrag(null);
    setLive(null);
  };

  const height = Math.max(p.height || 400, ...elements.map((el) => el.y + el.h + 8));
  const sorted = [...elements].sort((a, b) => a.y - b.y || a.x - b.x);

  return (
    <div
      ref={boxRef}
      className="kf-free relative w-full"
      data-stack={p.stackOnMobile ? 'true' : 'false'}
      style={{
        height,
        backgroundImage: active ? 'linear-gradient(to right, rgba(96,165,250,.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(96,165,250,.12) 1px, transparent 1px)' : undefined,
        backgroundSize: active ? '5% 40px' : undefined,
        outline: active ? '1px dashed rgba(96,165,250,.5)' : undefined,
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClick={(e) => {
        if (ed && e.target === e.currentTarget) {
          ed.selectElement(null);
          setTextEditId(null);
        }
      }}
    >
      {sorted.map((raw) => {
        const el = drag?.id === raw.id && live ? { ...raw, ...live } : raw;
        const selected = !!ed && ed.selectedElementId === el.id;
        const href = safeHref(el.link);
        const style: CSSProperties = {
          left: `${el.x}%`,
          top: el.y,
          width: `${el.w}%`,
          height: el.h,
          zIndex: el.z,
          transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined,
          opacity: el.opacity ?? 1,
          ['--ar' as string]: `${Math.max(1, el.w * 12.8)} / ${el.h}`,
          cursor: ed ? (active ? (textEditId === el.id ? 'text' : 'move') : 'pointer') : undefined,
          touchAction: ed ? 'none' : undefined,
          outline: selected ? '2px solid #60A5FA' : undefined,
          outlineOffset: 2,
        };
        const fs = el.fontSize || (el.kind === 'heading' ? 40 : 16);
        const textStyle: CSSProperties = {
          fontSize: `min(${fs}px, ${(fs / 12.32).toFixed(3)}cqi)`,
          ['--fs' as string]: `${fs}px`,
          fontWeight: el.fontWeight,
          fontFamily: fontStack(el.fontFamily) || (el.kind === 'heading' ? 'var(--kf-hfont)' : undefined),
          color: el.color || undefined,
          textAlign: el.align,
          lineHeight: el.kind === 'heading' ? 1.08 : 1.55,
          letterSpacing: el.kind === 'heading' ? '-0.02em' : undefined,
        };
        const editingText = !!ed && textEditId === el.id;
        const onText = editingText ? (v: string) => ed!.patchElement(el.id, { text: v }) : undefined;

        let content;
        if (el.kind === 'heading' || el.kind === 'text') {
          content = (
            <Editable
              as={el.kind === 'heading' ? 'h2' : 'p'}
              value={el.text || (ed ? '' : '')}
              onChange={onText}
              className={el.kind === 'heading' ? 'kf-fs kf-h-sm whitespace-pre-line' : 'kf-fs whitespace-pre-line'}
              style={{ ...textStyle, minHeight: '100%' }}
              placeholder="Text"
            />
          );
          if (!editingText && !el.text && ed) content = <p className="opacity-40 text-sm">Double-click to type</p>;
        } else if (el.kind === 'image' || el.kind === 'video') {
          content = (
            <MediaFill src={el.src} className="w-full h-full" fit={el.fit || 'cover'} style={{ borderRadius: el.radius ?? 0, pointerEvents: ed ? 'none' : undefined }} />
          );
        } else if (el.kind === 'button') {
          content = (
            <span className="kf-btn kf-btn-primary w-full h-full justify-center" style={{ ...textStyle, background: el.bg || undefined, borderRadius: el.radius ?? undefined }}>
              <Editable as="span" value={el.text || 'Button'} onChange={onText} multiline={false} />
            </span>
          );
        } else {
          content = <div className="w-full h-full" style={{ background: el.bg || 'var(--kf-accent)', borderRadius: el.radius ?? 0 }} />;
        }

        const wrapped =
          !ed && href && el.kind !== 'heading' && el.kind !== 'text' ? (
            <a
              href={href}
              className="block w-full h-full"
              {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              onClick={(e) => href.startsWith('#') && (e.preventDefault(), navigate(href))}
            >
              {content}
            </a>
          ) : (
            content
          );

        return (
          <div
            key={el.id}
            className={`kf-free-el absolute ${ed && textEditId !== el.id ? 'select-none' : ''}`}
            data-kind={el.kind}
            style={style}
            onPointerDown={(e) => onPointerDown(e, el, 'move')}
            onDoubleClick={() => ed && (el.kind === 'heading' || el.kind === 'text' || el.kind === 'button') && setTextEditId(el.id)}
            onBlur={(e) => {
              if (textEditId === el.id && !e.currentTarget.contains(e.relatedTarget as Node)) setTextEditId(null);
            }}
          >
            {wrapped}
            {selected && active && (
              <>
                <span
                  className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-white border-2 border-blue-400 cursor-nwse-resize"
                  onPointerDown={(e) => onPointerDown(e, raw, 'resize-se')}
                />
                <span
                  className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-6 bg-white border-2 border-blue-400 cursor-ew-resize"
                  onPointerDown={(e) => onPointerDown(e, raw, 'resize-e')}
                />
                <span
                  className="absolute left-1/2 -bottom-1 -translate-x-1/2 h-2 w-6 bg-white border-2 border-blue-400 cursor-ns-resize"
                  onPointerDown={(e) => onPointerDown(e, raw, 'resize-s')}
                />
                <span className="absolute -top-6 left-0 text-[10px] font-mono bg-blue-500 text-white px-1.5 py-0.5 whitespace-nowrap pointer-events-none">
                  {el.kind} · {Math.round(el.x)}%, {Math.round(el.y)}px · {Math.round(el.w)}% × {Math.round(el.h)}px
                </span>
              </>
            )}
          </div>
        );
      })}
      {ed && elements.length === 0 && (
        <p className="absolute inset-0 flex items-center justify-center text-sm kf-muted pointer-events-none">
          Empty canvas — add text, images or buttons from the panel on the right.
        </p>
      )}
    </div>
  );
}
