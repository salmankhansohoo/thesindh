import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Play, FileVideo } from 'lucide-react';
import { cn } from '@/lib/utils';
import BetterCheckbox from './BetterCheckbox';

interface MediaItem {
  id: number;
  name: string;
  original_name: string;
  file_name: string;
  mime_type: string;
  size: number;
  size_readable: string;
  url: string;
  width?: number;
  height?: number;
  alt?: string;
  title?: string;
  caption?: string;
  created_at: string;
  folder?: any;
}

interface VideoPreviewProps {
  video: MediaItem;
  onClick?: () => void;
  className?: string;
  showMeta?: boolean;
  onSelect?: (selected: boolean) => void;
  selected?: boolean;
  dropdownOptions?: Array<{
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    className?: string;
  }>;
}

export function VideoPreview({ 
  video, 
  onClick, 
  className = "", 
  showMeta = true,
  onSelect,
  selected = false,
  dropdownOptions = []
}: VideoPreviewProps) {
  const [showRipple, setShowRipple] = useState(false);

  if (!video) {
    return (
      <div className={cn(
        "group relative bg-white dark:bg-gray-800 rounded-lg overflow-hidden transition-all duration-200 border border-gray-200 dark:border-gray-700",
        className
      )}>
        <div className="aspect-video bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
          <FileVideo size={48} className="text-gray-400 dark:text-gray-600" />
        </div>
        <div className="p-3">
          <div className="text-xs text-gray-500 dark:text-gray-400">No video</div>
        </div>
      </div>
    );
  }

  const getFileExtension = (filename: string) => {
    return filename?.split('.').pop()?.toUpperCase() || '';
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowRipple(true);
    setTimeout(() => setShowRipple(false), 600);
    if (onSelect) {
      onSelect(!selected);
    }
  };

  return (
    <div 
      className={cn(
        "group relative bg-white dark:bg-gray-800 rounded-lg overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg border border-gray-200 dark:border-gray-700",
        className
      )}
      onClick={onClick}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {/* File Type Badge */}
      <div className="absolute top-2 left-2 z-10">
        <div className="bg-black/70 text-white text-xs px-2 py-1 rounded-md flex items-center gap-1">
          <FileVideo size={12} />
          {getFileExtension(video.file_name)}
        </div>
      </div>

      {/* Overlay Actions */}
      <div className="absolute top-2 right-2 flex gap-2 z-20">
        {typeof onSelect === 'function' && (
          <BetterCheckbox
            checked={selected}
            onChange={(_checked: boolean, e?: React.ChangeEvent<HTMLInputElement>) => {
              e?.stopPropagation();
              onSelect && onSelect(!selected);
            }}
            aria-label={selected ? 'Deselect file' : 'Select file'}
            className="z-10"
          />
        )}
        {dropdownOptions.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 bg-white/90 hover:bg-white border border-white/80"
                onClick={e => e.stopPropagation()}
              >
                <MoreHorizontal size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {dropdownOptions.map((option, index) => (
                <DropdownMenuItem key={index} onClick={option.onClick}>
                  {option.icon && (
                    <div className="mr-2 h-4 w-4">{option.icon}</div>
                  )}
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Video Thumbnail */}
      <div className="aspect-video bg-gray-100 dark:bg-gray-900 relative overflow-hidden">
        {video.url ? (
          <img
            src={video.url}
            alt={video.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800">
            <FileVideo size={48} className="text-gray-400 dark:text-gray-600" />
          </div>
        )}
        
        {/* Play Button Overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="bg-white/90 dark:bg-gray-800/90 rounded-full p-3 shadow-lg">
            <Play size={24} className="text-gray-800 dark:text-gray-200 ml-1" />
          </div>
        </div>
      </div>

      {/* Meta Information */}
      {showMeta && (
        <div className="p-3">
          <h3 className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate mb-1">
            {video.name}
          </h3>
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-4">
              {video.width && video.height && (
                <span>{video.width} × {video.height}</span>
              )}
              <span>{video.size_readable || formatFileSize(video.size)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Add CSS animations (same as ImagePreview)
const checkboxStyles = `
  @keyframes checkmarkAppear {
    0% {
      opacity: 0;
      transform: scale(0.5) rotate(-10deg);
    }
    50% {
      opacity: 0.8;
      transform: scale(1.2) rotate(5deg);
    }
    100% {
      opacity: 1;
      transform: scale(1.1) rotate(0deg);
    }
  }

  @keyframes rippleEffect {
    0% {
      opacity: 0.6;
      transform: scale(0);
    }
    100% {
      opacity: 0;
      transform: scale(2);
    }
  }

  .checkbox-ripple {
    animation: rippleEffect 0.6s ease-out;
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleId = 'checkbox-animations';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = checkboxStyles;
    document.head.appendChild(style);
  }
} 