// Data model for the drag-and-drop site builder.
// Everything the public site shows (pages, sections, theme, nav, footer) lives here.

export type BlockType =
  | 'hero'
  | 'heading'
  | 'text'
  | 'image'
  | 'video'
  | 'gallery'
  | 'split'
  | 'cards'
  | 'stats'
  | 'quote'
  | 'buttons'
  | 'marquee'
  | 'spacer'
  | 'divider'
  | 'embed'
  | 'freeform'
  | 'work'
  | 'services'
  | 'testimonials'
  | 'contact';

export type Align = 'left' | 'center' | 'right';
export type WidthMode = 'narrow' | 'normal' | 'wide' | 'full';

export interface BlockStyle {
  bgColor?: string;
  bgImage?: string;
  bgOverlay?: number; // 0-90 (% black overlay over bg image)
  textColor?: string;
  mutedColor?: string;
  accentColor?: string;
  align?: Align;
  paddingTop?: number; // px
  paddingBottom?: number; // px
  width?: WidthMode;
  minHeight?: number; // px
  headingSize?: number; // px
  textSize?: number; // px
  headingFont?: string;
  bodyFont?: string;
  headingWeight?: number;
  radius?: number; // px for media/cards
  borderTop?: boolean;
  anchor?: string;
  hideOnMobile?: boolean;
  hideOnDesktop?: boolean;
  animation?: 'none' | 'fade' | 'rise';
}

export interface LinkButton {
  id: string;
  label: string;
  link: string;
  variant: 'primary' | 'outline' | 'text';
  /** If set, clicking opens the video lightbox instead of following the link */
  videoUrl?: string;
}

export interface MediaItem {
  id: string;
  src: string;
  caption?: string;
  link?: string;
  videoUrl?: string;
}

export interface CardItem {
  id: string;
  image?: string;
  title: string;
  text: string;
  link?: string;
  linkLabel?: string;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
  context?: string;
}

export type FreeKind = 'heading' | 'text' | 'image' | 'video' | 'button' | 'box';

export interface FreeElement {
  id: string;
  kind: FreeKind;
  x: number; // % of block width (0-100)
  y: number; // px from block top
  w: number; // % of block width
  h: number; // px
  z: number;
  text?: string;
  src?: string;
  link?: string;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  color?: string;
  bg?: string;
  align?: Align;
  radius?: number;
  rotate?: number;
  opacity?: number;
  fit?: 'cover' | 'contain';
}

// Loosely-typed props bag; each block type documents its keys in blockRegistry.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BlockProps = Record<string, any>;

export interface Block {
  id: string;
  type: BlockType;
  hidden?: boolean;
  props: BlockProps;
  style: BlockStyle;
}

export interface Page {
  id: string;
  title: string;
  slug: string; // '' for the home page
  showInNav: boolean;
  seoTitle?: string;
  seoDescription?: string;
  blocks: Block[];
}

export interface NavLink {
  id: string;
  label: string;
  link: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface Theme {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  border: string;
  headingFont: string;
  bodyFont: string;
  baseSize: number; // px
  headingWeight: number;
  radius: number; // px for buttons & media
  buttonStyle: 'square' | 'rounded' | 'pill';
  maxWidth: number; // px (normal width)
}

export interface SiteSettings {
  brandName: string;
  logoUrl: string;
  logoHeight: number;
  theme: Theme;
  nav: {
    show: boolean;
    sticky: boolean;
    align: 'right' | 'center';
    extraLinks: NavLink[]; // shown after page links
    ctaLabel: string;
    ctaLink: string;
  };
  /** Where contact-form messages are emailed (optional; they are always saved to the Inbox too). */
  contact?: {
    notifyEmail: string;
  };
  footer: {
    show: boolean;
    text: string;
    copyright: string;
    socials: SocialLink[];
  };
}

export interface SiteState {
  settings: SiteSettings;
  pages: Page[]; // pages[0] is always the home page
}
