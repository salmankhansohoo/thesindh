import React from 'react';
import {
  Type,
  Image,
  Video,
  MousePointer,
  Link,
  Minus,
  Star,
  MapPin,
  Code,
  Hash,
  Bookmark,
  AlignLeft,
  User,
  Zap
} from 'lucide-react';

export interface ComponentElement {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  category: string;
  description: string;
  isPro?: boolean;
  isStructural?: boolean;
  defaultContent: Record<string, unknown>;
  defaultSettings: Record<string, unknown>;
}

export const basicComponents: ComponentElement[] = [
  {
    id: 'heading',
    name: 'Heading',
    icon: Type,
    category: 'Basic Elements',
    description: 'Add headings (H1-H6) with custom styling',
    isStructural: false,
    defaultContent: {
      text: 'Your Heading Here',
      level: 'h2',
      link: '',
      htmlTag: 'h2'
    },
    defaultSettings: {
      fontSize: '2rem',
      fontWeight: 'bold',
      textAlign: 'left',
      color: '#000000',
      margin: { top: 0, bottom: 16, left: 0, right: 0 },
      textShadow: 'none',
      textStroke: { width: 0, color: '#000000' },
      animation: 'none',
      typography: {
        fontFamily: 'inherit',
        fontSize: '2rem',
        fontWeight: 'bold',
        letterSpacing: '0px',
        lineHeight: '1.2',
        textTransform: 'none',
        textDecoration: 'none'
      }
    }
  },
  {
    id: 'text',
    name: 'Text Editor',
    icon: AlignLeft,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add rich text with WYSIWYG editor',
    defaultContent: {
      text: '<p>Your paragraph text goes here...</p>',
      isRichText: true
    },
    defaultSettings: {
      fontSize: '1rem',
      fontWeight: 'normal',
      textAlign: 'left',
      color: '#333333',
      lineHeight: 1.6,
      margin: { top: 0, bottom: 16, left: 0, right: 0 },
      typography: {
        fontFamily: 'inherit',
        fontSize: '1rem',
        fontWeight: 'normal',
        letterSpacing: '0px',
        lineHeight: '1.6',
        textTransform: 'none'
      },
      dropCap: {
        enabled: false,
        lines: 3,
        color: '#000000',
        fontSize: '3rem'
      }
    }
  },
  {
    id: 'button',
    name: 'Button',
    icon: MousePointer,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add clickable buttons with various styles',
    defaultContent: {
      text: 'Click Me',
      url: '',
      target: '_self',
      icon: '',
      iconPosition: 'left',
      size: 'medium'
    },
    defaultSettings: {
      backgroundColor: '#3b82f6',
      color: '#ffffff',
      padding: { top: 12, bottom: 12, left: 24, right: 24 },
      borderRadius: 6,
      fontSize: '1rem',
      fontWeight: 'medium',
      border: { width: 0, style: 'solid', color: 'transparent' },
      width: 'auto',
      align: 'left',
      hover: {
        backgroundColor: '#2563eb',
        color: '#ffffff',
        transform: 'scale(1.05)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
      },
      animation: 'none',
      boxShadow: 'none'
    }
  },
  {
    id: 'image',
    name: 'Image',
    icon: Image,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add images with advanced options',
    defaultContent: {
      src: '',
      alt: 'Image description',
      width: 'auto',
      height: 'auto',
      link: '',
      linkTarget: '_self',
      caption: '',
      showCaption: false
    },
    defaultSettings: {
      borderRadius: 0,
      objectFit: 'cover',
      margin: { top: 0, bottom: 16, left: 0, right: 0 },
      opacity: 1,
      filter: {
        brightness: 100,
        contrast: 100,
        saturation: 100,
        blur: 0,
        hue: 0
      },
      hover: {
        transform: 'none',
        filter: {}
      },
      overlay: {
        enabled: false,
        color: 'rgba(0,0,0,0.5)',
        blend: 'normal'
      }
    }
  },
  {
    id: 'video',
    name: 'Video',
    icon: Video,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Embed videos from YouTube, Vimeo or upload',
    defaultContent: {
      type: 'youtube', // youtube, vimeo, hosted
      url: '',
      videoFile: '',
      poster: '',
      autoplay: false,
      muted: false,
      loop: false,
      controls: true,
      aspectRatio: '16:9'
    },
    defaultSettings: {
      borderRadius: 0,
      margin: { top: 0, bottom: 16, left: 0, right: 0 },
      overlay: {
        enabled: false,
        icon: 'play',
        iconSize: '4rem',
        iconColor: '#ffffff',
        backgroundColor: 'rgba(0,0,0,0.5)'
      }
    }
  },
  {
    id: 'spacer',
    name: 'Spacer',
    icon: Minus,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add vertical spacing between elements',
    defaultContent: {
      height: 50,
      responsive: {
        desktop: 50,
        tablet: 40,
        mobile: 30
      }
    },
    defaultSettings: {
      height: 50,
      backgroundColor: 'transparent'
    }
  },
  {
    id: 'divider',
    name: 'Divider',
    icon: Minus,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add styled horizontal dividers',
    defaultContent: {
      style: 'solid',
      width: 100,
      alignment: 'center'
    },
    defaultSettings: {
      height: 1,
      backgroundColor: '#e5e7eb',
      margin: { top: 16, bottom: 16, left: 0, right: 0 },
      style: 'solid',
      width: '100%',
      gap: 0,
      pattern: 'line' // line, dots, zigzag
    }
  },
  {
    id: 'icon',
    name: 'Icon',
    icon: Star,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add icons with customizable styles',
    defaultContent: {
      icon: 'star',
      link: '',
      linkTarget: '_self',
      view: 'default' // default, stacked, framed
    },
    defaultSettings: {
      size: '2rem',
      color: '#3b82f6',
      align: 'left',
      rotate: 0,
      hover: {
        color: '#2563eb',
        transform: 'scale(1.1)'
      },
      animation: 'none'
    }
  },
  {
    id: 'icon-list',
    name: 'Icon List',
    icon: Type,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Create lists with custom icons',
    defaultContent: {
      items: [
        { text: 'List item 1', icon: 'check', link: '' },
        { text: 'List item 2', icon: 'check', link: '' },
        { text: 'List item 3', icon: 'check', link: '' }
      ]
    },
    defaultSettings: {
      spacing: 8,
      iconColor: '#3b82f6',
      iconSize: '1rem',
      textColor: '#333333',
      fontSize: '1rem',
      align: 'left'
    }
  },
  {
    id: 'counter',
    name: 'Counter',
    icon: Hash,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Animated number counter',
    defaultContent: {
      startNumber: 0,
      endNumber: 100,
      prefix: '',
      suffix: '',
      duration: 2000,
      title: 'Counter Title',
      separator: ','
    },
    defaultSettings: {
      numberColor: '#3b82f6',
      numberSize: '3rem',
      numberWeight: 'bold',
      titleColor: '#333333',
      titleSize: '1rem',
      align: 'center'
    }
  },
  {
    id: 'progress-bar',
    name: 'Progress Bar',
    icon: Minus,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Animated progress bars',
    defaultContent: {
      percentage: 75,
      title: 'Progress Title',
      displayPercentage: true,
      animateOnView: true
    },
    defaultSettings: {
      height: 10,
      backgroundColor: '#e5e7eb',
      fillColor: '#3b82f6',
      borderRadius: 5,
      titleColor: '#333333',
      titleSize: '1rem',
      percentageColor: '#333333'
    }
  },
  {
    id: 'testimonial',
    name: 'Testimonial',
    icon: User,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Customer testimonials and reviews',
    defaultContent: {
      content: 'This is an amazing product! I highly recommend it to everyone.',
      authorName: 'John Doe',
      authorTitle: 'CEO, Company',
      authorImage: '',
      rating: 5,
      showRating: true,
      layout: 'classic' // classic, bubble, card
    },
    defaultSettings: {
      textAlign: 'left',
      contentColor: '#333333',
      contentSize: '1rem',
      authorColor: '#666666',
      authorSize: '0.9rem',
      ratingColor: '#fbbf24',
      imageSize: '4rem',
      imageBorderRadius: '50%'
    }
  },
  {
    id: 'alert',
    name: 'Alert',
    icon: Zap,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Alert boxes with different styles',
    defaultContent: {
      message: 'This is an alert message.',
      type: 'info', // info, success, warning, error
      dismissible: true,
      showIcon: true
    },
    defaultSettings: {
      backgroundColor: '#dbeafe',
      textColor: '#1e40af',
      borderColor: '#3b82f6',
      borderWidth: 1,
      borderRadius: 6,
      padding: { top: 12, bottom: 12, left: 16, right: 16 }
    }
  },
  {
    id: 'google-maps',
    name: 'Google Maps',
    icon: MapPin,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Embed Google Maps',
    defaultContent: {
      address: '',
      lat: 0,
      lng: 0,
      zoom: 14,
      height: 300,
      markerTitle: '',
      showMarker: true
    },
    defaultSettings: {
      borderRadius: 0,
      margin: { top: 0, bottom: 16, left: 0, right: 0 },
      filter: 'none' // none, grayscale, sepia
    }
  },
  {
    id: 'html',
    name: 'HTML',
    icon: Code,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add custom HTML code',
    defaultContent: {
      htmlCode: '<div>Your HTML code here</div>'
    },
    defaultSettings: {
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  {
    id: 'shortcode',
    name: 'Shortcode',
    icon: Bookmark,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Add WordPress shortcodes',
    defaultContent: {
      shortcode: '[your_shortcode]'
    },
    defaultSettings: {
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  {
    id: 'menu-anchor',
    name: 'Menu Anchor',
    icon: Link,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Create anchor points for navigation',
    defaultContent: {
      anchorId: 'section-anchor'
    },
    defaultSettings: {
      margin: { top: 0, bottom: 0, left: 0, right: 0 }
    }
  },
  {
    id: 'read-more',
    name: 'Read More',
    icon: AlignLeft,
    category: 'Basic Elements',
    isStructural: false,
    description: 'Expandable content with read more',
    defaultContent: {
      shortContent: 'This is the preview content...',
      fullContent: 'This is the full content that will be shown when expanded.',
      linkText: 'Read More',
      collapseLinkText: 'Read Less'
    },
    defaultSettings: {
      textColor: '#333333',
      linkColor: '#3b82f6',
      fontSize: '1rem',
      lineHeight: 1.6
    }
  }
];
