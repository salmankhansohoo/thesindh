import React from 'react';
import { 
  Type, 
  Image, 
  Video, 
  MousePointer, 
  Link
} from 'lucide-react';

interface BasicElement {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  isPro?: boolean;
  defaultContent?: any;
  defaultSettings?: any;
}

const basicElements: BasicElement[] = [
  { 
    id: 'heading', 
    name: 'Heading', 
    icon: <Type className="h-4 w-4" />, 
    category: 'Basic', 
    description: 'Add headings (H1, H2, H3, etc.)',
    defaultContent: { text: 'Your Heading Here', level: 'h2' },
    defaultSettings: { 
      fontSize: '2rem', 
      fontWeight: 'bold', 
      textAlign: 'left',
      color: '#000000',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'text', 
    name: 'Text', 
    icon: <Type className="h-4 w-4" />, 
    category: 'Basic', 
    description: 'Add paragraph text',
    defaultContent: { text: 'Your paragraph text goes here...' },
    defaultSettings: { 
      fontSize: '1rem', 
      fontWeight: 'normal', 
      textAlign: 'left',
      color: '#333333',
      lineHeight: 1.6,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'image', 
    name: 'Image', 
    icon: <Image className="h-4 w-4" />, 
    category: 'Basic', 
    description: 'Add images and graphics',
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
    category: 'Basic', 
    description: 'Add video content',
    defaultContent: { 
      src: '', 
      type: 'mp4',
      autoplay: false,
      controls: true,
      muted: false
    },
    defaultSettings: { 
      width: '100%',
      height: 'auto',
      borderRadius: 0,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'button', 
    name: 'Button', 
    icon: <MousePointer className="h-4 w-4" />, 
    category: 'Basic', 
    description: 'Add clickable buttons',
    defaultContent: { 
      text: 'Click Me', 
      url: '',
      target: '_self'
    },
    defaultSettings: { 
      backgroundColor: '#3b82f6',
      color: '#ffffff',
      padding: { top: 12, bottom: 12, left: 24, right: 24 },
      borderRadius: 6,
      fontSize: '1rem',
      fontWeight: 'medium',
      border: { width: 0, style: 'solid', color: 'transparent' }
    }
  },
  { 
    id: 'link', 
    name: 'Link', 
    icon: <Link className="h-4 w-4" />, 
    category: 'Basic', 
    description: 'Add hyperlinks',
    defaultContent: { 
      text: 'Click here', 
      url: '#',
      target: '_self'
    },
    defaultSettings: { 
      color: '#3b82f6',
      textDecoration: 'underline',
      fontSize: '1rem',
      fontWeight: 'normal'
    }
  }
];

interface BasicElementsProps {
  onElementSelect?: (element: BasicElement) => void;
}

export default function BasicElements({ onElementSelect }: BasicElementsProps) {
  const handleElementClick = (element: BasicElement) => {
    onElementSelect?.(element);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {basicElements.map((element) => (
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