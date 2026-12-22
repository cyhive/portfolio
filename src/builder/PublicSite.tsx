import { useCallback, useEffect, useMemo, useState } from 'react';
import { VideoLightbox } from '../components/VideoLightbox';
import type { ServiceItem, Testimonial, VideoProject } from '../types/portfolio';
import { ensureFonts } from './fonts';
import { SiteContext, type SiteRuntime, type ViewerMedia } from './render/context';
import { MediaViewer } from './render/primitives';
import { PageBlocks, SiteFooter, SiteFrame, SiteNav } from './render/SiteView';
import type { FreeElement, SiteState } from './types';

export type Route = { kind: 'admin' } | { kind: 'page'; slug: string; anchor?: string };

export function parseRoute(): Route {
  const { hash, pathname } = window.location;
  if (/^\/admin\/?$/.test(pathname) || hash === '#admin' || hash.startsWith('#/admin')) return { kind: 'admin' };
  if (hash.startsWith('#/')) {
    const [slug, anchor] = hash.slice(2).split('#');
    return { kind: 'page', slug: decodeURIComponent(slug.replace(/\/$/, '')), anchor };
  }
  if (hash.length > 1) return { kind: 'page', slug: '', anchor: hash.slice(1) };
  const pathSlug = pathname.replace(/^\/|\/$/g, '');
  return { kind: 'page', slug: pathSlug };
}

export function PublicSite({
  site,
  route,
  data,
}: {
  site: SiteState;
  route: Extract<Route, { kind: 'page' }>;
  data: { videos: VideoProject[]; services: ServiceItem[]; testimonials: Testimonial[] };
}) {
  const [viewer, setViewer] = useState<ViewerMedia | null>(null);
  const [project, setProject] = useState<VideoProject | null>(null);
  const [pendingAnchor, setPendingAnchor] = useState<string | undefined>(route.anchor);

  const page = route.slug ? site.pages.find((p) => p.slug === route.slug) : site.pages[0];

  useEffect(() => {
    const names = new Set<string | undefined>([site.settings.theme.headingFont, site.settings.theme.bodyFont]);
    site.pages.forEach((p) =>
      p.blocks.forEach((b) => {
        names.add(b.style.headingFont);
        names.add(b.style.bodyFont);
        if (b.type === 'freeform') (b.props.elements as FreeElement[]).forEach((el) => names.add(el.fontFamily));
      })
    );
    ensureFonts([...names]);
  }, [site]);

  useEffect(() => {
    document.title = page ? page.seoTitle || `${page.title} — ${site.settings.brandName}` : `Page not found — ${site.settings.brandName}`;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    if (page?.seoDescription) meta.content = page.seoDescription;
    document.documentElement.style.backgroundColor = site.settings.theme.bg;
  }, [page, site.settings]);

  useEffect(() => setPendingAnchor(route.anchor), [route.anchor, route.slug]);

  // Scroll to a section once the page that contains it is on screen.
  useEffect(() => {
    if (!pendingAnchor) return;
    const t = window.setTimeout(() => {
      document.getElementById(pendingAnchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setPendingAnchor(undefined);
    }, 60);
    return () => window.clearTimeout(t);
  }, [pendingAnchor, page?.id]);

  const navigate = useCallback(
    (href: string) => {
      if (!href) return;
      if (href === '#' || href.startsWith('#/')) {
        window.location.hash = href === '#' ? '#/' : href;
        window.scrollTo({ top: 0 });
        return;
      }
      if (href.startsWith('#')) {
        const id = href.slice(1);
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.location.hash = `#/#${id}`; // jump to home, then scroll
        return;
      }
      if (href.startsWith('/')) {
        const slug = href.replace(/^\/|\/$/g, '');
        if (site.pages.some((p) => p.slug === slug)) {
          window.location.hash = `#/${slug}`;
          window.scrollTo({ top: 0 });
        } else window.location.href = href;
        return;
      }
      window.open(href, '_blank', 'noopener');
    },
    [site.pages]
  );

  const runtime: SiteRuntime = useMemo(
    () => ({
      settings: site.settings,
      pages: site.pages,
      currentPageId: page?.id || '',
      data,
      editing: false,
      navigate,
      openViewer: setViewer,
      openProject: setProject,
    }),
    [site, page?.id, data, navigate]
  );

  return (
    <SiteContext.Provider value={runtime}>
      <SiteFrame settings={site.settings} className="min-h-screen flex flex-col">
        <SiteNav />
        <main className="flex-1">
          {page ? (
            <PageBlocks page={page} />
          ) : (
            <div className="kf-container py-40 text-center space-y-4">
              <p className="kf-kicker">404</p>
              <h1 className="kf-h" style={{ ['--kf-h-size' as string]: '48px' }}>
                This page doesn’t exist.
              </h1>
              <a href="#/" className="kf-btn kf-btn-primary" onClick={(e) => (e.preventDefault(), navigate('#/'))}>
                Go to the home page
              </a>
            </div>
          )}
        </main>
        <SiteFooter />
      </SiteFrame>
      <MediaViewer media={viewer} onClose={() => setViewer(null)} />
      <VideoLightbox media={project} onClose={() => setProject(null)} onBookSimilar={() => navigate('#contact')} />
    </SiteContext.Provider>
  );
}
