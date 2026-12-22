import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

// Shared look for the editor chrome (independent of the site's own theme).
export const ui = {
  input:
    'w-full bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-[13px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40',
  label: 'block text-[11px] font-medium text-zinc-400 mb-1',
  btn: 'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
  btnGhost: 'text-zinc-300 hover:bg-zinc-800 hover:text-white',
  btnOutline: 'border border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800',
  btnPrimary: 'bg-blue-600 text-white hover:bg-blue-500',
  btnDanger: 'text-rose-300 hover:bg-rose-500/15',
  iconBtn: 'inline-flex items-center justify-center w-7 h-7 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed',
};

export function Section({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-zinc-800/80">
      <div className="flex items-center justify-between px-4 py-2.5">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 cursor-pointer">
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? '' : '-rotate-90'}`} />
          {title}
        </button>
        {right}
      </div>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T | undefined;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          onClick={() => onChange(o.value)}
          className={`flex-1 inline-flex items-center justify-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
            value === o.value ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  placeholder,
}: {
  label: string;
  value: number | undefined;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number | undefined) => void;
  placeholder?: number;
}) {
  const shown = value ?? placeholder ?? min;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className={ui.label + ' !mb-0'}>{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={value ?? ''}
            placeholder={placeholder !== undefined ? String(placeholder) : ''}
            min={min}
            max={max}
            step={step}
            onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
            className="w-14 bg-zinc-950 border border-zinc-800 rounded px-1.5 py-0.5 text-[11px] text-right text-zinc-200 focus:outline-none focus:border-blue-500"
          />
          <span className="text-[10px] text-zinc-500 w-4">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-blue-500 cursor-pointer"
      />
    </div>
  );
}

export function Toggle({ label, checked, onChange, help }: { label: string; checked: boolean; onChange: (v: boolean) => void; help?: string }) {
  return (
    <label className="flex items-start justify-between gap-3 cursor-pointer select-none">
      <span>
        <span className="text-[12px] text-zinc-300">{label}</span>
        {help && <span className="block text-[11px] text-zinc-500 mt-0.5">{help}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-8 h-[18px] rounded-full transition-colors cursor-pointer ${checked ? 'bg-blue-600' : 'bg-zinc-700'}`}
      >
        <span className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white transition-all ${checked ? 'left-[16px]' : 'left-[2px]'}`} />
      </button>
    </label>
  );
}

export function ColorInput({ label, value, onChange, placeholder, noReset }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void; placeholder?: string; noReset?: boolean }) {
  const shown = value || placeholder || '#000000';
  return (
    <div>
      <span className={ui.label}>{label}</span>
      <div className="flex items-center gap-1.5">
        <label className="relative w-8 h-8 shrink-0 rounded-md border border-zinc-700 overflow-hidden cursor-pointer" style={{ background: shown }}>
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(shown) ? shown : '#000000'} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
        </label>
        <input className={ui.input} value={value || ''} placeholder={placeholder ? `${placeholder} (theme)` : 'Theme default'} onChange={(e) => onChange(e.target.value || undefined)} />
        {value && !noReset && (
          <button type="button" onClick={() => onChange(undefined)} className="text-[10px] text-zinc-500 hover:text-zinc-200 cursor-pointer px-1" title="Reset to theme">
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`w-full ${wide ? 'max-w-4xl' : 'max-w-md'} max-h-[88vh] flex flex-col bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-100">{title}</h2>
          <button type="button" onClick={onClose} className={ui.iconBtn} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
