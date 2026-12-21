import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminStudio } from './components/AdminStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioView } from './components/PortfolioView';
import {
  DEFAULT_SERVICES,
  DEFAULT_SITE_PROFILE,
  DEFAULT_TESTIMONIALS,
  DEFAULT_VIDEOS,
} from './data/defaults';
import {
  auth,
  checkIsAdminAllowlisted,
  fetchPublicPortfolio,
} from './lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type ServiceItem,
  type SiteProfile,
  type Testimonial,
  type VideoProject,
} from './types/portfolio';

function AppInner() {
  const [view, setView] = useState<'portfolio' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'portfolio'
  );

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [profile, setProfile] = useState<SiteProfile>(DEFAULT_SITE_PROFILE);
  const [videos, setVideos] = useState<VideoProject[]>(DEFAULT_VIDEOS);
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);
  const [testimonials, setTestimonials] =
    useState<Testimonial[]>(DEFAULT_TESTIMONIALS);
  const [hasRemoteData, setHasRemoteData] = useState(false);

  const loadPortfolio = useCallback(async () => {
    try {
      const bundle = await fetchPublicPortfolio();
      setProfile(bundle.profile);
      setVideos(bundle.videos);
      setServices(bundle.services);
      setTestimonials(bundle.testimonials);
      setHasRemoteData(
        bundle.hasRemoteProfile ||
          bundle.hasRemoteVideos ||
          bundle.hasRemoteServices ||
          bundle.hasRemoteTestimonials
      );
      if (bundle.profile.brandName) {
        document.title = `${bundle.profile.brandName} — Video Editor Portfolio`;
      }
    } catch (err) {
      console.error('Could not refresh portfolio from Firestore:', err);
    }
  }, []);

  useEffect(() => {
    void loadPortfolio();
  }, [loadPortfolio]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      const isVerifiedOwner =
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (isVerifiedOwner) {
        setIsAdmin(true);
      } else if (nextUser.emailVerified) {
        const allowlisted = await checkIsAdminAllowlisted(nextUser.uid);
        setIsAdmin(allowlisted);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'portfolio');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = () => {
    window.location.hash = '#admin';
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const backToSite = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setView('portfolio');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (view === 'admin') {
    return (
      <AdminStudio
        user={user}
        authReady={authReady}
        isAdmin={isAdmin}
        profile={profile}
        videos={videos}
        services={services}
        testimonials={testimonials}
        hasRemoteData={hasRemoteData}
        onRefresh={loadPortfolio}
        onBackToSite={backToSite}
      />
    );
  }

  return (
    <PortfolioView
      profile={profile}
      videos={videos}
      services={services}
      testimonials={testimonials}
      onOpenAdmin={openAdmin}
      isAdminSignedIn={isAdmin}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  );
}
