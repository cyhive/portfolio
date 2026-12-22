import { useState } from 'react';
import { ChevronRight, Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { FONT_OPTIONS } from '../fonts';
import { newButton, type Field } from '../registry';
import type { LinkButton } from '../types';
import { moveItem, uid } from '../utils';
import { MediaInput, useServices } from './media';
import { ColorInput, Segmented, Slider, Toggle, ui } from './ui';

export function TextInput({ label, value, onChange, multiline, placeholder, help }: { label: string; value: string | undefined; onChange: (v: string) => void; multiline?: boolean; placeholder?: string; help?: string }) {
  return (
    <label className="block">
      <span className={ui.label}>{label}</span>
      {multiline ? (
        <textarea className={`${ui.input} min-h-[72px] resize-y leading-relaxed`} rows={Math.min(10, Math.max(3, Math.ceil((value || '').length / 38)))} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={ui.input} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {help && <span className="block text-[10.5px] text-zinc-500 mt-1 leading-snug">{help}</span>}
    </label>
  );
}

export function SelectInput({ label, value, options, onChange }: { label: string; value: string | undefined; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className={ui.label}>{label}</span>
      <select className={`${ui.input} cursor-pointer`} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FontInput({ label, value, onChange, allowDefault = true }: { label: string; value: string | undefined; onChange: (v: string | undefined) => void; allowDefault?: boolean }) {
  return (
    <label className="block">
      <span className={ui.label}>{label}</span>
      <select className={`${ui.input} cursor-pointer`} value={value || ''} onChange={(e) => onChange(e.target.value || undefined)} style={{ fontFamily: value ? `"${value}"` : undefined }}>
        {allowDefault && <option value="">Theme default</option>}
        {FONT_OPTIONS.map((f) => (
          <option key={f.name} value={f.name} style={{ fontFamily: `"${f.name}"` }}>
            {f.name} — {f.category}
          </option>
        ))}
      </select>
    </label>
  );
}

export function LinkInput({ label, value, onChange }: { label: string; value: string | undefined; onChange: (v: string) => void }) {
  const { linkOptions } = useServices();
  return (
    <div>
      <span className={ui.label}>{label}</span>
      <div className="flex gap-1">
        <input className={ui.input} value={value || ''} placeholder="https://…  or pick →" onChange={(e) => onChange(e.target.value)} />
        <select
          className="w-9 shrink-0 bg-zinc-950 border border-zinc-800 rounded-md text-[11px] text-zinc-300 cursor-pointer focus:outline-none focus:border-blue-500"
          value=""
          onChange={(e) => e.target.value && onChange(e.target.value)}
          title="Link to a page or section"
        >
          <option value="">↓</option>
          {linkOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// --------------------------------------------------------------- Sortable list

function useSortable(onMove: (from: number, to: number) => void) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  return {
    dragIdx,
    overIdx,
    handleProps: (i: number) => ({
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('application/x-kf-item', String(i));
        setDragIdx(i);
      },
      onDragEnd: () => {
        setDragIdx(null);
        setOverIdx(null);
      },
    }),
    rowProps: (i: number) => ({
      onDragOver: (e: React.DragEvent) => {
        if (dragIdx === null) return;
        e.preventDefault();
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        setOverIdx(e.clientY < r.top + r.height / 2 ? i : i + 1);
      },
      onDrop: (e: React.DragEvent) => {
        if (dragIdx === null || overIdx === null) return;
        e.preventDefault();
        onMove(dragIdx, overIdx);
        setDragIdx(null);
        setOverIdx(null);
      },
    }),
  };
}

function SortRow({
  index,
  sortable,
  title,
  open,
  onToggle,
  onDuplicate,
  onDelete,
  children,
  isLast,
}: {
  index: number;
  sortable: ReturnType<typeof useSortable>;
  title: string;
  open: boolean;
  onToggle: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  children: React.ReactNode;
  isLast: boolean;
}) {
  return (
    <div {...sortable.rowProps(index)} className={`relative ${sortable.dragIdx === index ? 'opacity-40' : ''}`}>
      {sortable.overIdx === index && <div className="absolute -top-[3px] inset-x-0 h-0.5 bg-blue-500 rounded" />}
      {isLast && sortable.overIdx === index + 1 && <div className="absolute -bottom-[3px] inset-x-0 h-0.5 bg-blue-500 rounded" />}
      <div className="rounded-md border border-zinc-800 bg-zinc-950/60">
        <div className="flex items-center gap-1 px-1 py-1">
          <span {...sortable.handleProps(index)} className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-300 p-0.5" title="Drag to reorder">
            <GripVertical className="w-3.5 h-3.5" />
          </span>
          <button type="button" onClick={onToggle} className="flex-1 flex items-center gap-1 min-w-0 text-left text-[12px] text-zinc-200 cursor-pointer">
            <ChevronRight className={`w-3 h-3 shrink-0 text-zinc-500 transition-transform ${open ? 'rotate-90' : ''}`} />
            <span className="truncate">{title}</span>
          </button>
          <button type="button" onClick={onDuplicate} className={`${ui.iconBtn} !w-6 !h-6`} title="Duplicate">
            <Copy className="w-3 h-3" />
          </button>
          <button type="button" onClick={onDelete} className={`${ui.iconBtn} !w-6 !h-6 hover:!text-rose-300`} title="Remove">
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
        {open && <div className="px-2.5 pb-2.5 pt-1 space-y-2.5 border-t border-zinc-800">{children}</div>}
      </div>
    </div>
  );
}

type Item = Record<string, unknown> & { id: string };

export function ListEditor<T extends { id: string }>({ field, value, onChange }: { field: Extract<Field, { kind: 'list' }>; value: T[] | undefined; onChange: (v: T[]) => void }) {
  const items = (value || []) as unknown as Item[];
  const emit = (v: Item[]) => onChange(v as unknown as T[]);
  const [openId, setOpenId] = useState<string | null>(null);
  const sortable = useSortable((from, to) => emit(moveItem(items, from, to)));
  const patch = (i: number, k: string, v: unknown) => emit(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  return (
    <div className="space-y-1.5">
      <span className={ui.label}>
        {field.label} <span className="text-zinc-600">({items.length})</span>
      </span>
      {items.map((it, i) => (
        <SortRow
          key={it.id}
          index={i}
          isLast={i === items.length - 1}
          sortable={sortable}
          title={String(it[field.titleKey] || '') || `${field.itemLabel} ${i + 1}`}
          open={openId === it.id}
          onToggle={() => setOpenId(openId === it.id ? null : it.id)}
          onDuplicate={() => {
            const copy = { ...it, id: uid('i') };
            emit([...items.slice(0, i + 1), copy, ...items.slice(i + 1)]);
          }}
          onDelete={() => emit(items.filter((_, j) => j !== i))}
        >
          {field.itemFields.map((f) => (
            <FieldControl key={f.key} field={f} value={it[f.key]} onChange={(v) => patch(i, f.key, v)} />
          ))}
        </SortRow>
      ))}
      <button
        type="button"
        onClick={() => {
          const item = field.newItem() as Item;
          emit([...items, item]);
          setOpenId(item.id);
        }}
        className={`${ui.btn} ${ui.btnOutline} w-full !border-dashed`}
      >
        <Plus className="w-3.5 h-3.5" /> Add {field.itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

export function ButtonsEditor({ label, value, onChange }: { label: string; value: LinkButton[] | undefined; onChange: (v: LinkButton[]) => void }) {
  const items = value || [];
  const [openId, setOpenId] = useState<string | null>(null);
  const sortable = useSortable((from, to) => onChange(moveItem(items, from, to)));
  const patch = (i: number, p: Partial<LinkButton>) => onChange(items.map((it, j) => (j === i ? { ...it, ...p } : it)));
  return (
    <div className="space-y-1.5">
      <span className={ui.label}>{label}</span>
      {items.map((b, i) => (
        <SortRow
          key={b.id}
          index={i}
          isLast={i === items.length - 1}
          sortable={sortable}
          title={b.label || 'Button'}
          open={openId === b.id}
          onToggle={() => setOpenId(openId === b.id ? null : b.id)}
          onDuplicate={() => onChange([...items.slice(0, i + 1), { ...b, id: uid('btn') }, ...items.slice(i + 1)])}
          onDelete={() => onChange(items.filter((_, j) => j !== i))}
        >
          <TextInput label="Label" value={b.label} onChange={(v) => patch(i, { label: v })} />
          <LinkInput label="Link" value={b.link} onChange={(v) => patch(i, { link: v })} />
          <div>
            <span className={ui.label}>Style</span>
            <Segmented
              value={b.variant}
              onChange={(v) => patch(i, { variant: v })}
              options={[
                { value: 'primary', label: 'Filled' },
                { value: 'outline', label: 'Outline' },
                { value: 'text', label: 'Text' },
              ]}
            />
          </div>
          <MediaInput label="Or play a video in a popup (optional)" accept="video" value={b.videoUrl} onChange={(v) => patch(i, { videoUrl: v || undefined })} />
        </SortRow>
      ))}
      <button
        type="button"
        onClick={() => {
          const btn = newButton(items.length ? 'Learn more' : 'Get in touch', items.length ? 'outline' : 'primary', '#contact');
          onChange([...items, btn]);
          setOpenId(btn.id);
        }}
        className={`${ui.btn} ${ui.btnOutline} w-full !border-dashed`}
      >
        <Plus className="w-3.5 h-3.5" /> Add button
      </button>
    </div>
  );
}

// --------------------------------------------------------------- Dispatcher

export function FieldControl({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  switch (field.kind) {
    case 'text':
      return <TextInput label={field.label} value={value as string} onChange={onChange} multiline={field.multiline} placeholder={field.placeholder} help={field.help} />;
    case 'number':
      return <Slider label={field.label} value={value as number} min={field.min} max={field.max} step={field.step} unit={field.unit} onChange={(v) => onChange(v ?? field.min)} />;
    case 'select':
      return <SelectInput label={field.label} value={String(value ?? '')} options={field.options} onChange={onChange} />;
    case 'toggle':
      return <Toggle label={field.label} help={field.help} checked={!!value} onChange={onChange} />;
    case 'color':
      return <ColorInput label={field.label} value={value as string} onChange={(v) => onChange(v || '')} />;
    case 'font':
      return <FontInput label={field.label} value={value as string} onChange={(v) => onChange(v || '')} />;
    case 'media':
      return <MediaInput label={field.label} value={value as string} accept={field.accept} onChange={onChange} />;
    case 'link':
      return <LinkInput label={field.label} value={value as string} onChange={onChange} />;
    case 'buttons':
      return <ButtonsEditor label={field.label} value={value as LinkButton[]} onChange={onChange} />;
    case 'list':
      return <ListEditor field={field} value={value as Item[]} onChange={onChange} />;
  }
}
