import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_SERVICES, DEFAULT_SITE_PROFILE, DEFAULT_TESTIMONIALS, DEFAULT_VIDEOS } from './data/defaults';
import { auth, fetchPublicPortfolio } from './lib/firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL, type ServiceItem, type SiteProfile, type Testimonial, type VideoProject } from './types/portfolio';
import { buildDefaultSite } from './builder/defaultSite';
import { parseRoute, PublicSite, type Route } from './builder/PublicSite';
import { loadPublishedSite } from './builder/store';
import type { SiteState } from './builder/types';

// The editor is only downloaded when someone opens the admin URL.
const Builder = lazy(() => import('./builder/editor/Builder').then((m) => ({ default: m.Builder })));

function AppInner() {
  const [route, setRoute] = useState<Route>(parseRoute);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [profile, setProfile] = useState<SiteProfile>(DEFAULT_SITE_PROFILE);
  const [videos, setVideos] = useState<VideoProject[]>(DEFAULT_VIDEOS);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(DEFAULT_TESTIMONIALS);
  const [hasRemoteData, setHasRemoteData] = useState(false);

  // Builder site: null = still loading
  const [site, setSite] = useState<SiteState | null>(null);
  const [siteExists, setSiteExists] = useState(false);

  const loadPortfolio = useCallback(async () => {
    try {
      const bundle = await fetchPublicPortfolio();
      setProfile(bundle.profile);
      setVideos(bundle.videos);
      setServices(bundle.services);
      setTestimonials(bundle.testimonials);
      setHasRemoteData(bundle.hasRemoteProfile || bundle.hasRemoteVideos || bundle.hasRemoteServices || bundle.hasRemoteTestimonials);
      return bundle.profile;
    } catch (err) {
      console.error('Could not refresh portfolio from Firestore:', err);
      return DEFAULT_SITE_PROFILE;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const portfolioLoad = loadPortfolio();
    // Never keep visitors waiting on the legacy profile: fall back after a moment.
    const portfolio = Promise.race([portfolioLoad, new Promise<SiteProfile>((r) => window.setTimeout(() => r(DEFAULT_SITE_PROFILE), 1200))]);
    loadPublishedSite()
      .then(async (published) => {
        if (!alive) return;
        if (published) {
          setSite(published);
          setSiteExists(true);
        } else {
          setSite(buildDefaultSite(await portfolio));
        }
      })
      .catch(async (err) => {
        console.error('Could not load site layout:', err);
        if (alive) setSite(buildDefaultSite(await portfolio));
      });
    return () => {
      alive = false;
    };
  }, [loadPortfolio]);

  useEffect(() => {
    return onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      // Single admin: only the verified owner account can open the editor.
      setIsAdmin(!!nextUser && nextUser.emailVerified && nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    const onChange = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onChange);
    window.addEventListener('popstate', onChange);
    return () => {
      window.removeEventListener('hashchange', onChange);
      window.removeEventListener('popstate', onChange);
    };
  }, []);

  const data = useMemo(() => ({ videos, services, testimonials }), [videos, services, testimonials]);

  if (!site) {
    return <div className="min-h-screen bg-[#09090B]" aria-busy="true" />;
  }

  if (route.kind === 'admin') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
      <Builder
        user={user}
        authReady={authReady}
        isAdmin={isAdmin}
        published={site}
        publishedExists={siteExists}
        onPublished={(s) => {
          setSite(s);
          setSiteExists(true);
        }}
        onExit={() => {
          if (window.location.pathname.startsWith('/admin')) window.history.replaceState(null, '', '/');
          window.location.hash = '#/';
          setRoute(parseRoute());
        }}
        profile={profile}
        videos={videos}
        services={services}
        testimonials={testimonials}
        hasRemoteData={hasRemoteData}
        onRefresh={async () => {
          await loadPortfolio();
        }}
      />
      </Suspense>
    );
  }

  return <PublicSite site={site} route={route} data={data} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
