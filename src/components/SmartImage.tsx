import { useState } from 'react';
import { Film } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#18181B] via-[#111114] to-[#09090B] text-[#A1A1AA] px-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Film className="w-8 h-8 text-[#F2B705]/70" aria-hidden="true" />
        {fallbackTitle && (
          <span className="text-xs font-medium tracking-wide text-[#D4D4D8] max-w-[200px] truncate">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
