import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { fontStack } from '../fonts';
import type { Block, Page, SiteSettings, Theme } from '../types';
import { isExternal, safeHref } from '../utils';
import { BLOCK_VIEWS } from './blocks';
import { useSite, type BlockEd } from './context';
import { MediaFill, useResolvedSrc } from './primitives';

export function themeVars(theme: Theme): CSSProperties {
  const btnRadius = theme.buttonStyle === 'pill' ? '999px' : theme.buttonStyle === 'rounded' ? `${Math.max(6, theme.radius)}px` : '0px';
  return {
    ['--kf-bg' as string]: theme.bg,
    ['--kf-surface' as string]: theme.surface,
    ['--kf-text' as string]: theme.text,
    ['--kf-muted' as string]: theme.muted,
    ['--kf-accent' as string]: theme.accent,
    ['--kf-accent-text' as string]: theme.accentText,
    ['--kf-border' as string]: theme.border,
    ['--kf-hfont' as string]: fontStack(theme.headingFont),
    ['--kf-bfont' as string]: fontStack(theme.bodyFont),
    ['--kf-base' as string]: `${theme.baseSize}px`,
    ['--kf-hweight' as string]: String(theme.headingWeight),
    ['--kf-radius' as string]: `${theme.radius}px`,
    ['--kf-btn-radius' as string]: btnRadius,
    ['--kf-max' as string]: `${theme.maxWidth}px`,
  };
}

function useReveal(enabled: boolean) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(!enabled);
  useEffect(() => {
    if (!enabled || !ref.current) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [enabled]);
  return { ref, visible };
}

