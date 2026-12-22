import { createContext, useContext } from 'react';
import type { ServiceItem, Testimonial, VideoProject } from '../../types/portfolio';
import type { FreeElement, Page, SiteSettings } from '../types';

export interface ViewerMedia {
  type: 'video' | 'image';
  src: string;
  title?: string;
  poster?: string;
}

export interface SiteRuntime {
  settings: SiteSettings;
  pages: Page[];
  currentPageId: string;
  data: {
    videos: VideoProject[];
    services: ServiceItem[];
    testimonials: Testimonial[];
  };
  navigate: (href: string) => void;
  openViewer: (m: ViewerMedia) => void;
  openProject: (v: VideoProject) => void;
  editing: boolean;
}

export const SiteContext = createContext<SiteRuntime | null>(null);

export function useSite(): SiteRuntime {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('SiteContext missing');
  return ctx;
}

/** Editing hooks handed to each block renderer while inside the builder. */
export interface BlockEd {
  selected: boolean;
  set: (key: string, value: unknown) => void;
  setItem: (listKey: string, index: number, field: string, value: unknown) => void;
  selectedElementId: string | null;
  selectElement: (id: string | null) => void;
  patchElement: (id: string, patch: Partial<FreeElement>) => void;
}

export interface EditorBridge {
  selectedId: string | null;
  selectedElementId: string | null;
  hoverId: string | null;
  select: (blockId: string | null, elementId?: string | null) => void;
  patchProps: (blockId: string, patch: Record<string, unknown>) => void;
}

export const EditorContext = createContext<EditorBridge | null>(null);
