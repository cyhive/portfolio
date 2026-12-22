import type { Block, BlockProps, BlockStyle, BlockType, LinkButton } from './types';
import { uid } from './utils';

// ---------- Inspector field schema ----------

export type Field =
  | { kind: 'text'; key: string; label: string; multiline?: boolean; placeholder?: string; help?: string }
  | { kind: 'number'; key: string; label: string; min: number; max: number; step?: number; unit?: string }
  | { kind: 'select'; key: string; label: string; options: { value: string; label: string }[] }
  | { kind: 'toggle'; key: string; label: string; help?: string }
  | { kind: 'media'; key: string; label: string; accept: 'image' | 'video' | 'any' }
  | { kind: 'link'; key: string; label: string }
  | { kind: 'color'; key: string; label: string }
  | { kind: 'font'; key: string; label: string }
  | { kind: 'buttons'; key: string; label: string }
  | {
      kind: 'list';
      key: string;
      label: string;
      itemLabel: string;
      titleKey: string;
      itemFields: Field[];
      newItem: () => Record<string, unknown>;
    };

export interface BlockDef {
  type: BlockType;
  label: string;
  description: string;
  category: 'Layout' | 'Text' | 'Media' | 'Portfolio' | 'Advanced';
  icon: string; // lucide icon name, mapped in the editor
  fields: Field[];
  create: () => { props: BlockProps; style: BlockStyle };
}

const opt = (...values: [string, string][]) => values.map(([value, label]) => ({ value, label }));

export const newButton = (label = 'Button', variant: LinkButton['variant'] = 'primary', link = '#/'): LinkButton => ({
  id: uid('btn'),
  label,
  link,
  variant,
});

const IMG = {
  hero: '/src/assets/images/hero_showreel_still_1797852020821.jpg',
  auto: '/src/assets/images/work_commercial_auto_1797852020622.jpg',
  music: '/src/assets/images/work_music_video_1797852020298.jpg',
  doc: '/src/assets/images/work_documentary_1797852021415.jpg',
  fashion: '/src/assets/images/work_fashion_film_1797852022697.jpg',
  brand: '/src/assets/images/work_brand_launch_1797852023388.jpg',
};
export const SAMPLE_IMAGES = IMG;

const aspectOptions = opt(
  ['auto', 'Original'],
  ['16/9', 'Widescreen 16:9'],
  ['21/9', 'Cinema 21:9'],
  ['4/3', 'Classic 4:3'],
  ['1/1', 'Square'],
  ['3/4', 'Portrait 3:4'],
  ['9/16', 'Vertical 9:16']
);

const kickerField: Field = { kind: 'text', key: 'kicker', label: 'Small label above heading' };
const headingField: Field = { kind: 'text', key: 'heading', label: 'Heading', multiline: true };