/** One page section: applies the block's style settings and renders its content. */
export function BlockSection({ block, ed }: { block: Block; ed: BlockEd | null }) {
  const s = block.style;
  const { editing } = useSite();
  const View = BLOCK_VIEWS[block.type];
  const anim = s.animation && s.animation !== 'none' && !editing ? s.animation : null;
  const { ref, visible } = useReveal(!!anim);
  const heroBg = block.type === 'hero' && block.props.layout === 'background';
  const bgSrc = heroBg ? block.props.media : s.bgImage;
  const overlay = s.bgOverlay ?? (heroBg ? 55 : 0);
  const align = s.align || (block.type === 'hero' && block.props.layout === 'centered' ? 'center' : undefined);

  const vars: CSSProperties = {
    ...(heroBg && !s.textColor ? { ['--kf-text' as string]: '#FFFFFF', ['--kf-muted' as string]: 'rgba(255,255,255,0.8)' } : {}),
    ...(s.textColor ? { ['--kf-text' as string]: s.textColor } : {}),
    ...(s.mutedColor ? { ['--kf-muted' as string]: s.mutedColor } : {}),
    ...(s.accentColor ? { ['--kf-accent' as string]: s.accentColor } : {}),
    ...(s.headingFont ? { ['--kf-hfont' as string]: fontStack(s.headingFont) } : {}),
    ...(s.bodyFont ? { ['--kf-bfont' as string]: fontStack(s.bodyFont) } : {}),
    ...(s.headingWeight ? { ['--kf-hweight' as string]: String(s.headingWeight) } : {}),
    ...(s.headingSize ? { ['--kf-h-size' as string]: `${s.headingSize}px` } : {}),
    ...(s.textSize ? { ['--kf-t-size' as string]: `${s.textSize}px` } : {}),
    ...(s.radius !== undefined ? { ['--kf-radius' as string]: `${s.radius}px` } : {}),
  };

  const cls = [
    'kf-block',
    s.hideOnMobile ? 'kf-hide-mobile' : '',
    s.hideOnDesktop ? 'kf-hide-desktop' : '',
    anim ? `kf-reveal ${visible ? 'is-visible' : ''}` : '',
    heroBg || s.minHeight ? 'flex flex-col justify-center' : '',
  ].join(' ');

  return (
    <section
      ref={ref}
      id={s.anchor || undefined}
      data-align={align}
      data-anim={anim || undefined}
      className={cls}
      style={{
        ...vars,
        background: s.bgColor || undefined,
        paddingTop: s.paddingTop ?? 48,
        paddingBottom: s.paddingBottom ?? 48,
        minHeight: s.minHeight || (heroBg ? 560 : undefined),
        borderTop: s.borderTop ? '1px solid var(--kf-border)' : undefined,
        scrollMarginTop: 72,
      }}
    >
      {bgSrc && (
        <div className="absolute inset-0 overflow-hidden" aria-hidden>
          <MediaFill src={bgSrc} className="absolute inset-0 w-full h-full" />
          {overlay > 0 && <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${overlay / 100})` }} />}
        </div>
      )}
      <div className="kf-container" data-width={s.width || 'normal'}>
        <View block={block} ed={ed} />
      </div>
    </section>
  );
}

function NavLinkA({ href, children, className, onDone }: { href: string; children: ReactNode; className?: string; onDone?: () => void }) {
  const { navigate, editing } = useSite();
  const safe = safeHref(href);
  return (
    <a
      href={safe || '#'}
      className={className}
      {...(isExternal(safe) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onClick={(e) => {
        if (editing) {
          e.preventDefault();
          return;
        }
        if (!isExternal(safe)) {
          e.preventDefault();
          navigate(safe);
        }
        onDone?.();
      }}
    >
      {children}
    </a>
  );
}

export function SiteNav() {
  const { settings, pages, currentPageId } = useSite();
  const [open, setOpen] = useState(false);
  const logo = useResolvedSrc(settings.logoUrl);
  if (!settings.nav.show) return null;
  const links = [
    ...pages.filter((p) => p.showInNav).map((p) => ({ id: p.id, label: p.title, link: p.slug ? `#/${p.slug}` : '#/', active: p.id === currentPageId })),
    ...settings.nav.extraLinks.map((l) => ({ ...l, active: false })),
  ];
  return (
    <header
      className={`${settings.nav.sticky ? 'sticky top-0' : 'relative'} z-40 border-b backdrop-blur-md`}
      style={{ background: 'color-mix(in srgb, var(--kf-bg) 92%, transparent)', borderColor: 'var(--kf-border)' }}
    >
      <div className="kf-container h-16 flex items-center justify-between gap-8" data-width="wide">
        <NavLinkA href="#/" className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
          {logo && <img src={logo} alt="" style={{ height: settings.logoHeight || 28 }} className="w-auto" />}
          {settings.brandName && (
            <span className="text-lg font-semibold tracking-tight" style={{ fontFamily: 'var(--kf-hfont)' }}>
              {settings.brandName}
            </span>
          )}
        </NavLinkA>
        <nav className={`hidden @3xl:flex items-center gap-7 text-sm font-medium kf-muted ${settings.nav.align === 'center' ? 'flex-1 justify-center' : 'ml-auto'}`}>
          {links.map((l) => (
            <NavLinkA key={l.id} href={l.link} className={`whitespace-nowrap transition-colors hover:text-[var(--kf-text)] ${l.active ? '!text-[var(--kf-text)]' : ''}`}>
              {l.label}
            </NavLinkA>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {settings.nav.ctaLabel && (
            <NavLinkA href={settings.nav.ctaLink} className="hidden @xl:inline-flex kf-btn kf-btn-primary !py-2 !px-4 !text-xs">
              {settings.nav.ctaLabel}
            </NavLinkA>
          )}
          <button type="button" className="@3xl:hidden p-2 -mr-2 cursor-pointer" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="@3xl:hidden border-t px-6 py-4 flex flex-col gap-3 text-sm" style={{ borderColor: 'var(--kf-border)', background: 'var(--kf-bg)' }}>
          {links.map((l) => (
            <NavLinkA key={l.id} href={l.link} className="py-1.5" onDone={() => setOpen(false)}>
              {l.label}
            </NavLinkA>
          ))}
          {settings.nav.ctaLabel && (
            <NavLinkA href={settings.nav.ctaLink} className="kf-btn kf-btn-primary justify-center mt-2" onDone={() => setOpen(false)}>
              {settings.nav.ctaLabel}
            </NavLinkA>
          )}
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { settings } = useSite();
  const f = settings.footer;
  if (!f.show) return null;
  const socials = f.socials.filter((s) => /^https?:\/\//.test(s.url));
  return (
    <footer className="border-t" style={{ borderColor: 'var(--kf-border)' }}>
      <div className="kf-container py-10 flex flex-col @3xl:flex-row @3xl:items-center justify-between gap-6" data-width="wide">
        <div className="space-y-1.5 max-w-md">
          <p className="font-semibold" style={{ fontFamily: 'var(--kf-hfont)' }}>
            {settings.brandName}
          </p>
          {f.text && <p className="text-xs kf-muted leading-relaxed">{f.text}</p>}
        </div>
        <div className="flex flex-col @3xl:items-end gap-3">
          {socials.length > 0 && (
            <div className="flex flex-wrap gap-5">
              {socials.map((s) => (
                <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" className="text-xs kf-muted hover:text-[var(--kf-text)] transition-colors">
                  {s.label}
                </a>
              ))}
            </div>
          )}
          {f.copyright && <p className="text-xs kf-muted opacity-70">{f.copyright}</p>}
        </div>
      </div>
    </footer>
  );
}

/** Root wrapper: applies the theme to everything inside. */
export function SiteFrame({ settings, children, className = '', style }: { settings: SiteSettings; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`kf-site ${className}`} style={{ ...themeVars(settings.theme), ...style }}>
      {children}
    </div>
  );
}

export function PageBlocks({ page }: { page: Page }) {
  return (
    <>
      {page.blocks
        .filter((b) => !b.hidden)
        .map((b) => (
          <BlockSection key={b.id} block={b} ed={null} />
        ))}
    </>
  );
}
