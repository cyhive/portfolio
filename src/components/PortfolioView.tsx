import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Menu,
  Play,
  Send,
  Star,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  EMAIL_REGEX,
  INQUIRY_PROJECT_TYPES,
  VIDEO_CATEGORIES,
  type InquiryProjectType,
  type ServiceItem,
  type SiteProfile,
  type Testimonial,
  type VideoCategory,
  type VideoProject,
} from '../types/portfolio';
import { submitContactInquiry } from '../lib/firebase';
import { SmartImage } from './SmartImage';
import { VideoLightbox } from './VideoLightbox';

interface PortfolioViewProps {
  profile: SiteProfile;
  videos: VideoProject[];
  services: ServiceItem[];
  testimonials: Testimonial[];
  onOpenAdmin: () => void;
  isAdminSignedIn: boolean;
}

type CategoryFilter = 'All' | VideoCategory;

export function PortfolioView({
  profile,
  videos,
  services,
  testimonials,
  onOpenAdmin,
  isAdminSignedIn,
}: PortfolioViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [activeMedia, setActiveMedia] = useState<
    | VideoProject
    | {
        title: string;
        client: string;
        category: string;
        year: string;
        duration: string;
        role: string;
        summary: string;
        outcome?: string;
        tools?: string;
        videoUrl: string;
        thumbnailUrl: string;
      }
    | null
  >(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Contact form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState<InquiryProjectType>('Commercial');
  const [budgetRange, setBudgetRange] = useState('$3k – $7k');
  const [timeline, setTimeline] = useState('Next 2–4 weeks');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedName, setSubmittedName] = useState('');

  const availableCategories = useMemo(() => {
    const present = new Set(videos.map((v) => v.category));
    return ['All', ...VIDEO_CATEGORIES.filter((c) => present.has(c))] as CategoryFilter[];
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const sorted = [...videos].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    if (selectedCategory === 'All') return sorted;
    return sorted.filter((v) => v.category === selectedCategory);
  }, [videos, selectedCategory]);

  const sortedServices = useMemo(
    () => [...services].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [services]
  );

  const sortedTestimonials = useMemo(
    () => [...testimonials].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [testimonials]
  );

  const openShowreel = () => {
    setActiveMedia({
      title: profile.showreelCaption || `${profile.brandName} Showreel`,
      client: profile.editorName,
      category: 'Showreel',
      year: new Date().getFullYear().toString(),
      duration: profile.showreelDuration || '01:48',
      role: 'Lead Editor, Color & Sound Finish',
      summary: profile.heroLead,
      outcome: `${profile.stat1Value} ${profile.stat1Label} · ${profile.stat2Value} ${profile.stat2Label}`,
      tools: 'DaVinci Resolve · Premiere Pro · After Effects',
      videoUrl: profile.showreelUrl,
      thumbnailUrl: profile.heroImageUrl,
    });
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) {
      setFormError('Please enter your name.');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < BLUEPRINT_LIMITS.messageMin) {
      setFormError('Please share a brief note about your project.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactInquiry({
        name: cleanName,
        email: cleanEmail,
        company: company.trim(),
        projectType,
        budgetRange,
        timeline: timeline.trim(),
        message: cleanMessage,
      });
      setSubmittedName(cleanName);
      setName('');
      setEmail('');
      setCompany('');
      setMessage('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not send your message right now. Please try emailing directly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const stats = [
    {
      value: profile.stat1Value,
      label: profile.stat1Label,
      context: profile.stat1Context,
    },
    {
      value: profile.stat2Value,
      label: profile.stat2Label,
      context: profile.stat2Context,
    },
    {
      value: profile.stat3Value,
      label: profile.stat3Label,
      context: profile.stat3Context,
    },
    {
      value: profile.stat4Value,
      label: profile.stat4Label,
      context: profile.stat4Context,
    },
  ];

  const socialLinks = [
    { label: 'Instagram', url: profile.instagramUrl },
    { label: 'Vimeo', url: profile.vimeoUrl },
    { label: 'YouTube', url: profile.youtubeUrl },
    { label: 'LinkedIn', url: profile.linkedinUrl },
  ].filter((s) => s.url && (s.url.startsWith('https://') || s.url.startsWith('http://')));

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F5] flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#09090B]/92 backdrop-blur-md border-b border-[#27272A]">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-semibold tracking-tight text-[#F4F4F5] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {profile.brandName}
          </a>

          {/* Zone 2: 5 concise single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
          >
            <button
              type="button"
              onClick={openShowreel}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Showreel
            </button>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('work');
              }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Work
            </a>
            <a
              href="#services"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('services');
              }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#reviews"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('reviews');
              }}
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Reviews
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#F2B705] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAdminSignedIn ? 'Studio' : 'Admin'}
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('contact');
              }}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold bg-[#F2B705] text-[#09090B] hover:bg-[#F5C533] transition-colors whitespace-nowrap shrink-0"
            >
              Book a Cut
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden w-10 h-10 flex items-center justify-center border border-[#27272A] text-[#F4F4F5] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#27272A] bg-[#0D0D10] px-6 py-5 flex flex-col gap-3 text-sm">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openShowreel();
              }}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#F2B705]"
            >
              Showreel
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('work')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#F2B705]"
            >
              Work
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('services')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#F2B705]"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('reviews')}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#F2B705]"
            >
              Reviews
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="text-left py-2 text-[#D4D4D8] hover:text-[#F2B705]"
            >
              {isAdminSignedIn ? 'Admin Studio' : 'Admin Sign In'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="mt-2 py-3 text-center bg-[#F2B705] text-[#09090B] font-semibold"
            >
              Book a Cut
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Split-Screen Editorial Hero */}
        <section className="max-w-[1280px] mx-auto px-6 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs text-[#A1A1AA] tracking-wide">
                  {profile.heroKicker}
                </p>
                <h1 className="text-[clamp(2.4rem,4.4vw,3.75rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-[#F4F4F5]">
                  {profile.heroHeadline}
                </h1>
                <p className="text-[15px] sm:text-base leading-[1.65] text-[#A1A1AA] max-w-[46ch]">
                  {profile.heroLead}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={openShowreel}
                    className="inline-flex items-center gap-2.5 bg-[#F2B705] text-[#09090B] px-6 py-3 text-sm font-semibold hover:bg-[#F5C533] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Watch Showreel
                    <span className="font-mono tabular-nums text-xs opacity-75">
                      {profile.showreelDuration}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('work')}
                    className="inline-flex items-center gap-1.5 border border-[#27272A] px-5 py-3 text-sm font-medium text-[#F4F4F5] hover:border-[#F2B705] hover:text-[#F2B705] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Selected Work
                  </button>
                </div>

                <p className="text-xs text-[#A1A1AA]">
                  {profile.editorName} · {profile.availabilityLabel}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 flex">
              <button
                type="button"
                onClick={openShowreel}
                aria-label={`Play ${profile.showreelCaption}`}
                className="group relative w-full min-h-[280px] sm:min-h-[380px] lg:min-h-0 lg:h-full overflow-hidden border border-[#27272A] bg-[#111114] text-left cursor-pointer"
              >
                <SmartImage
                  src={profile.heroImageUrl}
                  alt={profile.showreelCaption}
                  fallbackTitle={profile.showreelCaption}
                  loading="eager"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="w-16 h-16 flex items-center justify-center bg-[#F2B705] text-[#09090B] transition-transform duration-200 group-hover:scale-110">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </span>
                </div>
                <div className="absolute bottom-0 inset-x-0 px-6 py-5 flex items-end justify-between gap-4">
                  <p className="text-sm font-medium text-[#F4F4F5]">
                    {profile.showreelCaption}
                  </p>
                  <span className="text-xs font-mono tabular-nums text-[#E4E4E7] shrink-0">
                    {profile.showreelDuration}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Full-width Quantitative Proof Row below the hero split */}
          <div className="mt-12 pt-8 border-t border-[#27272A] grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, idx) => (
              <div key={idx} className="space-y-1">
                <p
                  className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F5] tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stat.value}
                </p>
                <p className="text-sm font-medium text-[#D4D4D8]">{stat.label}</p>
                <p className="text-xs text-[#A1A1AA]">{stat.context}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Subtle Editorial Marquee Ribbon */}
        <div
          className="border-y border-[#27272A] bg-[#0D0D10] py-4 overflow-hidden select-none"
          aria-hidden="true"
        >
          <div className="marquee-track flex items-center gap-10 text-xs text-[#A1A1AA] tracking-[0.06em]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-10 shrink-0">
                <span>Commercial Campaigns</span>
                <span className="text-[#F2B705]">·</span>
                <span>Documentary Storytelling</span>
                <span className="text-[#F2B705]">·</span>
                <span>Music Videos</span>
                <span className="text-[#F2B705]">·</span>
                <span>DaVinci Color Grading</span>
                <span className="text-[#F2B705]">·</span>
                <span>Sound Design & Rhythm</span>
                <span className="text-[#F2B705]">·</span>
                <span>Social Cutdowns</span>
                <span className="text-[#F2B705]">·</span>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Filterable Video Gallery */}
        <section id="work" className="max-w-[1280px] mx-auto px-6 py-20 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-xs text-[#F2B705]">Selected Cuts</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F5]">
                Work built around pace, tension, and sound.
              </h2>
            </div>

            {/* Interactive Category Filter Controls */}
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-[#111114] border border-[#27272A]"
              role="tablist"
              aria-label="Filter projects by category"
            >
              {availableCategories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#F2B705] text-[#09090B] font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredVideos.length === 0 ? (
            <div className="border border-[#27272A] bg-[#111114] p-12 text-center space-y-3">
              <p className="text-base font-medium text-[#F4F4F5]">
                No films in this category yet.
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="text-sm text-[#F2B705] hover:underline cursor-pointer"
              >
                Show all projects
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
              {filteredVideos.map((video, idx) => {
                const isLeadFeature =
                  selectedCategory === 'All' && idx === 0 && filteredVideos.length >= 3;
                const spanClass = isLeadFeature
                  ? 'md:col-span-2 lg:col-span-8'
                  : idx === 1 && selectedCategory === 'All' && filteredVideos.length >= 3
                    ? 'lg:col-span-4'
                    : 'lg:col-span-4';

                return (
                  <article
                    key={video.id}
                    className={`${spanClass} group flex flex-col`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveMedia(video)}
                      className={`relative w-full overflow-hidden border border-[#27272A] bg-[#111114] text-left cursor-pointer ${
                        isLeadFeature ? 'aspect-[16/9]' : 'aspect-[16/10]'
                      } ${
                        idx === 1 && selectedCategory === 'All' && filteredVideos.length >= 3
                          ? 'lg:aspect-auto lg:flex-1 lg:min-h-[260px]'
                          : ''
                      }`}
                    >
                      <SmartImage
                        src={video.thumbnailUrl}
                        alt={video.title}
                        fallbackTitle={video.title}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-200" />
                      <div className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center bg-black/65 border border-white/20 text-[#F4F4F5] group-hover:bg-[#F2B705] group-hover:text-[#09090B] group-hover:border-[#F2B705] transition-colors">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-xs text-[#E4E4E7]">
                        <span>{video.client}</span>
                        <span className="font-mono tabular-nums">
                          {video.duration}
                        </span>
                      </div>
                    </button>

                    <div className="pt-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                        <span>{video.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{video.year}</span>
                        {video.tools && (
                          <>
                            <span aria-hidden="true" className="hidden sm:inline">
                              ·
                            </span>
                            <span className="hidden sm:inline truncate">
                              {video.tools}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-xl font-semibold tracking-tight text-[#F4F4F5] group-hover:text-[#F2B705] transition-colors">
                        <button
                          type="button"
                          onClick={() => setActiveMedia(video)}
                          className="text-left cursor-pointer"
                        >
                          {video.title}
                        </button>
                      </h3>
                      <p className="text-sm text-[#A1A1AA] leading-relaxed line-clamp-2 max-w-[60ch]">
                        {video.summary}
                      </p>
                      {video.outcome && (
                        <p className="text-xs text-[#D4D4D8] pt-1">
                          {video.outcome}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Services & About Editorial Split */}
        <section
          id="services"
          className="border-t border-[#27272A] bg-[#0C0C0F]"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-14">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs text-[#F2B705]">Approach & Studio</p>
              <h2 className="text-3xl font-semibold tracking-tight text-[#F4F4F5] leading-[1.15]">
                {profile.aboutHeading}
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#A1A1AA] max-w-[55ch]">
                {profile.aboutBio}
              </p>
              <div className="pt-4 border-t border-[#27272A] space-y-1.5 text-sm">
                <p className="text-[#F4F4F5] font-medium">{profile.editorName}</p>
                <p className="text-[#A1A1AA]">{profile.location}</p>
                <p className="text-[#D4D4D8]">{profile.availabilityLabel}</p>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#27272A] border-y border-[#27272A]">
              {sortedServices.map((service) => (
                <div
                  key={service.id}
                  className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-4"
                >
                  <div className="sm:col-span-2 text-sm font-mono tabular-nums text-[#F2B705]">
                    {service.number}
                  </div>
                  <div className="sm:col-span-10 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xl font-semibold tracking-tight text-[#F4F4F5]">
                        {service.title}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-[#A1A1AA]">
                        {service.turnaround}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#A1A1AA] max-w-[60ch]">
                      {service.description}
                    </p>
                    <p className="text-xs text-[#D4D4D8] pt-1">
                      {service.deliverables}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Client Testimonials */}
        <section
          id="reviews"
          className="border-t border-[#27272A] max-w-[1280px] mx-auto px-6 py-20 lg:py-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14">
            <div className="space-y-2.5">
              <p className="text-xs text-[#F2B705]">Client Testimonials</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F5]">
                From directors, producers, and founders.
              </h2>
            </div>
            <p className="text-xs text-[#A1A1AA] font-mono tabular-nums">
              {sortedTestimonials.length} verified client notes
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-12">
            {sortedTestimonials.map((item) => (
              <figure
                key={item.id}
                className="flex flex-col justify-between gap-6 border-t border-[#27272A] pt-7"
              >
                <div className="space-y-4">
                  <div
                    className="flex items-center gap-1 text-[#F2B705]"
                    aria-label={`Rated ${item.rating} out of 5`}
                  >
                    {Array.from({ length: item.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5 fill-current"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <blockquote
                    className="text-xl sm:text-[22px] leading-[1.45] text-[#F4F4F5] font-normal italic"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    “{item.quote}”
                  </blockquote>
                </div>

                <figcaption className="text-sm space-y-0.5">
                  <p className="font-semibold text-[#F4F4F5]">
                    {item.authorName}
                  </p>
                  <p className="text-[#A1A1AA]">
                    {item.authorRole} · {item.company}
                  </p>
                  {item.projectTitle && (
                    <p className="text-xs text-[#71717A]">
                      Project: {item.projectTitle}
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Contact Form Section */}
        <section
          id="contact"
          className="border-t border-[#27272A] bg-[#0C0C0F]"
        >
          <div className="max-w-[1280px] mx-auto px-6 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-14">
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-3">
                <p className="text-xs text-[#F2B705]">Start a Project</p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F5]">
                  Send over a brief, treatment, or rough cut.
                </h2>
                <p className="text-[15px] leading-relaxed text-[#A1A1AA] max-w-[44ch]">
                  Share your footage scope, target delivery date, and any reference links. I respond personally within one business day.
                </p>
              </div>

              <div className="space-y-4 pt-4 border-t border-[#27272A] text-sm">
                <div>
                  <p className="text-xs text-[#A1A1AA]">Direct email</p>
                  <a
                    href={`mailto:${profile.contactEmail}`}
                    className="inline-flex items-center gap-1.5 text-[#F4F4F5] hover:text-[#F2B705] transition-colors mt-1 font-medium"
                  >
                    {profile.contactEmail}
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA]">Current schedule</p>
                  <p className="text-[#D4D4D8] mt-1">{profile.availabilityLabel}</p>
                </div>
                {socialLinks.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-5">
                    {socialLinks.map((s) => (
                      <a
                        key={s.label}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#A1A1AA] hover:text-[#F4F4F5] underline underline-offset-4 decoration-[#27272A] hover:decoration-[#F2B705] transition-colors"
                      >
                        {s.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              {submittedName ? (
                <div className="border border-[#27272A] bg-[#111114] p-8 sm:p-10 space-y-5">
                  <div className="inline-flex items-center gap-2.5 text-[#F2B705]">
                    <CheckCircle2 className="w-6 h-6" />
                    <span className="text-sm font-semibold">Inquiry received</span>
                  </div>
                  <h3 className="text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                    Thank you, {submittedName}.
                  </h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-md">
                    Your project brief has been saved directly to the studio inbox. Expect a reply with availability and a proposed editing schedule within 24 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedName('')}
                    className="border border-[#27272A] px-5 py-2.5 text-xs font-medium text-[#F4F4F5] hover:border-[#F2B705] hover:text-[#F2B705] transition-colors cursor-pointer"
                  >
                    Send another brief
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleContactSubmit}
                  className="border border-[#27272A] bg-[#111114] p-6 sm:p-8 space-y-5"
                  noValidate
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Your name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={BLUEPRINT_LIMITS.inquiryName}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Rivera"
                        className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-[#F2B705]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Email address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        maxLength={BLUEPRINT_LIMITS.email}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex@studio.com"
                        className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-[#F2B705]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-company"
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Brand or agency
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.inquiryCompany}
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Northlight Agency"
                        className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-[#F2B705]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-type"
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Project type
                      </label>
                      <select
                        id="contact-type"
                        value={projectType}
                        onChange={(e) =>
                          setProjectType(e.target.value as InquiryProjectType)
                        }
                        className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] focus:outline-none focus:border-[#F2B705]"
                      >
                        {INQUIRY_PROJECT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-budget"
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Estimated budget
                      </label>
                      <select
                        id="contact-budget"
                        value={budgetRange}
                        onChange={(e) => setBudgetRange(e.target.value)}
                        className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] focus:outline-none focus:border-[#F2B705]"
                      >
                        <option value="Under $3k">Under $3k</option>
                        <option value="$3k – $7k">$3k – $7k</option>
                        <option value="$7k – $15k">$7k – $15k</option>
                        <option value="$15k+">$15k+</option>
                        <option value="Monthly retainer">Monthly retainer</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-timeline"
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Target timeline
                      </label>
                      <input
                        id="contact-timeline"
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.timeline}
                        value={timeline}
                        onChange={(e) => setTimeline(e.target.value)}
                        placeholder="Delivery by Feb 14"
                        className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-[#F2B705]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-medium text-[#D4D4D8]"
                    >
                      Project brief *
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={4}
                      maxLength={BLUEPRINT_LIMITS.messageMax}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell me about the footage, desired runtime, deliverables (16:9 / 9:16), and any links to references..."
                      className="w-full bg-[#09090B] border border-[#27272A] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-[#F2B705] resize-y"
                    />
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="text-xs text-rose-400 border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5"
                    >
                      {formError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <p className="text-xs text-[#71717A]">
                      Sent securely to {profile.brandName}. Never shared publicly.
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 bg-[#F2B705] text-[#09090B] px-6 py-3 text-sm font-semibold hover:bg-[#F5C533] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {submitting ? 'Sending...' : 'Send Inquiry'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#27272A] bg-[#09090B]">
        <div className="max-w-[1280px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#A1A1AA]">
          <div className="space-y-1">
            <p
              className="text-sm font-semibold text-[#F4F4F5]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {profile.brandName}
            </p>
            <p className="max-w-md">{profile.footerNote}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('work');
              }}
              className="hover:text-[#F4F4F5]"
            >
              Work
            </a>
            <a
              href="#services"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('services');
              }}
              className="hover:text-[#F4F4F5]"
            >
              Services
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('contact');
              }}
              className="hover:text-[#F4F4F5]"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#F2B705] cursor-pointer"
            >
              Admin
            </button>
            <span className="text-[#71717A]">
              © {new Date().getFullYear()} {profile.editorName}
            </span>
          </div>
        </div>
      </footer>

      <VideoLightbox
        media={activeMedia}
        onClose={() => setActiveMedia(null)}
        onBookSimilar={() => scrollToSection('contact')}
      />
    </div>
  );
}
