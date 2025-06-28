import React, { useState } from 'react';
import { Search, ChevronDown, ChevronRight, Type, Image, Video, MousePointer, Link, Minus, Square, Grid, Columns, FileText, CheckSquare, Volume2, Share2, Rss, Layout } from 'lucide-react';
import Resizer from '@/components/page-builder-components/Resizer';

// Element data arrays
const BasicElements = [
  { 
    type: 'heading', 
    name: 'Heading', 
    icon: Type, 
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
    type: 'text', 
    name: 'Text', 
    icon: Type, 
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
    type: 'button', 
    name: 'Button', 
    icon: MousePointer, 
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
    type: 'image', 
    name: 'Image', 
    icon: Image, 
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
    type: 'spacer', 
    name: 'Spacer', 
    icon: Minus, 
    category: 'Basic', 
    description: 'Add vertical spacing',
    defaultContent: { height: 50 },
    defaultSettings: { 
      height: 50,
      backgroundColor: 'transparent'
    }
  },
  { 
    type: 'divider', 
    name: 'Divider', 
    icon: Minus, 
    category: 'Basic', 
    description: 'Add horizontal dividers',
    defaultContent: { style: 'solid' },
    defaultSettings: { 
      height: 1,
      backgroundColor: '#e5e7eb',
      margin: { top: 16, bottom: 16, left: 0, right: 0 }
    }
  }
];

const LayoutElements = [
  { 
    type: 'container', 
    name: 'Container', 
    icon: Square, 
    category: 'Layout', 
    description: 'Container for grouping elements',
    defaultContent: {},
    defaultSettings: { 
      width: '100%',
      maxWidth: '1200px',
      backgroundColor: 'transparent',
      borderRadius: 0,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
      margin: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  },
  { 
    type: 'grid', 
    name: 'Grid', 
    icon: Grid, 
    category: 'Layout', 
    description: 'CSS Grid layout',
    defaultContent: {},
    defaultSettings: { 
      gridTemplateColumns: 'repeat(2, 1fr)',
      gap: 20,
      width: '100%'
    }
  },
  { 
    type: 'columns', 
    name: 'Columns', 
    icon: Columns, 
    category: 'Layout', 
    description: 'Multi-column layout',
    defaultContent: { columns: 2 },
    defaultSettings: { 
      columns: 2,
      gap: 20,
      width: '100%'
    }
  }
];

const FormElements = [
  { 
    type: 'input', 
    name: 'Input', 
    icon: Square, 
    category: 'Form', 
    description: 'Text input field',
    defaultContent: { 
      placeholder: 'Enter text...',
      type: 'text'
    },
    defaultSettings: { 
      width: '100%',
      padding: { top: 8, bottom: 8, left: 12, right: 12 },
      borderRadius: 4,
      border: { width: 1, style: 'solid', color: '#d1d5db' }
    }
  },
  { 
    type: 'textarea', 
    name: 'Textarea', 
    icon: FileText, 
    category: 'Form', 
    description: 'Multi-line text input',
    defaultContent: { 
      placeholder: 'Enter text...',
      rows: 4
    },
    defaultSettings: { 
      width: '100%',
      padding: { top: 8, bottom: 8, left: 12, right: 12 },
      borderRadius: 4,
      border: { width: 1, style: 'solid', color: '#d1d5db' }
    }
  },
  { 
    type: 'select', 
    name: 'Select', 
    icon: ChevronDown, 
    category: 'Form', 
    description: 'Dropdown selection',
    defaultContent: { 
      options: ['Option 1', 'Option 2', 'Option 3']
    },
    defaultSettings: { 
      width: '100%',
      padding: { top: 8, bottom: 8, left: 12, right: 12 },
      borderRadius: 4,
      border: { width: 1, style: 'solid', color: '#d1d5db' }
    }
  },
  { 
    type: 'checkbox', 
    name: 'Checkbox', 
    icon: CheckSquare, 
    category: 'Form', 
    description: 'Checkbox input',
    defaultContent: { 
      label: 'Check this option',
      checked: false
    },
    defaultSettings: { 
      size: 16,
      color: '#3b82f6'
    }
  }
];

const MediaElements = [
  { 
    type: 'video', 
    name: 'Video', 
    icon: Video, 
    category: 'Media', 
    description: 'Video player',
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
    type: 'audio', 
    name: 'Audio', 
    icon: Volume2, 
    category: 'Media', 
    description: 'Audio player',
    defaultContent: { 
      src: '', 
      autoplay: false,
      controls: true
    },
    defaultSettings: { 
      width: '100%',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  }
];

const SocialElements = [
  { 
    type: 'social-share', 
    name: 'Social Share', 
    icon: Share2, 
    category: 'Social', 
    description: 'Social media share buttons',
    defaultContent: { 
      platforms: ['facebook', 'twitter', 'linkedin'],
      text: 'Share this page'
    },
    defaultSettings: { 
      size: 'medium',
      style: 'rounded',
      color: '#3b82f6'
    }
  },
  { 
    type: 'social-feed', 
    name: 'Social Feed', 
    icon: Rss, 
    category: 'Social', 
    description: 'Social media feed',
    defaultContent: { 
      platform: 'twitter',
      username: '',
      count: 5
    },
    defaultSettings: { 
      height: 400,
      backgroundColor: '#f9fafb',
      borderRadius: 8
    }
  }
];

const SectionElements = [
  {
    type: 'header-simple',
    name: 'Simple Header',
    icon: Layout,
    category: 'Sections',
    description: 'Basic header with logo and navigation',
    defaultContent: {},
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 16, right: 24, bottom: 16, left: 24 },
      borderBottom: '1px solid #e5e7eb'
    }
  },
  {
    type: 'header-centered',
    name: 'Centered Header',
    icon: Layout,
    category: 'Sections',
    description: 'Header with centered logo and navigation',
    defaultContent: {},
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 20, right: 24, bottom: 20, left: 24 },
      textAlign: 'center'
    }
  },
  {
    type: 'footer-simple',
    name: 'Simple Footer',
    icon: Layout,
    category: 'Sections',
    description: 'Basic footer with links and copyright',
    defaultContent: {},
    defaultSettings: {
      backgroundColor: '#f9fafb',
      padding: { top: 24, right: 24, bottom: 24, left: 24 },
      borderTop: '1px solid #e5e7eb'
    }
  },
  {
    type: 'footer-complex',
    name: 'Complex Footer',
    icon: Layout,
    category: 'Sections',
    description: 'Footer with multiple columns and social links',
    defaultContent: {},
    defaultSettings: {
      backgroundColor: '#1f2937',
      color: '#ffffff',
      padding: { top: 32, right: 24, bottom: 32, left: 24 }
    }
  }
];

