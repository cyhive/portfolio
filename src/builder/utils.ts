export function uid(prefix = 'b'): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

/** Allow only safe link schemes. Returns '' for anything dangerous. */
export function safeHref(raw: string | undefined): string {
  const v = (raw || '').trim();
  if (!v) return '';
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return ''; // javascript:, data:, etc.
  return `https://${v}`;
}

/** Allow only safe media sources. */
export function safeSrc(raw: string | undefined): string {
  const v = (raw || '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|\/|blob:|fsmedia:\/\/)/i.test(v)) return v;
  if (/^data:(image|video)\//i.test(v)) return v;
  return '';
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const next = arr.slice();
  if (from < 0 || from >= next.length) return next;
  const [item] = next.splice(from, 1);
  const target = Math.max(0, Math.min(next.length, to > from ? to - 1 : to));
  next.splice(target, 0, item);
  return next;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
