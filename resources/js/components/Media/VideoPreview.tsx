import React from 'react';
import { Play, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface VideoPreviewProps {
  media: {
    id: number;
    name: string;
    url: string;
    preview_url?: string;
    mime_type: string;
    size_readable: string;
    width?: number;
    height?: number;
    custom_properties?: any;
  };
  className?: string;
  onClick?: () => void;
  showPlayButton?: boolean;
  selected?: boolean;
  onSelect?: (selected: boolean) => void;
  dropdownOptions?: any[];
  children?: React.ReactNode;
}

export default function VideoPreview({ 
  media, 
  className, 
  onClick,
  showPlayButton = true,
  selected = false,
  onSelect,
  dropdownOptions = [],
  children
}: VideoPreviewProps) {
  const videoInfo = media.custom_properties?.video_info;
  const duration = videoInfo?.duration ? formatDuration(videoInfo.duration) : null;

  return (
    <div
      className={cn(
        "group relative flex flex-col bg-white dark:bg-neutral-900 shadow-lg hover:shadow-2xl transition-all duration-200 aspect-square overflow-hidden",
        className,
        "focus-within:ring-2 focus-within:ring-blue-500"
      )}
      style={{ borderRadius: 14, animation: 'fadeIn .5s' }}
      tabIndex={0}
      onClick={onClick}
    >
      {/* Video area */}
      <div className="relative flex-1 min-h-0 aspect-square overflow-hidden p-0 m-0">
        {/* Video preview image or fallback */}
        {media.preview_url ? (
          <img
            src={media.preview_url}
            alt={media.name}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            style={{ borderRadius: 0, width: '100%', height: '100%', margin: 0, padding: 0, display: 'block' }}
          />
        ) : (
          <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center absolute inset-0">
            <Video className="h-12 w-12 text-gray-400" />
          </div>
        )}

        {/* File Type Badge - Top Left */}
        <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded z-10">
          {media.mime_type.split('/')[1]?.toUpperCase()}
        </div>

        {/* Overlay actions */}
        <div className="absolute top-2 right-2 flex gap-2 z-20 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200">
          {typeof onSelect === 'function' && (
            <div className="rounded-full shadow p-1 flex items-center">
              <input
                type="checkbox"
                checked={selected}
                onChange={e => onSelect(e.target.checked)}
                onClick={e => e.stopPropagation()}
                className="rounded border-gray-300 focus:ring-blue-500 transition"
                aria-label={selected ? 'Deselect file' : 'Select file'}
              />
            </div>
          )}
          {dropdownOptions.length > 0 && (
            <div className="backdrop-blur bg-white/70 dark:bg-neutral-800/70 rounded-full shadow">
              {/* You can add dropdown menu here if needed */}
            </div>
          )}
        </div>
        {children}
        {/* Glassmorphic overlay for hover effect */}
        <div className="absolute inset-0 pointer-events-none group-hover:bg-black/10 transition-colors duration-200" />
      </div>
      {/* Meta info */}
      <div className="flex flex-col px-4 py-2 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border-t border-neutral-100 dark:border-neutral-800">
        <div className="text-xs truncate text-neutral-700 dark:text-neutral-200 font-normal" title={media.name}>{media.name}</div>
        <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {media.width && media.height && (
            <span>{media.width} × {media.height}</span>
          )}
          {media.size_readable && <span>{media.size_readable}</span>}
          {duration && <span>{duration}</span>}
        </div>
        {videoInfo?.video?.codec && (
          <div className="text-xs text-gray-400 mt-1">Codec: {videoInfo.video.codec.toUpperCase()}</div>
        )}
      </div>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
      `}</style>
    </div>
  );
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
} 