export const VIDEO_CATEGORIES = [
  'Commercial',
  'Music Video',
  'Documentary',
  'Fashion',
  'Brand Film',
] as const;

export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];

export const INQUIRY_PROJECT_TYPES = [
  'Commercial',
  'Music Video',
  'Documentary',
  'Fashion',
  'Brand Film',
  'Retainer',
  'Other',
] as const;

export type InquiryProjectType = (typeof INQUIRY_PROJECT_TYPES)[number];

export const INQUIRY_STATUSES = ['new', 'replied', 'archived'] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const BLUEPRINT_LIMITS = {
  brandName: 60,
  editorName: 80,
  heroKicker: 120,
  heroHeadline: 120,
  heroLead: 400,
  url: 500,
  socialUrl: 300,
  duration: 20,
  caption: 160,
  aboutHeading: 140,
  aboutBio: 1200,
  availabilityLabel: 80,
  location: 100,
  email: 160,
  statValue: 24,
  statLabel: 60,
  statContext: 80,
  footerNote: 200,
  videoTitle: 120,
  client: 100,
  year: 10,
  role: 120,
  summary: 600,
  outcome: 240,
  tools: 160,
  serviceNumber: 8,
  serviceTitle: 100,
  serviceDescription: 400,
  deliverables: 240,
  turnaround: 60,
  quote: 700,
  authorName: 100,
  authorRole: 100,
  company: 100,
  projectTitle: 120,
  inquiryName: 120,
  inquiryCompany: 120,
  budgetRange: 80,
  timeline: 100,
  messageMin: 5,
  messageMax: 2000,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mailtoashik2012@gmail.com';

export interface SiteProfile {
  brandName: string;
  editorName: string;
  heroKicker: string;
  heroHeadline: string;
  heroLead: string;
  heroImageUrl: string;
  showreelUrl: string;
  showreelDuration: string;
  showreelCaption: string;
  aboutHeading: string;
  aboutBio: string;
  availabilityLabel: string;
  location: string;
  contactEmail: string;
  instagramUrl: string;
  vimeoUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  stat1Value: string;
  stat1Label: string;
  stat1Context: string;
  stat2Value: string;
  stat2Label: string;
  stat2Context: string;
  stat3Value: string;
  stat3Label: string;
  stat3Context: string;
  stat4Value: string;
  stat4Label: string;
  stat4Context: string;
  footerNote: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface VideoProject {
  id: string;
  title: string;
  client: string;
  category: VideoCategory;
  year: string;
  duration: string;
  role: string;
  summary: string;
  outcome: string;
  videoUrl: string;
  thumbnailUrl: string;
  tools: string;
  featured: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  description: string;
  deliverables: string;
  turnaround: string;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  company: string;
  projectTitle: string;
  rating: number;
  featured: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  company: string;
  projectType: InquiryProjectType;
  budgetRange: string;
  timeline: string;
  message: string;
  status: InquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminMember {
  id: string;
  email: string;
  displayName: string;
  addedAt?: unknown;
}

export interface ParsedVideoSource {
  type: 'youtube' | 'vimeo' | 'direct' | 'none';
  embedUrl: string | null;
}

export function isSafeMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/images/')
  );
}

export function parseVideoUrl(rawUrl: string): ParsedVideoSource {
  const url = rawUrl.trim();
  if (!url) return { type: 'none', embedUrl: null };

  // YouTube
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1`,
    };
  }

  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d{5,15})/);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&title=0&byline=0&portrait=0`,
    };
  }

  // Direct MP4/WebM/MOV
  if (
    /^https?:\/\/.+\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url)
  ) {
    return { type: 'direct', embedUrl: url };
  }

  return { type: 'none', embedUrl: null };
}

export function sanitizeIdSegment(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
