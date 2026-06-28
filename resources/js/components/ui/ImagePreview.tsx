import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, FileImage, Video, Play } from 'lucide-react';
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

interface ImagePreviewProps {
  image: MediaItem;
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

export default function ImagePreview({
  image,
  onClick,
  className = "",
  showMeta = true,
  onSelect,
  selected = false,
  dropdownOptions = []
}: ImagePreviewProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [showRipple, setShowRipple] = useState(false);
  
  if (!image) {
    return (
      <div className={cn(
        "group relative bg-white dark:bg-gray-800 rounded-lg overflow-hidden transition-all duration-200 border border-gray-200 dark:border-gray-700",
        className
      )}>
        <div className="aspect-square bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
          <FileImage size={48} className="text-gray-400 dark:text-gray-600" />
        </div>
        <div className="p-3">
          <div className="text-xs text-gray-500 dark:text-gray-400">No image</div>
        </div>
      </div>
    );
  }
  
  const isImage = image.mime_type?.startsWith('image/');
  const isVideo = image.mime_type?.startsWith('video/');
  const isSvg = image.mime_type === 'image/svg+xml';
  const isPdf = image.mime_type === 'application/pdf';
  const isDoc = image.mime_type === 'application/msword' || image.mime_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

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
          {isVideo ? <Video size={12} /> : <FileImage size={12} />}
          {getFileExtension(image.file_name)}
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

      {/* Image/File Preview */}
      <div className="aspect-square bg-gray-100 dark:bg-gray-900 relative overflow-hidden">
        {isSvg ? (
          <img
            src={image.url}
            alt={image.alt || image.name}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />
        ) : isImage && !imgError ? (
          <img
            src={image.url}
            alt={image.alt || image.name}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${imgLoaded ? '' : 'invisible'}`}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />
        ) : isVideo && !imgError ? (
          <>
            <video
              src={image.url}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${imgLoaded ? '' : 'invisible'}`}
              muted
              playsInline
              preload="metadata"
              onLoadedData={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20 group-hover:bg-black/30 transition-colors">
              <div className="rounded-full bg-black/60 p-2.5 shadow-lg">
                <Play className="h-5 w-5 text-white fill-white" />
              </div>
            </div>
          </>
        ) : isPdf ? (
          <div className="w-full h-full flex items-center justify-center bg-red-50 dark:bg-red-900">
            <FileImage size={48} className="text-red-500" />
          </div>
        ) : isDoc ? (
          <div className="w-full h-full flex items-center justify-center bg-blue-50 dark:bg-blue-900">
            <FileImage size={48} className="text-blue-500" />
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200 dark:bg-gray-700">
            {isVideo ? (
              <Video size={48} className="text-gray-400 dark:text-gray-600" />
            ) : (
              <FileImage size={48} className="text-gray-400 dark:text-gray-600" />
            )}
          </div>
        )}

        {/* Loading skeleton */}
        {!imgLoaded && !imgError && ((isImage && !isSvg) || isVideo) && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-gray-200/60 to-gray-100/80 dark:from-gray-800/60 dark:to-gray-900/80 flex items-center justify-center">
            <FileImage className="h-8 w-8 text-gray-300 dark:text-gray-700" />
          </div>
        )}
      </div>

      {/* Meta Information */}
      {showMeta && (
        <div className="p-3">
          <h3 className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate mb-1">
            {image.name}
          </h3>
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-4">
              {image.width && image.height && (
                <span>{image.width} × {image.height}</span>
              )}
              <span>{image.size_readable || formatFileSize(image.size)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Add CSS animations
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