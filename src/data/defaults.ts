import type {
  ServiceItem,
  SiteProfile,
  Testimonial,
  VideoProject,
} from '../types/portfolio';

export const GENERATED_IMAGE_PRESETS = [
  {
    label: 'Color Grading Suite (Hero)',
    url: '/src/assets/images/hero_showreel_still_1797852020821.jpg',
  },
  {
    label: 'Night Automotive Commercial',
    url: '/src/assets/images/work_commercial_auto_1797852020622.jpg',
  },
  {
    label: 'Concert Hall Music Video',
    url: '/src/assets/images/work_music_video_1797852020298.jpg',
  },
  {
    label: 'Coastal Artisan Documentary',
    url: '/src/assets/images/work_documentary_1797852021415.jpg',
  },
  {
    label: 'Brutalist Fashion Campaign',
    url: '/src/assets/images/work_fashion_film_1797852022697.jpg',
  },
  {
    label: 'Chronograph Product Film',
    url: '/src/assets/images/work_brand_launch_1797852023388.jpg',
  },
] as const;

export const DEFAULT_SITE_PROFILE: SiteProfile = {
  brandName: 'Kinoframe',
  editorName: 'Ashik Rahman',
  heroKicker: 'Commercial & Documentary Film Editor · Remote Worldwide',
  heroHeadline: 'Precision cuts that hold the room.',
  heroLead:
    'I partner with directors, agencies, and founders to shape raw dailies into high-retention commercials, music videos, and documentary films.',
  heroImageUrl: '/src/assets/images/hero_showreel_still_1797852020821.jpg',
  showreelUrl: '',
  showreelDuration: '01:48',
  showreelCaption: '2026 Director’s Cut Showreel · 4K Master',
  aboutHeading: 'Rhythm first. Picture, sound, and color cut as one instrument.',
  aboutBio:
    'Over the past eight years I have cut launch campaigns, tour visuals, and short documentaries for independent studios and global consumer brands. Every edit starts on a quiet timeline—stripping away noise until the pacing, breath, and sound design carry the story effortlessly. Working comfortably across DaVinci Resolve Studio, Premiere Pro, and After Effects, I deliver broadcast-ready masters and tailored vertical cuts on tight production schedules.',
  availabilityLabel: 'Booking Q1 2027 productions',
  location: 'Available worldwide · GMT+5:30 / Flexible US & EU hours',
  contactEmail: 'mailtoashik2012@gmail.com',
  instagramUrl: 'https://instagram.com',
  vimeoUrl: 'https://vimeo.com',
  youtubeUrl: 'https://youtube.com',
  linkedinUrl: 'https://linkedin.com',
  stat1Value: '140+',
  stat1Label: 'Films Delivered',
  stat1Context: 'Commercial, narrative & brand cuts',
  stat2Value: '42M+',
  stat2Label: 'Organic Views',
  stat2Context: 'Across client campaigns 2022–2026',
  stat3Value: '8 yrs',
  stat3Label: 'Post-Production',
  stat3Context: 'Offline edit, grade & sound finish',
  stat4Value: '48 hr',
  stat4Label: 'First Assembly',
  stat4Context: 'Typical turnaround after ingest',
  footerNote:
    'Independent video editing, color grading, and sound finishing for agencies, directors, and creators.',
};

