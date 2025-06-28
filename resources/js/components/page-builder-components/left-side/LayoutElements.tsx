import React from 'react';
import { 
  Layout, 
  Grid3X3, 
  Minus
} from 'lucide-react';

interface LayoutElement {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  isPro?: boolean;
  defaultContent?: any;
  defaultSettings?: any;
}

const layoutElements: LayoutElement[] = [
  { 
    id: 'container', 
    name: 'Container', 
    icon: <Layout className="h-4 w-4" />, 
    category: 'Layout', 
    description: 'Container for organizing content',
    defaultContent: { children: [] },
    defaultSettings: { 
      width: '100%',
      maxWidth: '1200px',
      margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
      padding: { top: 20, bottom: 20, left: 20, right: 20 },
      backgroundColor: 'transparent',
      borderRadius: 0,
      border: { width: 0, style: 'solid', color: 'transparent' }
    }
  },
  { 
    id: 'grid', 
    name: 'Grid', 
    icon: <Grid3X3 className="h-4 w-4" />, 
    category: 'Layout', 
    description: 'Create responsive grid layouts',
    defaultContent: { 
      columns: 2,
      gap: 20,
      children: []
    },
    defaultSettings: { 
      display: 'grid',
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: '20px',
      width: '100%',
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
      padding: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  },
  { 
    id: 'columns', 
    name: 'Columns', 
    icon: <Layout className="h-4 w-4" />, 
    category: 'Layout', 
    description: 'Multi-column layout',
    defaultContent: { 
      columns: 2,
      children: []
    },
    defaultSettings: { 
      display: 'flex',
      flexDirection: 'row',
      gap: '20px',
      width: '100%',
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
      padding: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  },
  { 
    id: 'spacer', 
    name: 'Spacer', 
    icon: <Minus className="h-4 w-4" />, 
    category: 'Layout', 
    description: 'Add vertical spacing',
    defaultContent: { height: 50 },
    defaultSettings: { 
      height: '50px',
      width: '100%',
      backgroundColor: 'transparent',
      margin: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  },
  { 
    id: 'divider', 
    name: 'Divider', 
    icon: <Minus className="h-4 w-4" />, 
    category: 'Layout', 
    description: 'Horizontal line separator',
    defaultContent: { style: 'solid' },
    defaultSettings: { 
      height: '1px',
      width: '100%',
      backgroundColor: '#e5e7eb',
      margin: { top: 20, bottom: 20, left: 0, right: 0 },
      border: { width: 0, style: 'solid', color: 'transparent' }
    }
  }
];

interface LayoutElementsProps {
  onElementSelect?: (element: LayoutElement) => void;
}

export default function LayoutElements({ onElementSelect }: LayoutElementsProps) {
  const handleElementClick = (element: LayoutElement) => {
    onElementSelect?.(element);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {layoutElements.map((element) => (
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