import React from 'react';
import { 
  Image, 
  Video, 
  Music, 
  FileImage, 
  GalleryHorizontal, 
  PlayCircle, 
  Volume2
} from 'lucide-react';

interface MediaElement {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  isPro?: boolean;
  defaultContent?: any;
  defaultSettings?: any;
}

const mediaElements: MediaElement[] = [
  { 
    id: 'image', 
    name: 'Image', 
    icon: <Image className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Single image',
    defaultContent: { 
      src: '', 
      alt: 'Image description',
      width: 'auto',
      height: 'auto'
    },
    defaultSettings: { 
      borderRadius: 0,
      objectFit: 'cover',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'video', 
    name: 'Video', 
    icon: <Video className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Video player',
    defaultContent: { 
      src: '', 
      type: 'mp4',
      autoplay: false,
      controls: true,
      muted: false,
      loop: false
    },
    defaultSettings: { 
      width: '100%',
      height: 'auto',
      borderRadius: 0,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'audio', 
    name: 'Audio', 
    icon: <Music className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Audio player',
    defaultContent: { 
      src: '', 
      autoplay: false,
      controls: true,
      muted: false,
      loop: false
    },
    defaultSettings: { 
      width: '100%',
      height: 'auto',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'gallery', 
    name: 'Gallery', 
    icon: <GalleryHorizontal className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Image gallery',
    defaultContent: { 
      images: [],
      columns: 3,
      gap: 16,
      lightbox: true
    },
    defaultSettings: { 
      width: '100%',
      borderRadius: 0,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'slideshow', 
    name: 'Slideshow', 
    icon: <PlayCircle className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Image slideshow',
    defaultContent: { 
      images: [],
      autoplay: true,
      interval: 5000,
      showArrows: true,
      showDots: true
    },
    defaultSettings: { 
      width: '100%',
      height: '400px',
      borderRadius: 0,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'background-video', 
    name: 'Background Video', 
    icon: <Video className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Full-screen background video',
    defaultContent: { 
      src: '', 
      autoplay: true,
      muted: true,
      loop: true,
      overlay: true
    },
    defaultSettings: { 
      width: '100%',
      height: '100vh',
      objectFit: 'cover',
      position: 'absolute',
      top: 0,
      left: 0,
      zIndex: -1
    }
  },
  { 
    id: 'media-library', 
    name: 'Media Library', 
    icon: <FileImage className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Select from media library',
    defaultContent: { 
      selectedMedia: [],
      multiple: false,
      types: ['image', 'video', 'audio']
    },
    defaultSettings: { 
      width: '100%',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  }
];

interface MediaElementsProps {
  onElementSelect?: (element: MediaElement) => void;
}

export default function MediaElements({ onElementSelect }: MediaElementsProps) {
  const handleElementClick = (element: MediaElement) => {
    onElementSelect?.(element);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {mediaElements.map((element) => (
        <div
          key={element.id}
          onClick={() => handleElementClick(element)}
          className="group relative p-3 border border-gray-200 dark:border-neutral-600 rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-700 cursor-pointer transition-colors"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('application/json', JSON.stringify({
              type: 'element',
              elementType: element.id,
              defaultContent: element.defaultContent,
              defaultSettings: element.defaultSettings
            }));
          }}
        >
          <div className="flex items-center space-x-2 mb-1">
            <div className="text-gray-500 group-hover:text-gray-700">
              {element.icon}
            </div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {element.name}
            </span>
            {element.isPro && (
              <span className="text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white px-1.5 py-0.5 rounded">
                PRO
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
            {element.description}
          </p>
          
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        </div>
      ))}
    </div>
  );
} 