import { DEFAULT_SITE_PROFILE } from '../data/defaults';
import type { SiteProfile } from '../types/portfolio';
import { createBlock, newButton, SAMPLE_IMAGES } from './registry';
import type { Block, Page, SiteSettings, SiteState, Theme } from './types';
import { uid } from './utils';

export const DEFAULT_THEME: Theme = {
  bg: '#09090B',
  surface: '#111114',
  text: '#F4F4F5',
  muted: '#A1A1AA',
  accent: '#F2B705',
  accentText: '#09090B',
  border: '#27272A',
  headingFont: 'Bricolage Grotesque',
  bodyFont: 'Manrope',
  baseSize: 16,
  headingWeight: 600,
  radius: 0,
  buttonStyle: 'square',
  maxWidth: 1280,
};

export const THEME_PRESETS: { name: string; theme: Partial<Theme> }[] = [
  { name: 'Cinema Dark', theme: { ...DEFAULT_THEME } },
  {
    name: 'Paper Light',
    theme: { bg: '#FAFAF7', surface: '#FFFFFF', text: '#18181B', muted: '#52525B', accent: '#E4572E', accentText: '#FFFFFF', border: '#E4E4E7', headingFont: 'Fraunces', bodyFont: 'Inter', radius: 6, buttonStyle: 'rounded' },
  },
  {
    name: 'Neon Night',
    theme: { bg: '#05060A', surface: '#0E1020', text: '#EDEBFF', muted: '#9A98C2', accent: '#7C5CFF', accentText: '#FFFFFF', border: '#23264A', headingFont: 'Syne', bodyFont: 'DM Sans', radius: 14, buttonStyle: 'pill' },
  },
  {
    name: 'Editorial Cream',
    theme: { bg: '#F3EEE3', surface: '#FBF8F1', text: '#1F1B16', muted: '#6B6256', accent: '#1F1B16', accentText: '#F3EEE3', border: '#DCD3C2', headingFont: 'Instrument Serif', bodyFont: 'Manrope', radius: 0, buttonStyle: 'square', headingWeight: 400 },
  },
  {
    name: 'Bold Mono',
    theme: { bg: '#000000', surface: '#0A0A0A', text: '#FFFFFF', muted: '#9CA3AF', accent: '#FFFFFF', accentText: '#000000', border: '#262626', headingFont: 'Anton', bodyFont: 'Space Grotesk', radius: 0, buttonStyle: 'square', headingWeight: 400 },
  },
];

function withProps(block: Block, props: Record<string, unknown>, style: Partial<Block['style']> = {}): Block {
  return { ...block, props: { ...block.props, ...props }, style: { ...block.style, ...style } };
}

export function buildDefaultSite(profile: SiteProfile = DEFAULT_SITE_PROFILE): SiteState {
  const settings: SiteSettings = {
    brandName: profile.brandName,
    logoUrl: '',
    logoHeight: 28,
    theme: { ...DEFAULT_THEME },
    nav: {
      show: true,
      sticky: true,
      align: 'right',
      extraLinks: [
        { id: uid('nl'), label: 'Work', link: '#work' },
        { id: uid('nl'), label: 'Services', link: '#services' },
        { id: uid('nl'), label: 'Reviews', link: '#reviews' },
      ],
      ctaLabel: 'Book a Cut',
      ctaLink: '#contact',
    },
    contact: { notifyEmail: profile.contactEmail },
    footer: {
      show: true,
      text: profile.footerNote,
      copyright: `© ${new Date().getFullYear()} ${profile.brandName}`,
      socials: [
        { id: uid('so'), label: 'Instagram', url: profile.instagramUrl },
        { id: uid('so'), label: 'Vimeo', url: profile.vimeoUrl },
        { id: uid('so'), label: 'YouTube', url: profile.youtubeUrl },
        { id: uid('so'), label: 'LinkedIn', url: profile.linkedinUrl },
      ].filter((s) => s.url),
    },
  };

  const showreelBtn = { ...newButton('Watch Showreel', 'primary', '#work'), videoUrl: profile.showreelUrl };

  const home: Page = {
    id: 'home',
    title: 'Home',
    slug: '',
    showInNav: false,
    seoTitle: `${profile.brandName} — Video Editor Portfolio`,
    seoDescription: profile.heroLead,
    blocks: [
      withProps(
        createBlock('hero'),
        {
          kicker: profile.heroKicker,
          heading: profile.heroHeadline,
          text: profile.heroLead,
          buttons: [showreelBtn, newButton('Selected Work', 'outline', '#work')],
          footnote: `${profile.editorName} · ${profile.availabilityLabel}`,
          media: profile.heroImageUrl,
          playUrl: profile.showreelUrl,
          mediaCaption: profile.showreelCaption,
          mediaBadge: profile.showreelDuration,
        },
        { paddingTop: 56, paddingBottom: 40 }
      ),
      withProps(
        createBlock('stats'),
        {
          items: [1, 2, 3, 4].map((n) => ({
            id: uid('st'),
            value: profile[`stat${n}Value` as keyof SiteProfile] as string,
            label: profile[`stat${n}Label` as keyof SiteProfile] as string,
            context: profile[`stat${n}Context` as keyof SiteProfile] as string,
          })),
        },
        { paddingTop: 0, paddingBottom: 48 }
      ),
      withProps(createBlock('marquee'), {
        items: 'Commercial Campaigns\nDocumentary Storytelling\nMusic Videos\nDaVinci Color Grading\nSound Design & Rhythm\nSocial Cutdowns',
      }),
      withProps(createBlock('work'), {}, { anchor: 'work' }),
      withProps(
        createBlock('services'),
        {
          heading: profile.aboutHeading,
          text: profile.aboutBio,
          details: [profile.editorName, profile.location, profile.availabilityLabel].join('\n'),
        },
        { anchor: 'services', bgColor: '#0C0C0F' }
      ),
      withProps(createBlock('testimonials'), {}, { anchor: 'reviews' }),
      withProps(
        createBlock('contact'),
        { email: profile.contactEmail, availability: profile.availabilityLabel },
        { anchor: 'contact', bgColor: '#0C0C0F' }
      ),
    ],
  };

  const about: Page = {
    id: uid('pg'),
    title: 'About',
    slug: 'about',
    showInNav: true,
    seoTitle: `About — ${profile.brandName}`,
    seoDescription: profile.aboutHeading,
    blocks: [
      withProps(
        createBlock('heading'),
        { kicker: 'About', heading: `Hi, I'm ${profile.editorName}.`, sub: profile.heroKicker, level: 'h1' },
        { paddingTop: 88, headingSize: 64, width: 'wide' }
      ),
      withProps(createBlock('split'), {
        kicker: 'Story',
        heading: profile.aboutHeading,
        text: profile.aboutBio,
        media: SAMPLE_IMAGES.hero,
        buttons: [newButton('Start a project', 'primary', '#contact')],
      }),
      withProps(createBlock('gallery'), { kicker: 'Behind the scenes', heading: 'From the edit suite' }),
    ],
  };

  return { settings, pages: [home, about] };
}