interface ElementsPanelProps {
  onElementSelect: (element: any) => void;
  width?: number;
  onWidthChange?: (width: number) => void;
}

export default function ElementsPanel({ 
  onElementSelect, 
  width = 280,
  onWidthChange 
}: ElementsPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedGroups, setExpandedGroups] = useState({
    sections: true,
    basic: true,
    layout: true,
    form: true,
    media: true,
    social: true
  });

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [group]: !prev[group as keyof typeof prev]
    }));
  };

  const filteredElements = {
    sections: SectionElements.filter((element: any) => 
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    basic: BasicElements.filter((element: any) => 
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    layout: LayoutElements.filter((element: any) => 
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    form: FormElements.filter((element: any) => 
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    media: MediaElements.filter((element: any) => 
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    ),
    social: SocialElements.filter((element: any) => 
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    )
  };

  const renderElementGroup = (title: string, elements: any[], groupKey: string) => {
    if (elements.length === 0) return null;

    return (
      <div className="element-group mb-2">
        <button
          onClick={() => toggleGroup(groupKey)}
          className="group-header w-full flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-800 hover:bg-gray-100 dark:hover:bg-neutral-700 transition-colors rounded"
        >
          <h3 className="text-xs font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>
          {expandedGroups[groupKey as keyof typeof expandedGroups] ? (
            <ChevronDown className="h-3 w-3 text-gray-500" />
          ) : (
            <ChevronRight className="h-3 w-3 text-gray-500" />
          )}
        </button>
        
        {expandedGroups[groupKey as keyof typeof expandedGroups] && (
          <div className="element-grid px-3 pb-2 pt-1 bg-white dark:bg-neutral-900">
            <div className="grid grid-cols-2 gap-1">
              {elements.map((element) => (
                <div
                  key={element.type}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/json', JSON.stringify({
                      type: 'element',
                      elementType: element.type,
                      defaultContent: element.defaultContent,
                      defaultSettings: element.defaultSettings
                    }));
                  }}
                  onClick={() => onElementSelect(element)}
                  className="element-item p-2 border border-gray-200 dark:border-neutral-700 rounded hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-sm cursor-pointer transition-all duration-200 bg-white dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                >
                  <div className="flex items-center space-x-1">
                    <div className="element-icon p-1 bg-gray-100 dark:bg-neutral-700 rounded">
                      <element.icon className="h-3 w-3 text-gray-600 dark:text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-medium text-gray-900 dark:text-white truncate">
                        {element.name}
                      </h4>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside 
      className="h-full bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-neutral-800 shadow-lg flex flex-col overflow-y-auto relative"
      style={{ width }}
    >
      {/* Resizer */}
      {onWidthChange && (
        <Resizer
          position="right"
          onResize={onWidthChange}
          minWidth={200}
          maxWidth={400}
          defaultWidth={width}
          storageKey="page-builder-left-sidebar-width"
        />
      )}

      {/* Header */}
      <div className="panel-header p-3 border-b border-gray-200 dark:border-neutral-700">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
          Elements
        </h2>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search elements..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-7 pr-3 py-1.5 text-xs border border-gray-300 dark:border-neutral-600 rounded bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Elements Content */}
      <div className="elements-content flex-1 overflow-y-auto p-3">
        {searchTerm && (
          <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded text-xs">
            <p className="text-blue-700 dark:text-blue-300">
              {Object.values(filteredElements).flat().length} results for "{searchTerm}"
            </p>
          </div>
        )}

        {/* Sections */}
        {renderElementGroup('Sections', filteredElements.sections, 'sections')}
        
        {/* Basic Elements */}
        {renderElementGroup('Basic Elements', filteredElements.basic, 'basic')}
        
        {/* Layout Elements */}
        {renderElementGroup('Layout Elements', filteredElements.layout, 'layout')}
        
        {/* Form Elements */}
        {renderElementGroup('Form Elements', filteredElements.form, 'form')}
        
        {/* Media Elements */}
        {renderElementGroup('Media Elements', filteredElements.media, 'media')}
        
        {/* Social Elements */}
        {renderElementGroup('Social Elements', filteredElements.social, 'social')}

        {/* No Results */}
        {searchTerm && Object.values(filteredElements).flat().length === 0 && (
          <div className="text-center py-6">
            <div className="w-8 h-8 bg-gray-100 dark:bg-neutral-700 rounded-full flex items-center justify-center mx-auto mb-2">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              No elements found for "{searchTerm}"
            </p>
            <button
              onClick={() => setSearchTerm('')}
              className="mt-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Clear search
            </button>
          </div>
        )}
      </div>
    </aside>
  );
} 