import React, { useState } from 'react';
import { Search, ChevronDown, ChevronRight, Type, Image, Video, MousePointer, Link, Minus, Square, Grid, Columns, FileText, CheckSquare, Volume2, Share2, Rss, Layout, Home, BookOpen, Users, Mail, Phone, MapPin } from 'lucide-react';
import Resizer from '../Resizer';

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

// Pre-built sections
const PreBuiltSections = [
  {
    type: 'header',
    name: 'Header',
    icon: Layout,
    category: 'Sections',
    description: 'Website header with navigation',
    isSpecial: true, // Special handling for header/footer
    defaultContent: {
      logo: 'Your Logo',
      menuItems: ['Home', 'About', 'Services', 'Contact']
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 16, bottom: 16, left: 0, right: 0 },
      border: { width: 0, style: 'solid', color: '#e5e7eb' }
    },
    children: [
      {
        id: 'header_container',
        type: 'element',
        elementType: 'container',
        content: {},
        settings: {
          maxWidth: '1200px',
          margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
          padding: { top: 0, bottom: 0, left: 16, right: 16 }
        },
        children: [
          {
            id: 'header_content',
            type: 'element',
            elementType: 'grid',
            content: {},
            settings: {
              gridTemplateColumns: '1fr auto',
              gap: 20,
              alignItems: 'center'
            },
            children: [
              {
                id: 'logo',
                type: 'element',
                elementType: 'heading',
                content: { text: 'Your Logo', level: 'h1' },
                settings: {
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                  color: '#000000',
                  margin: { top: 0, bottom: 0, left: 0, right: 0 }
                },
                children: [],
                isVisible: true,
                isSelected: false
              },
              {
                id: 'nav_menu',
                type: 'element',
                elementType: 'container',
                content: {},
                settings: {
                  display: 'flex',
                  gap: 24,
                  alignItems: 'center'
                },
                children: [
                  {
                    id: 'nav_item_1',
                    type: 'element',
                    elementType: 'text',
                    content: { text: 'Home' },
                    settings: {
                      color: '#374151',
                      fontWeight: 'medium',
                      cursor: 'pointer'
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'nav_item_2',
                    type: 'element',
                    elementType: 'text',
                    content: { text: 'About' },
                    settings: {
                      color: '#374151',
                      fontWeight: 'medium',
                      cursor: 'pointer'
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'nav_item_3',
                    type: 'element',
                    elementType: 'text',
                    content: { text: 'Services' },
                    settings: {
                      color: '#374151',
                      fontWeight: 'medium',
                      cursor: 'pointer'
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'nav_item_4',
                    type: 'element',
                    elementType: 'text',
                    content: { text: 'Contact' },
                    settings: {
                      color: '#374151',
                      fontWeight: 'medium',
                      cursor: 'pointer'
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  }
                ],
                isVisible: true,
                isSelected: false
              }
            ],
            isVisible: true,
            isSelected: false
          }
        ],
        isVisible: true,
        isSelected: false
      }
    ]
  },
  {
    type: 'hero',
    name: 'Hero Section',
    icon: Home,
    category: 'Sections',
    description: 'Hero section with call-to-action',
    isSpecial: false,
    defaultContent: {
      title: 'Welcome to Our Website',
      subtitle: 'We provide amazing solutions for your business',
      ctaText: 'Get Started'
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      padding: { top: 80, bottom: 80, left: 0, right: 0 },
      textAlign: 'center'
    },
    children: [
      {
        id: 'hero_container',
        type: 'element',
        elementType: 'container',
        content: {},
        settings: {
          maxWidth: '800px',
          margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
          padding: { top: 0, bottom: 0, left: 16, right: 16 }
        },
        children: [
          {
            id: 'hero_title',
            type: 'element',
            elementType: 'heading',
            content: { text: 'Welcome to Our Website', level: 'h1' },
            settings: {
              fontSize: '3rem',
              fontWeight: 'bold',
              color: '#1f2937',
              margin: { top: 0, bottom: 16, left: 0, right: 0 }
            },
            children: [],
            isVisible: true,
            isSelected: false
          },
          {
            id: 'hero_subtitle',
            type: 'element',
            elementType: 'text',
            content: { text: 'We provide amazing solutions for your business' },
            settings: {
              fontSize: '1.25rem',
              color: '#6b7280',
              margin: { top: 0, bottom: 32, left: 0, right: 0 }
            },
            children: [],
            isVisible: true,
            isSelected: false
          },
          {
            id: 'hero_cta',
            type: 'element',
            elementType: 'button',
            content: { text: 'Get Started' },
            settings: {
              backgroundColor: '#3b82f6',
              color: '#ffffff',
              padding: { top: 16, bottom: 16, left: 32, right: 32 },
              borderRadius: 8,
              fontSize: '1.125rem',
              fontWeight: 'medium'
            },
            children: [],
            isVisible: true,
            isSelected: false
          }
        ],
        isVisible: true,
        isSelected: false
      }
    ]
  },
  {
    type: 'blog_section',
    name: 'Blog Section',
    icon: BookOpen,
    category: 'Sections',
    description: 'Blog posts grid section',
    isSpecial: false,
    defaultContent: {
      title: 'Latest Blog Posts',
      subtitle: 'Stay updated with our latest articles'
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 80, bottom: 80, left: 0, right: 0 }
    },
    children: [
      {
        id: 'blog_container',
        type: 'element',
        elementType: 'container',
        content: {},
        settings: {
          maxWidth: '1200px',
          margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
          padding: { top: 0, bottom: 0, left: 16, right: 16 }
        },
        children: [
          {
            id: 'blog_header',
            type: 'element',
            elementType: 'container',
            content: {},
            settings: {
              textAlign: 'center',
              margin: { top: 0, bottom: 48, left: 0, right: 0 }
            },
            children: [
              {
                id: 'blog_title',
                type: 'element',
                elementType: 'heading',
                content: { text: 'Latest Blog Posts', level: 'h2' },
                settings: {
                  fontSize: '2.5rem',
                  fontWeight: 'bold',
                  color: '#1f2937',
                  margin: { top: 0, bottom: 16, left: 0, right: 0 }
                },
                children: [],
                isVisible: true,
                isSelected: false
              },
              {
                id: 'blog_subtitle',
                type: 'element',
                elementType: 'text',
                content: { text: 'Stay updated with our latest articles' },
                settings: {
                  fontSize: '1.125rem',
                  color: '#6b7280'
                },
                children: [],
                isVisible: true,
                isSelected: false
              }
            ],
            isVisible: true,
            isSelected: false
          },
          {
            id: 'blog_grid',
            type: 'element',
            elementType: 'grid',
            content: {},
            settings: {
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 32
            },
            children: [
              {
                id: 'blog_post_1',
                type: 'element',
                elementType: 'container',
                content: {},
                settings: {
                  backgroundColor: '#ffffff',
                  borderRadius: 8,
                  border: { width: 1, style: 'solid', color: '#e5e7eb' },
                  padding: { top: 24, bottom: 24, left: 24, right: 24 }
                },
                children: [
                  {
                    id: 'post_image_1',
                    type: 'element',
                    elementType: 'image',
                    content: { src: '', alt: 'Blog post image' },
                    settings: {
                      width: '100%',
                      height: '200px',
                      backgroundColor: '#f3f4f6',
                      borderRadius: 4,
                      margin: { top: 0, bottom: 16, left: 0, right: 0 }
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'post_title_1',
                    type: 'element',
                    elementType: 'heading',
                    content: { text: 'Blog Post Title', level: 'h3' },
                    settings: {
                      fontSize: '1.25rem',
                      fontWeight: 'bold',
                      color: '#1f2937',
                      margin: { top: 0, bottom: 8, left: 0, right: 0 }
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'post_excerpt_1',
                    type: 'element',
                    elementType: 'text',
                    content: { text: 'This is a brief excerpt of the blog post content...' },
                    settings: {
                      color: '#6b7280',
                      margin: { top: 0, bottom: 16, left: 0, right: 0 }
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'read_more_1',
                    type: 'element',
                    elementType: 'button',
                    content: { text: 'Read More' },
                    settings: {
                      backgroundColor: 'transparent',
                      color: '#3b82f6',
                      padding: { top: 8, bottom: 8, left: 0, right: 0 },
                      border: { width: 0, style: 'solid', color: 'transparent' },
                      fontSize: '0.875rem',
                      fontWeight: 'medium'
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  }
                ],
                isVisible: true,
                isSelected: false
              }
            ],
            isVisible: true,
            isSelected: false
          }
        ],
        isVisible: true,
        isSelected: false
      }
    ]
  },
  {
    type: 'footer',
    name: 'Footer',
    icon: Layout,
    category: 'Sections',
    description: 'Website footer with links',
    isSpecial: true, // Special handling for header/footer
    defaultContent: {
      copyright: '© 2024 Your Company. All rights reserved.'
    },
    defaultSettings: {
      backgroundColor: '#1f2937',
      padding: { top: 48, bottom: 48, left: 0, right: 0 },
      color: '#ffffff'
    },
    children: [
      {
        id: 'footer_container',
        type: 'element',
        elementType: 'container',
        content: {},
        settings: {
          maxWidth: '1200px',
          margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
          padding: { top: 0, bottom: 0, left: 16, right: 16 }
        },
        children: [
          {
            id: 'footer_content',
            type: 'element',
            elementType: 'grid',
            content: {},
            settings: {
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 32
            },
            children: [
              {
                id: 'footer_col_1',
                type: 'element',
                elementType: 'container',
                content: {},
                settings: {},
                children: [
                  {
                    id: 'footer_logo',
                    type: 'element',
                    elementType: 'heading',
                    content: { text: 'Your Logo', level: 'h3' },
                    settings: {
                      fontSize: '1.5rem',
                      fontWeight: 'bold',
                      color: '#ffffff',
                      margin: { top: 0, bottom: 16, left: 0, right: 0 }
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'footer_description',
                    type: 'element',
                    elementType: 'text',
                    content: { text: 'Your company description goes here.' },
                    settings: {
                      color: '#9ca3af',
                      lineHeight: 1.6
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  }
                ],
                isVisible: true,
                isSelected: false
              },
              {
                id: 'footer_col_2',
                type: 'element',
                elementType: 'container',
                content: {},
                settings: {},
                children: [
                  {
                    id: 'footer_links_title',
                    type: 'element',
                    elementType: 'heading',
                    content: { text: 'Quick Links', level: 'h4' },
                    settings: {
                      fontSize: '1.125rem',
                      fontWeight: 'bold',
                      color: '#ffffff',
                      margin: { top: 0, bottom: 16, left: 0, right: 0 }
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'footer_links',
                    type: 'element',
                    elementType: 'container',
                    content: {},
                    settings: {
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    },
                    children: [
                      {
                        id: 'footer_link_1',
                        type: 'element',
                        elementType: 'text',
                        content: { text: 'About Us' },
                        settings: {
                          color: '#9ca3af',
                          cursor: 'pointer'
                        },
                        children: [],
                        isVisible: true,
                        isSelected: false
                      },
                      {
                        id: 'footer_link_2',
                        type: 'element',
                        elementType: 'text',
                        content: { text: 'Services' },
                        settings: {
                          color: '#9ca3af',
                          cursor: 'pointer'
                        },
                        children: [],
                        isVisible: true,
                        isSelected: false
                      },
                      {
                        id: 'footer_link_3',
                        type: 'element',
                        elementType: 'text',
                        content: { text: 'Contact' },
                        settings: {
                          color: '#9ca3af',
                          cursor: 'pointer'
                        },
                        children: [],
                        isVisible: true,
                        isSelected: false
                      }
                    ],
                    isVisible: true,
                    isSelected: false
                  }
                ],
                isVisible: true,
                isSelected: false
              }
            ],
            isVisible: true,
            isSelected: false
          },
          {
            id: 'footer_copyright',
            type: 'element',
            elementType: 'container',
            content: {},
            settings: {
              borderTop: { width: 1, style: 'solid', color: '#374151' },
              margin: { top: 32, bottom: 0, left: 0, right: 0 },
              padding: { top: 24, bottom: 0, left: 0, right: 0 },
              textAlign: 'center'
            },
            children: [
              {
                id: 'copyright_text',
                type: 'element',
                elementType: 'text',
                content: { text: '© 2024 Your Company. All rights reserved.' },
                settings: {
                  color: '#9ca3af',
                  fontSize: '0.875rem'
                },
                children: [],
                isVisible: true,
                isSelected: false
              }
            ],
            isVisible: true,
            isSelected: false
          }
        ],
        isVisible: true,
        isSelected: false
      }
    ]
  }
];

const FormElements = [
  { 
    type: 'input', 
    name: 'Input', 
    icon: FileText, 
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

interface ElementsPanelProps {
  onElementSelect: (element: any) => void;
  onSectionAdd?: (section: any) => void;
  width?: number;
  onWidthChange?: (width: number) => void;
}

export default function ElementsPanel({ 
  onElementSelect, 
  onSectionAdd,
  width = 320,
  onWidthChange 
}: ElementsPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'Sections': true,
    'Layout': true,
    'Basic': true,
    'Form': true,
    'Media': true,
    'Social': true
  });

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [group]: !prev[group]
    }));
  };

  const handleElementDragStart = (e: React.DragEvent, element: any) => {
    e.dataTransfer.setData('application/json', JSON.stringify({
      type: 'element',
      elementType: element.type,
      defaultContent: element.defaultContent,
      defaultSettings: element.defaultSettings
    }));
  };

  const handleSectionClick = (section: any) => {
    console.log('Section clicked:', section);
    if (!section) {
      console.warn('handleSectionClick called with null or undefined section');
      return;
    }

    if (onSectionAdd) {
      console.log('Calling onSectionAdd with section:', section);
      onSectionAdd(section);
    } else {
      console.warn('onSectionAdd is not available');
    }
  };

  const renderElementGroup = (title: string, elements: any[], groupKey: string) => {
    const filteredElements = elements.filter(element =>
      element.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (filteredElements.length === 0) return null;

    return (
      <div key={groupKey} className="element-group">
        <button
          onClick={() => toggleGroup(groupKey)}
          className="group-header w-full flex items-center justify-between p-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
        >
          <span>{title}</span>
          {expandedGroups[groupKey] ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        
        {expandedGroups[groupKey] && (
          <div className="group-content space-y-1 p-2">
            {filteredElements.map((element, index) => (
              <div
                key={`${groupKey}-${index}`}
                className={`element-item p-3 rounded-lg border cursor-pointer transition-all ${
                  element.isSpecial 
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/30' 
                    : 'bg-white dark:bg-neutral-800 border-gray-200 dark:border-neutral-600 hover:bg-gray-50 dark:hover:bg-neutral-700'
                }`}
                draggable={!element.isSpecial}
                onDragStart={(e) => !element.isSpecial && handleElementDragStart(e, element)}
                onClick={() => element.isSpecial ? handleSectionClick(element) : onElementSelect(element)}
                title={element.description}
              >
                <div className="flex items-center space-x-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                    element.isSpecial 
                      ? 'bg-blue-100 dark:bg-blue-800 text-blue-600 dark:text-blue-400' 
                      : 'bg-gray-100 dark:bg-neutral-700 text-gray-600 dark:text-gray-400'
                  }`}>
                    <element.icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {element.name}
                      </h4>
                      {element.isSpecial && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                          Section
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                      {element.description}
                    </p>
                  </div>
                  {element.isSpecial && (
                    <div className="flex-shrink-0">
                      <button className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-xs font-medium">
                        Add
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const allGroups = [
    // { title: 'Sections', elements: PreBuiltSections, key: 'Sections' },
    { title: 'Layout', elements: LayoutElements, key: 'Layout' },
    { title: 'Basic', elements: BasicElements, key: 'Basic' },
    { title: 'Form', elements: FormElements, key: 'Form' },
    { title: 'Media', elements: MediaElements, key: 'Media' },
    { title: 'Social', elements: SocialElements, key: 'Social' }
  ];

  return (
    <div className="elements-panel bg-white dark:bg-neutral-800 border-r border-gray-200 dark:border-neutral-700 flex flex-col" style={{ width }}>
      {onWidthChange && <Resizer onResize={onWidthChange} position="right" />}
      
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
          Elements
        </h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search elements..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Elements List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2 space-y-2">
          {allGroups.map(group => renderElementGroup(group.title, group.elements, group.key))}
        </div>
      </div>
    </div>
  );
} 