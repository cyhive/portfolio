import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { parseVideoUrl, type VideoProject } from '../types/portfolio';
import { SmartImage } from './SmartImage';

interface LightboxMedia {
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

interface VideoLightboxProps {
  media: LightboxMedia | VideoProject | null;
  onClose: () => void;
  onBookSimilar?: () => void;
}

export function VideoLightbox({
  media,
  onClose,
  onBookSimilar,
}: VideoLightboxProps) {
  useEffect(() => {
    if (!media) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [media, onClose]);

  if (!media) return null;

  const parsed = parseVideoUrl(media.videoUrl || '');
  const hasExternalLink =
    Boolean(media.videoUrl?.trim()) &&
    (media.videoUrl.startsWith('https://') ||
      media.videoUrl.startsWith('http://'));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={media.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-[#0D0D10] border border-[#27272A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#27272A]">
          <div className="min-w-0">
            <p className="text-xs text-[#A1A1AA] truncate">
              {media.category} · {media.client} ·{' '}
              <span className="font-mono tabular-nums">{media.year}</span>
            </p>
            <h2 className="text-lg sm:text-xl font-semibold text-[#F4F4F5] truncate mt-0.5">
              {media.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video viewer"
            className="w-10 h-10 shrink-0 flex items-center justify-center border border-[#27272A] text-[#D4D4D8] hover:text-[#09090B] hover:bg-[#F2B705] hover:border-[#F2B705] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative aspect-video bg-black w-full">
          {parsed.type === 'youtube' || parsed.type === 'vimeo' ? (
            <iframe
              src={parsed.embedUrl!}
              title={media.title}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : parsed.type === 'direct' ? (
            <video
              src={parsed.embedUrl!}
              poster={media.thumbnailUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="relative w-full h-full">
              <SmartImage
                src={media.thumbnailUrl}
                alt={media.title}
                fallbackTitle={media.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-6 sm:p-8">
                <div className="max-w-xl space-y-1.5">
                  <p className="text-xs font-mono tabular-nums text-[#F2B705]">
                    Runtime {media.duration} · Frame Preview
                  </p>
                  <p className="text-sm text-[#E4E4E7]">
                    Add a YouTube, Vimeo, or direct MP4 link in Admin Studio to stream this cut directly inside the viewer.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-sm font-medium text-[#D4D4D8]">
              Editorial Notes
            </h3>
            <p className="text-[15px] leading-relaxed text-[#D4D4D8] max-w-[65ch]">
              {media.summary}
            </p>
            {media.outcome && (
              <p className="text-sm text-[#F2B705] font-medium pt-1">
                Result: {media.outcome}
              </p>
            )}
          </div>

          <div className="space-y-4 border-t md:border-t-0 md:border-l border-[#27272A] pt-5 md:pt-0 md:pl-8 text-sm">
            <div>
              <p className="text-xs text-[#A1A1AA]">Role</p>
              <p className="text-[#F4F4F5] mt-0.5">{media.role}</p>
            </div>
            <div>
              <p className="text-xs text-[#A1A1AA]">Runtime</p>
              <p className="text-[#F4F4F5] font-mono tabular-nums mt-0.5">
                {media.duration}
              </p>
            </div>
            {media.tools && (
              <div>
                <p className="text-xs text-[#A1A1AA]">Toolchain</p>
                <p className="text-[#F4F4F5] mt-0.5">{media.tools}</p>
              </div>
            )}

            <div className="pt-3 flex flex-col gap-2.5">
              {hasExternalLink && (
                <a
                  href={media.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 border border-[#27272A] px-4 py-2.5 text-xs font-medium text-[#F4F4F5] hover:border-[#F2B705] hover:text-[#F2B705] transition-colors whitespace-nowrap"
                >
                  Open source link
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {onBookSimilar && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBookSimilar();
                  }}
                  className="inline-flex items-center justify-center bg-[#F2B705] text-[#09090B] px-4 py-2.5 text-xs font-semibold hover:bg-[#F5C533] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Inquire about a similar cut
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