export const BLOCKS: BlockDef[] = [
  {
    type: 'hero',
    label: 'Hero',
    description: 'Big intro with headline, buttons and a photo or video',
    category: 'Layout',
    icon: 'Sparkles',
    fields: [
      kickerField,
      headingField,
      { kind: 'text', key: 'text', label: 'Intro text', multiline: true },
      { kind: 'buttons', key: 'buttons', label: 'Buttons' },
      { kind: 'text', key: 'footnote', label: 'Small note under buttons' },
      { kind: 'select', key: 'layout', label: 'Layout', options: opt(['split', 'Text + media side by side'], ['centered', 'Centered text'], ['background', 'Text over background media']) },
      { kind: 'select', key: 'mediaSide', label: 'Media side', options: opt(['right', 'Right'], ['left', 'Left']) },
      { kind: 'media', key: 'media', label: 'Photo / video', accept: 'any' },
      { kind: 'link', key: 'playUrl', label: 'Play button video (YouTube / Vimeo / MP4)' },
      { kind: 'text', key: 'mediaCaption', label: 'Media caption' },
      { kind: 'text', key: 'mediaBadge', label: 'Media badge (e.g. 01:48)' },
    ],
    create: () => ({
      props: {
        kicker: 'Film Editor · Remote Worldwide',
        heading: 'Precision cuts that hold the room.',
        text: 'I shape raw footage into stories people watch to the end.',
        buttons: [newButton('Watch Showreel', 'primary', '#work'), newButton('Get in touch', 'outline', '#contact')],
        footnote: '',
        layout: 'split',
        mediaSide: 'right',
        media: IMG.hero,
        playUrl: '',
        mediaCaption: 'Showreel',
        mediaBadge: '',
      },
      style: { paddingTop: 64, paddingBottom: 64, headingSize: 60, width: 'wide' },
    }),
  },
  {
    type: 'heading',
    label: 'Heading',
    description: 'Section title with optional label and subtitle',
    category: 'Text',
    icon: 'Heading',
    fields: [
      kickerField,
      headingField,
      { kind: 'text', key: 'sub', label: 'Subtitle', multiline: true },
      { kind: 'select', key: 'level', label: 'Tag (for SEO)', options: opt(['h1', 'H1 — page title'], ['h2', 'H2 — section'], ['h3', 'H3 — sub-section']) },
    ],
    create: () => ({
      props: { kicker: 'Section', heading: 'A new section heading', sub: '', level: 'h2' },
      style: { paddingTop: 56, paddingBottom: 24, headingSize: 40 },
    }),
  },
  {
    type: 'text',
    label: 'Text',
    description: 'Paragraphs. Supports **bold**, *italic* and [links](https://…)',
    category: 'Text',
    icon: 'Type',
    fields: [
      { kind: 'text', key: 'text', label: 'Text', multiline: true, help: 'Blank line = new paragraph. **bold**, *italic*, [label](url), "- " for bullets.' },
      { kind: 'select', key: 'columns', label: 'Columns', options: opt(['1', 'One column'], ['2', 'Two columns']) },
      { kind: 'toggle', key: 'lead', label: 'Larger "lead" style' },
    ],
    create: () => ({
      props: {
        text: 'Write something about yourself, a project, or your process.\n\nClick directly on this text in the preview to edit it.',
        columns: '1',
        lead: false,
      },
      style: { paddingTop: 24, paddingBottom: 24, width: 'narrow', textSize: 17 },
    }),
  },
  {
    type: 'image',
    label: 'Image',
    description: 'A single photo with caption and optional link',
    category: 'Media',
    icon: 'Image',
    fields: [
      { kind: 'media', key: 'src', label: 'Image', accept: 'image' },
      { kind: 'text', key: 'alt', label: 'Alt text (describes the image)' },
      { kind: 'text', key: 'caption', label: 'Caption' },
      { kind: 'link', key: 'link', label: 'Link when clicked' },
      { kind: 'select', key: 'aspect', label: 'Shape', options: aspectOptions },
      { kind: 'number', key: 'maxWidth', label: 'Image width', min: 10, max: 100, unit: '%' },
    ],
    create: () => ({
      props: { src: IMG.doc, alt: '', caption: '', link: '', aspect: '16/9', maxWidth: 100 },
      style: { paddingTop: 32, paddingBottom: 32 },
    }),
  },
  {
    type: 'video',
    label: 'Video',
    description: 'YouTube, Vimeo, or an uploaded video file',
    category: 'Media',
    icon: 'Film',
    fields: [
      { kind: 'media', key: 'url', label: 'Video (upload, or paste YouTube / Vimeo / MP4 link)', accept: 'video' },
      { kind: 'media', key: 'poster', label: 'Cover image', accept: 'image' },
      { kind: 'text', key: 'caption', label: 'Caption' },
      { kind: 'select', key: 'aspect', label: 'Shape', options: aspectOptions.filter((o) => o.value !== 'auto') },
      { kind: 'toggle', key: 'autoplay', label: 'Autoplay silently on loop (uploaded files only)' },
      { kind: 'number', key: 'maxWidth', label: 'Video width', min: 20, max: 100, unit: '%' },
    ],
    create: () => ({
      props: { url: '', poster: IMG.music, caption: '', aspect: '16/9', autoplay: false, maxWidth: 100 },
      style: { paddingTop: 32, paddingBottom: 32, width: 'wide' },
    }),
  },
  {
    type: 'gallery',
    label: 'Gallery',
    description: 'Grid of photos or video thumbnails',
    category: 'Media',
    icon: 'LayoutGrid',
    fields: [
      kickerField,
      { kind: 'text', key: 'heading', label: 'Heading' },
      {
        kind: 'list',
        key: 'items',
        label: 'Photos',
        itemLabel: 'Photo',
        titleKey: 'caption',
        itemFields: [
          { kind: 'media', key: 'src', label: 'Image', accept: 'image' },
          { kind: 'text', key: 'caption', label: 'Caption' },
          { kind: 'link', key: 'videoUrl', label: 'Play video on click (optional)' },
          { kind: 'link', key: 'link', label: 'Link on click (optional)' },
        ],
        newItem: () => ({ id: uid('img'), src: IMG.fashion, caption: '' }),
      },
      { kind: 'select', key: 'columns', label: 'Columns', options: opt(['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']) },
      { kind: 'select', key: 'aspect', label: 'Thumbnail shape', options: aspectOptions },
      { kind: 'number', key: 'gap', label: 'Spacing', min: 0, max: 48, unit: 'px' },
      { kind: 'toggle', key: 'lightbox', label: 'Open photos full-screen on click' },
    ],
    create: () => ({
      props: {
        kicker: '',
        heading: '',
        items: [IMG.auto, IMG.music, IMG.doc, IMG.fashion, IMG.brand, IMG.hero].map((src) => ({ id: uid('img'), src, caption: '' })),
        columns: '3',
        aspect: '4/3',
        gap: 16,
        lightbox: true,
      },
      style: { paddingTop: 48, paddingBottom: 48, width: 'wide' },
    }),
  },
  {
    type: 'split',
    label: 'Text + Media',
    description: 'Text on one side, photo or video on the other',
    category: 'Layout',
    icon: 'Columns2',
    fields: [
      kickerField,
      headingField,
      { kind: 'text', key: 'text', label: 'Text', multiline: true },
      { kind: 'buttons', key: 'buttons', label: 'Buttons' },
      { kind: 'media', key: 'media', label: 'Photo / video', accept: 'any' },
      { kind: 'link', key: 'playUrl', label: 'Play button video (optional)' },
      { kind: 'select', key: 'mediaSide', label: 'Media side', options: opt(['right', 'Right'], ['left', 'Left']) },
      { kind: 'select', key: 'ratio', label: 'Split', options: opt(['1-1', 'Half / half'], ['2-3', 'Text smaller'], ['3-2', 'Text larger']) },
      { kind: 'select', key: 'aspect', label: 'Media shape', options: aspectOptions },
      { kind: 'select', key: 'vAlign', label: 'Vertical alignment', options: opt(['start', 'Top'], ['center', 'Middle'], ['end', 'Bottom']) },
    ],
    create: () => ({
      props: {
        kicker: 'About',
        heading: 'Rhythm first. Picture, sound and color cut as one.',
        text: 'Tell your story here. Who you work with, how you work, and what makes your cuts different.',
        buttons: [],
        media: IMG.doc,
        playUrl: '',
        mediaSide: 'right',
        ratio: '1-1',
        aspect: '4/3',
        vAlign: 'center',
      },
      style: { paddingTop: 72, paddingBottom: 72, headingSize: 36, width: 'wide' },
    }),
  },
  {
    type: 'cards',
    label: 'Cards',
    description: 'Grid of cards — features, projects, pricing…',
    category: 'Layout',
    icon: 'LayoutDashboard',
    fields: [
      kickerField,
      { kind: 'text', key: 'heading', label: 'Heading', multiline: true },
      {
        kind: 'list',
        key: 'items',
        label: 'Cards',
        itemLabel: 'Card',
        titleKey: 'title',
        itemFields: [
          { kind: 'media', key: 'image', label: 'Image (optional)', accept: 'image' },
          { kind: 'text', key: 'title', label: 'Title' },
          { kind: 'text', key: 'text', label: 'Text', multiline: true },
          { kind: 'link', key: 'link', label: 'Link (optional)' },
          { kind: 'text', key: 'linkLabel', label: 'Link label' },
        ],
        newItem: () => ({ id: uid('card'), title: 'New card', text: 'Describe it here.', image: '', link: '', linkLabel: '' }),
      },
      { kind: 'select', key: 'columns', label: 'Columns', options: opt(['2', '2'], ['3', '3'], ['4', '4']) },
      { kind: 'select', key: 'variant', label: 'Card style', options: opt(['bordered', 'Bordered'], ['filled', 'Filled'], ['plain', 'Plain']) },
      { kind: 'select', key: 'aspect', label: 'Image shape', options: aspectOptions },
    ],
    create: () => ({
      props: {
        kicker: 'What I do',
        heading: 'Services',
        items: [
          { id: uid('card'), title: 'Editing', text: 'Story-driven offline edits for commercials and films.', image: '' },
          { id: uid('card'), title: 'Color', text: 'Cinematic grading in DaVinci Resolve.', image: '' },
          { id: uid('card'), title: 'Sound', text: 'Sound design, mix and finishing.', image: '' },
        ],
        columns: '3',
        variant: 'bordered',
        aspect: '16/9',
      },
      style: { paddingTop: 64, paddingBottom: 64, width: 'wide' },
    }),
  },
  {
    type: 'stats',
    label: 'Numbers',
    description: 'Row of big numbers / achievements',
    category: 'Text',
    icon: 'BarChart3',
    fields: [
      {
        kind: 'list',
        key: 'items',
        label: 'Numbers',
        itemLabel: 'Number',
        titleKey: 'label',
        itemFields: [
          { kind: 'text', key: 'value', label: 'Value' },
          { kind: 'text', key: 'label', label: 'Label' },
          { kind: 'text', key: 'context', label: 'Small text' },
        ],
        newItem: () => ({ id: uid('st'), value: '100+', label: 'Label', context: '' }),
      },
      { kind: 'select', key: 'columns', label: 'Columns', options: opt(['2', '2'], ['3', '3'], ['4', '4']) },
      { kind: 'toggle', key: 'divider', label: 'Line above' },
    ],
    create: () => ({
      props: {
        items: [
          { id: uid('st'), value: '140+', label: 'Films delivered', context: '' },
          { id: uid('st'), value: '42M+', label: 'Views', context: '' },
          { id: uid('st'), value: '8 yrs', label: 'Experience', context: '' },
          { id: uid('st'), value: '48 hr', label: 'First assembly', context: '' },
        ],
        columns: '4',
        divider: true,
      },
      style: { paddingTop: 32, paddingBottom: 32, width: 'wide', headingSize: 32 },
    }),
  },
  {
    type: 'quote',
    label: 'Quote',
    description: 'Large quote or testimonial',
    category: 'Text',
    icon: 'Quote',
    fields: [
      { kind: 'text', key: 'text', label: 'Quote', multiline: true },
      { kind: 'text', key: 'author', label: 'Author' },
      { kind: 'text', key: 'role', label: 'Role / company' },
      { kind: 'media', key: 'avatar', label: 'Photo (optional)', accept: 'image' },
    ],
    create: () => ({
      props: { text: 'The cut made our launch feel inevitable.', author: 'Client name', role: 'Creative Director', avatar: '' },
      style: { paddingTop: 64, paddingBottom: 64, align: 'center', width: 'narrow', headingSize: 30, headingFont: 'Fraunces' },
    }),
  },
  {
    type: 'buttons',
    label: 'Buttons',
    description: 'One or more call-to-action buttons',
    category: 'Text',
    icon: 'MousePointerClick',
    fields: [{ kind: 'buttons', key: 'buttons', label: 'Buttons' }],
    create: () => ({
      props: { buttons: [newButton('Get in touch', 'primary', '#contact')] },
      style: { paddingTop: 24, paddingBottom: 24 },
    }),
  },
  {
    type: 'marquee',
    label: 'Scrolling Ribbon',
    description: 'Endless scrolling line of words',
    category: 'Text',
    icon: 'MoveHorizontal',
    fields: [
      { kind: 'text', key: 'items', label: 'Words (one per line)', multiline: true },
      { kind: 'number', key: 'speed', label: 'Loop duration', min: 8, max: 120, unit: 's' },
      { kind: 'text', key: 'separator', label: 'Separator' },
    ],
    create: () => ({
      props: { items: 'Commercials\nMusic Videos\nDocumentary\nColor Grading\nSound Design', speed: 38, separator: '·' },
      style: { paddingTop: 16, paddingBottom: 16, width: 'full', bgColor: '#0D0D10', textSize: 13, borderTop: true },
    }),
  },
  {
    type: 'spacer',
    label: 'Spacer',
    description: 'Empty space between sections',
    category: 'Layout',
    icon: 'SeparatorHorizontal',
    fields: [{ kind: 'number', key: 'height', label: 'Height', min: 0, max: 400, unit: 'px' }],
    create: () => ({ props: { height: 64 }, style: { paddingTop: 0, paddingBottom: 0 } }),
  },
  {
    type: 'divider',
    label: 'Divider',
    description: 'Horizontal line',
    category: 'Layout',
    icon: 'Minus',
    fields: [
      { kind: 'number', key: 'thickness', label: 'Thickness', min: 1, max: 8, unit: 'px' },
      { kind: 'select', key: 'lineStyle', label: 'Line style', options: opt(['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']) },
      { kind: 'color', key: 'color', label: 'Line color' },
    ],
    create: () => ({ props: { thickness: 1, lineStyle: 'solid', color: '' }, style: { paddingTop: 16, paddingBottom: 16 } }),
  },
  {
    type: 'freeform',
    label: 'Free Canvas',
    description: 'Place text, images and buttons anywhere by dragging',
    category: 'Layout',
    icon: 'Move',
    fields: [
      { kind: 'number', key: 'height', label: 'Canvas height', min: 120, max: 1600, unit: 'px' },
      { kind: 'toggle', key: 'stackOnMobile', label: 'Stack elements on phones', help: 'Recommended: places elements one under another on small screens.' },
    ],
    create: () => ({
      props: {
        height: 480,
        stackOnMobile: true,
        elements: [
          { id: uid('el'), kind: 'image', x: 52, y: 40, w: 44, h: 380, z: 1, src: IMG.fashion, radius: 0, fit: 'cover' },
          { id: uid('el'), kind: 'heading', x: 4, y: 90, w: 44, h: 140, z: 2, text: 'Drag me anywhere.', fontSize: 52, fontWeight: 600 },
          { id: uid('el'), kind: 'text', x: 4, y: 250, w: 40, h: 80, z: 2, text: 'Select an element, then drag it or pull the corner to resize.', fontSize: 16 },
          { id: uid('el'), kind: 'button', x: 4, y: 350, w: 18, h: 48, z: 3, text: 'Contact', link: '#contact' },
        ],
      },
      style: { paddingTop: 32, paddingBottom: 32, width: 'wide' },
    }),
  },
  {
    type: 'embed',
    label: 'Embed',
    description: 'Embed a map, form, Spotify, Calendly… by URL',
    category: 'Advanced',
    icon: 'Code2',
    fields: [
      { kind: 'link', key: 'url', label: 'Embed URL (https://…)' },
      { kind: 'number', key: 'height', label: 'Height', min: 80, max: 1400, unit: 'px' },
      { kind: 'text', key: 'title', label: 'Title (accessibility)' },
    ],
    create: () => ({ props: { url: '', height: 420, title: 'Embedded content' }, style: { paddingTop: 32, paddingBottom: 32 } }),
  },
  {
    type: 'work',
    label: 'Video Projects',
    description: 'Your projects from the Content Library, with filters & player',
    category: 'Portfolio',
    icon: 'Clapperboard',
    fields: [
      kickerField,
      { kind: 'text', key: 'heading', label: 'Heading', multiline: true },
      { kind: 'toggle', key: 'showFilter', label: 'Show category filter' },
      { kind: 'toggle', key: 'featureFirst', label: 'Make first project large' },
      { kind: 'toggle', key: 'featuredOnly', label: 'Only "featured" projects' },
      { kind: 'number', key: 'limit', label: 'Max projects (0 = all)', min: 0, max: 40 },
      { kind: 'select', key: 'columns', label: 'Columns', options: opt(['2', '2'], ['3', '3']) },
    ],
    create: () => ({
      props: { kicker: 'Selected Cuts', heading: 'Work built around pace, tension, and sound.', showFilter: true, featureFirst: true, featuredOnly: false, limit: 0, columns: '3' },
      style: { paddingTop: 88, paddingBottom: 88, width: 'wide', headingSize: 38 },
    }),
  },
  {
    type: 'services',
    label: 'Services List',
    description: 'Services from the Content Library',
    category: 'Portfolio',
    icon: 'Wrench',
    fields: [
      kickerField,
      { kind: 'text', key: 'heading', label: 'Heading', multiline: true },
      { kind: 'text', key: 'text', label: 'Intro text', multiline: true },
      { kind: 'text', key: 'details', label: 'Details under intro (one per line)', multiline: true },
    ],
    create: () => ({
      props: { kicker: 'Approach & Studio', heading: 'What I can do for your project.', text: '', details: '' },
      style: { paddingTop: 88, paddingBottom: 88, width: 'wide', headingSize: 32, borderTop: true },
    }),
  },
  {
    type: 'testimonials',
    label: 'Testimonials',
    description: 'Client reviews from the Content Library',
    category: 'Portfolio',
    icon: 'MessageSquareQuote',
    fields: [
      kickerField,
      { kind: 'text', key: 'heading', label: 'Heading', multiline: true },
      { kind: 'select', key: 'columns', label: 'Columns', options: opt(['1', '1'], ['2', '2'], ['3', '3']) },
      { kind: 'toggle', key: 'showRating', label: 'Show stars' },
      { kind: 'toggle', key: 'featuredOnly', label: 'Only "featured" reviews' },
    ],
    create: () => ({
      props: { kicker: 'Client Testimonials', heading: 'From directors, producers, and founders.', columns: '2', showRating: true, featuredOnly: false },
      style: { paddingTop: 88, paddingBottom: 88, width: 'wide', headingSize: 38, borderTop: true },
    }),
  },
  {
    type: 'contact',
    label: 'Contact Form',
    description: 'Inquiry form — messages arrive in your Inbox',
    category: 'Portfolio',
    icon: 'Mail',
    fields: [
      kickerField,
      headingField,
      { kind: 'text', key: 'text', label: 'Text', multiline: true },
      { kind: 'text', key: 'email', label: 'Email shown on page' },
      { kind: 'text', key: 'availability', label: 'Availability line' },
      { kind: 'toggle', key: 'showSocials', label: 'Show social links (from footer settings)' },
      { kind: 'toggle', key: 'showBudget', label: 'Ask for budget & timeline' },
      { kind: 'text', key: 'submitLabel', label: 'Button label' },
      { kind: 'text', key: 'successText', label: 'Message after sending', multiline: true },
    ],
    create: () => ({
      props: {
        kicker: 'Start a Project',
        heading: 'Send over a brief, treatment, or rough cut.',
        text: 'Share your scope, delivery date, and any reference links. I respond within one business day.',
        email: '',
        availability: '',
        showSocials: true,
        showBudget: true,
        submitLabel: 'Send Brief',
        successText: 'Your message has been received. Expect a reply within 24 hours.',
      },
      style: { paddingTop: 88, paddingBottom: 88, width: 'wide', headingSize: 38, borderTop: true },
    }),
  },
];

export const BLOCK_MAP = Object.fromEntries(BLOCKS.map((b) => [b.type, b])) as Record<BlockType, BlockDef>;

export function createBlock(type: BlockType): Block {
  const def = BLOCK_MAP[type];
  const { props, style } = def.create();
  return { id: uid('blk'), type, props, style };
}

/** Give every nested item a fresh id (used when duplicating). */
export function reId(block: Block): Block {
  const copy: Block = JSON.parse(JSON.stringify(block));
  copy.id = uid('blk');
  for (const key of Object.keys(copy.props)) {
    const v = copy.props[key];
    if (Array.isArray(v)) {
      copy.props[key] = v.map((item) =>
        item && typeof item === 'object' && 'id' in item ? { ...item, id: uid('i') } : item
      );
    }
  }
  return copy;
}