export const DEFAULT_VIDEOS: VideoProject[] = [
  {
    id: 'midnight-velocity-spot',
    title: 'After Rain: Nocturne Coupe',
    client: 'Veloce Motors',
    category: 'Commercial',
    year: '2026',
    duration: '01:05',
    role: 'Lead Editor & Sound Design',
    summary:
      'High-tempo launch spot cut to custom engine foley and rain ambience, balancing tension-filled wide shots with crisp dashboard micro-cuts.',
    outcome: '3.4M campaign views in first 10 days',
    videoUrl: '',
    thumbnailUrl: '/src/assets/images/work_commercial_auto_1797852020622.jpg',
    tools: 'DaVinci Resolve · Pro Tools',
    featured: true,
    order: 0,
  },
  {
    id: 'tungsten-live-session',
    title: 'Echoes in Concrete',
    client: 'Sora & The North',
    category: 'Music Video',
    year: '2026',
    duration: '03:42',
    role: 'Offline Editor & Film Emulation',
    summary:
      'Performance film captured in a single brutalist hall. Edited on organic breath pauses and warm tungsten flicker rather than strict downbeats.',
    outcome: 'Official Selection, Indie Music Film Showcase',
    videoUrl: '',
    thumbnailUrl: '/src/assets/images/work_music_video_1797852020298.jpg',
    tools: 'Premiere Pro · Dehancer',
    featured: true,
    order: 1,
  },
  {
    id: 'salt-and-stoneware',
    title: 'Salt & Stoneware',
    client: 'Harbor Craft Press',
    category: 'Documentary',
    year: '2025',
    duration: '08:16',
    role: 'Story Editor & Colorist',
    summary:
      'An intimate portrait of a coastal ceramicist shaped from twelve hours of verité interviews, ambient wheel recordings, and quiet daylight frames.',
    outcome: 'Featured on Vimeo Staff Pick shortlist',
    videoUrl: '',
    thumbnailUrl: '/src/assets/images/work_documentary_1797852021415.jpg',
    tools: 'DaVinci Resolve Studio',
    featured: false,
    order: 2,
  },
  {
    id: 'monolith-aw26-campaign',
    title: 'Monolith AW26',
    client: 'Atelier Kova',
    category: 'Fashion',
    year: '2026',
    duration: '01:30',
    role: 'Editor & Aspect Adaptation',
    summary:
      'Architectural campaign edit pairing stark geometric shadows with crisp percussive cuts, delivered as cinema master plus six vertical social cutdowns.',
    outcome: '+62% watch-through rate vs prior season',
    videoUrl: '',
    thumbnailUrl: '/src/assets/images/work_fashion_film_1797852022697.jpg',
    tools: 'Premiere Pro · After Effects',
    featured: false,
    order: 3,
  },
  {
    id: 'caliber-09-reveal',
    title: 'Caliber 09 Mechanical Film',
    client: 'Nordic Horology',
    category: 'Brand Film',
    year: '2025',
    duration: '00:54',
    role: 'Editor, Sound & Finishing',
    summary:
      'Macro product reveal built around real escapement ticks and sculpted light transitions, elevating technical watchmaking into tactile cinema.',
    outcome: 'Sold out 500-piece launch batch in 48 hours',
    videoUrl: '',
    thumbnailUrl: '/src/assets/images/work_brand_launch_1797852023388.jpg',
    tools: 'DaVinci Resolve · After Effects',
    featured: false,
    order: 4,
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'commercial-editing',
    number: '01.',
    title: 'Commercial & Launch Cuts',
    description:
      'High-impact hero spots designed to hook viewers in the opening frame and sustain attention across broadcast, web, and paid social.',
    deliverables: '16:9 Master · 9:16 & 4:5 Cutdowns · Stems',
    turnaround: '4–6 business days',
    order: 0,
  },
  {
    id: 'documentary-storytelling',
    number: '02.',
    title: 'Documentary & Narrative',
    description:
      'Structural story sculpting from raw multi-cam interviews and verité footage, finding the emotional arc without heavy narration.',
    deliverables: 'Paper Edit · Offline Cut · Fine Assembly',
    turnaround: '10–14 business days',
    order: 1,
  },
  {
    id: 'color-grading-finishing',
    number: '03.',
    title: 'Color Grading & Finishing',
    description:
      'Balanced primary correction, filmic print emulation, and clean skin tones calibrated for both cinema projection and OLED mobile screens.',
    deliverables: 'ProRes 422 HQ · H.264 Web · LUT Archive',
    turnaround: '2–3 business days',
    order: 2,
  },
  {
    id: 'sound-design-rhythm',
    number: '04.',
    title: 'Sound Design & Mix Prep',
    description:
      'Tactile risers, foley layers, dialogue cleanup, and dynamic music edits that make every transition feel physical and deliberate.',
    deliverables: 'Stereo Mix · Dialogue & SFX Splits',
    turnaround: '2–4 business days',
    order: 3,
  },
];

export const DEFAULT_TESTIMONIALS: Testimonial[] = [
  {
    id: 'review-elena-rostova',
    quote:
      'Ashik turned forty hours of chaotic night shoots into a razor-sharp 65-second launch film on the very first pass. Our agency barely touched the rhythm—every frame earned its keep.',
    authorName: 'Elena Rostova',
    authorRole: 'Executive Producer',
    company: 'Northlight Agency',
    projectTitle: 'After Rain: Nocturne Coupe',
    rating: 5,
    featured: true,
    order: 0,
  },
  {
    id: 'review-marcus-chen',
    quote:
      'Working on our artisan documentary, he listened for the quiet pauses other editors cut straight through. The finished piece doubled our expected watch time and landed on the Staff Pick shortlist.',
    authorName: 'Marcus Chen',
    authorRole: 'Director',
    company: 'Harbor Craft Press',
    projectTitle: 'Salt & Stoneware',
    rating: 5,
    featured: true,
    order: 1,
  },
  {
    id: 'review-sofia-lindqvist',
    quote:
      'Turnaround was remarkably calm and fast. Beyond the main hero film, his vertical cutdowns drove a 62 percent lift in completion rate across our autumn campaign.',
    authorName: 'Sofia Lindqvist',
    authorRole: 'Creative Director',
    company: 'Atelier Kova',
    projectTitle: 'Monolith AW26',
    rating: 5,
    featured: false,
    order: 2,
  },
  {
    id: 'review-daniel-okafor',
    quote:
      'He understands product restraint better than anyone we have hired. Using real watch mechanics as the percussive spine sold our entire limited edition before the weekend closed.',
    authorName: 'Daniel Okafor',
    authorRole: 'Head of Brand',
    company: 'Nordic Horology',
    projectTitle: 'Caliber 09 Mechanical Film',
    rating: 5,
    featured: false,
    order: 3,
  },
];
