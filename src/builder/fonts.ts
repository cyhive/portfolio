export const FONT_OPTIONS: { name: string; category: string; spec: string }[] = [
  { name: 'Bricolage Grotesque', category: 'Display', spec: 'Bricolage+Grotesque:opsz,wght@12..96,400..800' },
  { name: 'Manrope', category: 'Sans', spec: 'Manrope:wght@300..800' },
  { name: 'Fraunces', category: 'Serif', spec: 'Fraunces:ital,opsz,wght@0,9..144,300..800;1,9..144,300..800' },
  { name: 'JetBrains Mono', category: 'Mono', spec: 'JetBrains+Mono:wght@400..700' },
  { name: 'Inter', category: 'Sans', spec: 'Inter:wght@300..800' },
  { name: 'DM Sans', category: 'Sans', spec: 'DM+Sans:opsz,wght@9..40,300..800' },
  { name: 'Space Grotesk', category: 'Display', spec: 'Space+Grotesk:wght@300..700' },
  { name: 'Syne', category: 'Display', spec: 'Syne:wght@400..800' },
  { name: 'Archivo', category: 'Sans', spec: 'Archivo:wght@300..800' },
  { name: 'Poppins', category: 'Sans', spec: 'Poppins:wght@300;400;500;600;700;800' },
  { name: 'Montserrat', category: 'Sans', spec: 'Montserrat:wght@300..800' },
  { name: 'Oswald', category: 'Display', spec: 'Oswald:wght@300..700' },
  { name: 'Bebas Neue', category: 'Display', spec: 'Bebas+Neue' },
  { name: 'Anton', category: 'Display', spec: 'Anton' },
  { name: 'Playfair Display', category: 'Serif', spec: 'Playfair+Display:ital,wght@0,400..900;1,400..900' },
  { name: 'Cormorant Garamond', category: 'Serif', spec: 'Cormorant+Garamond:ital,wght@0,300..700;1,300..700' },
  { name: 'Lora', category: 'Serif', spec: 'Lora:ital,wght@0,400..700;1,400..700' },
  { name: 'Instrument Serif', category: 'Serif', spec: 'Instrument+Serif:ital@0;1' },
  { name: 'Caveat', category: 'Handwriting', spec: 'Caveat:wght@400..700' },
];

const loaded = new Set<string>(['Bricolage Grotesque', 'Manrope', 'Fraunces', 'JetBrains Mono']);

/** Lazily inject Google Fonts stylesheets for fonts used by the site. */
export function ensureFonts(names: (string | undefined)[]) {
  const missing = names.filter(
    (n): n is string => !!n && !loaded.has(n) && FONT_OPTIONS.some((f) => f.name === n)
  );
  if (missing.length === 0) return;
  const families = missing
    .map((n) => FONT_OPTIONS.find((f) => f.name === n)!.spec)
    .map((s) => `family=${s}`)
    .join('&');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  document.head.appendChild(link);
  missing.forEach((n) => loaded.add(n));
}

export function fontStack(name: string | undefined, fallback = 'sans-serif'): string | undefined {
  if (!name) return undefined;
  const f = FONT_OPTIONS.find((o) => o.name === name);
  const generic =
    f?.category === 'Serif' ? 'Georgia, serif' : f?.category === 'Mono' ? 'monospace' : fallback;
  return `"${name}", ${generic}`;
}
