import {
  Layout,
  Navigation,
  FileText,
  Search,
  Archive,
  Tag,
  Calendar,
  User,
  MessageSquare,
  Rss,
  ChevronDown,
  Grid,
  List,
  Image,
  Share2,
  Eye,
  Clock,
  Bookmark,
  ArrowRight
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const themeComponents: ComponentElement[] = [
  {
    id: 'site-logo',
    name: 'Site Logo',
    icon: Image,
    category: 'Theme',
    description: 'Site logo with link to homepage',
    defaultContent: {
      logoType: 'image', // image, text, both
      logoImage: '',
      logoText: 'Site Name',
      logoUrl: '/',
      showTagline: false,
      tagline: 'Site Tagline',
      mobileDisplay: 'logo' // logo, text, both, hide
    },
    defaultSettings: {
      logoWidth: 'auto',
      logoHeight: '40px',
      textSize: '1.5rem',
      textColor: '#333333',
      textWeight: 'bold',
      taglineSize: '0.875rem',
      taglineColor: '#666666',
      alignment: 'left',
      spacing: '0.5rem'
    }
  },
  {
    id: 'nav-menu',
    name: 'Nav Menu',
    icon: Navigation,
    category: 'Theme',
    description: 'Navigation menu',
    defaultContent: {
      menuLocation: 'primary',
      layout: 'horizontal', // horizontal, vertical, dropdown
      showArrows: true,
      mobileBreakpoint: 768,
      mobileMenu: 'hamburger', // hamburger, slide, overlay
      depth: 3,
      showIcons: false,
      showDescriptions: false
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      textColor: '#333333',
      hoverColor: '#3b82f6',
      activeColor: '#3b82f6',
      fontSize: '1rem',
      fontWeight: 'medium',
      padding: '1rem 0',
      itemSpacing: '1rem',
      dropdownBackground: '#ffffff',
      dropdownShadow: '0 4px 6px rgba(0,0,0,0.1)'
    }
  },
  {
    id: 'search-bar',
    name: 'Search Bar',
    icon: Search,
    category: 'Theme',
    description: 'Site search functionality',
    defaultContent: {
      placeholder: 'Search...',
      showButton: true,
      buttonText: 'Search',
      showIcon: true,
      ajax: true,
      showSuggestions: true,
      showCategories: false,
      searchIn: ['posts', 'pages'],
      minChars: 3
    },
    defaultSettings: {
      width: '300px',
      backgroundColor: '#ffffff',
      textColor: '#333333',
      borderColor: '#d1d5db',
      borderRadius: '6px',
      padding: '0.5rem 1rem',
      buttonBackground: '#3b82f6',
      buttonColor: '#ffffff',
      iconColor: '#666666'
    }
  },
  {
    id: 'breadcrumbs',
    name: 'Breadcrumbs',
    icon: Navigation,
    category: 'Theme',
    description: 'Navigation breadcrumbs',
    defaultContent: {
      showHome: true,
      homeText: 'Home',
      separator: '/',
      showCurrent: true,
      maxDepth: 0, // 0 = unlimited
      schema: true
    },
    defaultSettings: {
      fontSize: '0.875rem',
      textColor: '#666666',
      linkColor: '#3b82f6',
      activeColor: '#333333',
      separatorColor: '#999999',
      spacing: '0.5rem'
    }
  },
  {
    id: 'page-title',
    name: 'Page Title',
    icon: FileText,
    category: 'Theme',
    description: 'Dynamic page title',
    defaultContent: {
      showTitle: true,
      showSubtitle: false,
      titleTag: 'h1',
      showBreadcrumbs: false,
      showMeta: false,
      metaItems: ['date', 'author', 'comments']
    },
    defaultSettings: {
      titleSize: '2.5rem',
      titleColor: '#333333',
      titleWeight: 'bold',
      subtitleSize: '1.25rem',
      subtitleColor: '#666666',
      alignment: 'left',
      spacing: '1rem',
      backgroundColor: 'transparent',
      padding: '2rem 0'
    }
  },
  {
    id: 'post-title',
    name: 'Post Title',
    icon: FileText,
    category: 'Theme',
    description: 'Blog post title',
    defaultContent: {
      titleTag: 'h1',
      linkToPost: false,
      showMeta: true,
      metaPosition: 'below', // above, below, both
      metaItems: ['date', 'author', 'category', 'comments'],
      metaSeparator: '·'
    },
    defaultSettings: {
      titleSize: '2rem',
      titleColor: '#333333',
      titleWeight: 'bold',
      linkColor: '#3b82f6',
      metaSize: '0.875rem',
      metaColor: '#666666',
      spacing: '1rem',
      hoverEffect: 'none' // none, underline, color
    }
  },
  {
    id: 'post-content',
    name: 'Post Content',
    icon: FileText,
    category: 'Theme',
    description: 'Blog post content',
    defaultContent: {
      showExcerpt: false,
      excerptLength: 150,
      showReadMore: true,
      readMoreText: 'Read More',
      showFeaturedImage: true,
      imagePosition: 'above', // above, below, left, right, background
      showTags: true,
      showCategories: true
    },
    defaultSettings: {
      fontSize: '1rem',
      lineHeight: 1.6,
      textColor: '#333333',
      linkColor: '#3b82f6',
      imageWidth: '100%',
      imageHeight: 'auto',
      spacing: '1.5rem',
      readMoreColor: '#3b82f6',
      metaColor: '#666666'
    }
  },
  {
    id: 'post-meta',
    name: 'Post Meta',
    icon: Calendar,
    category: 'Theme',
    description: 'Post metadata information',
    defaultContent: {
      items: ['date', 'author', 'category', 'tags', 'comments'],
      layout: 'inline', // inline, stacked, grid
      showIcons: true,
      showLabels: false,
      separator: '·',
      dateFormat: 'M j, Y',
      showAvatar: false,
      avatarSize: '24px'
    },
    defaultSettings: {
      fontSize: '0.875rem',
      textColor: '#666666',
      linkColor: '#3b82f6',
      iconColor: '#999999',
      spacing: '0.5rem',
      itemSpacing: '1rem'
    }
  },
  {
    id: 'post-navigation',
    name: 'Post Navigation',
    icon: ArrowRight,
    category: 'Theme',
    description: 'Previous/next post navigation',
    defaultContent: {
      showPrevious: true,
      showNext: true,
      showThumbnails: true,
      showTitles: true,
      showExcerpts: false,
      inSameCategory: false,
      layout: 'side-by-side' // side-by-side, stacked
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      textColor: '#333333',
      linkColor: '#3b82f6',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      padding: '1rem',
      thumbnailSize: '60px',
      spacing: '1rem'
    }
  },
  {
    id: 'archive-title',
    name: 'Archive Title',
    icon: Archive,
    category: 'Theme',
    description: 'Archive page title',
    defaultContent: {
      showPrefix: true,
      showDescription: true,
      showCount: true,
      titleTag: 'h1',
      customTitle: '',
      customDescription: ''
    },
    defaultSettings: {
      titleSize: '2rem',
      titleColor: '#333333',
      titleWeight: 'bold',
      descriptionSize: '1rem',
      descriptionColor: '#666666',
      countSize: '0.875rem',
      countColor: '#999999',
      alignment: 'left',
      spacing: '1rem'
    }
  },
  {
    id: 'posts-grid',
    name: 'Posts Grid',
    icon: Grid,
    category: 'Theme',
    description: 'Blog posts grid layout',
    defaultContent: {
      columns: 3,
      postsPerPage: 9,
      showImage: true,
      showTitle: true,
      showExcerpt: true,
      showMeta: true,
      showReadMore: true,
      imageRatio: '16:9',
      excerptLength: 150,
      readMoreText: 'Read More'
    },
    defaultSettings: {
      columnGap: '2rem',
      rowGap: '2rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      cardPadding: '1rem',
      imageHeight: '200px',
      titleSize: '1.25rem',
      titleColor: '#333333',
      excerptColor: '#666666',
      metaColor: '#999999'
    }
  },
  {
    id: 'posts-list',
    name: 'Posts List',
    icon: List,
    category: 'Theme',
    description: 'Blog posts list layout',
    defaultContent: {
      layout: 'horizontal', // horizontal, vertical
      showImage: true,
      showTitle: true,
      showExcerpt: true,
      showMeta: true,
      showReadMore: true,
      imagePosition: 'left', // left, right, top
      excerptLength: 200,
      readMoreText: 'Continue Reading'
    },
    defaultSettings: {
      itemSpacing: '2rem',
      imageWidth: '200px',
      imageHeight: '150px',
      titleSize: '1.5rem',
      titleColor: '#333333',
      excerptColor: '#666666',
      excerptSize: '1rem',
      metaColor: '#999999',
      metaSize: '0.875rem',
      borderBottom: '1px solid #e5e7eb'
    }
  },
  {
    id: 'pagination',
    name: 'Pagination',
    icon: ChevronDown,
    category: 'Theme',
    description: 'Page navigation',
    defaultContent: {
      type: 'numbers', // numbers, load-more, infinite, prev-next
      showNumbers: true,
      showPrevNext: true,
      showFirstLast: false,
      midSize: 2,
      endSize: 1,
      prevText: 'Previous',
      nextText: 'Next',
      loadMoreText: 'Load More'
    },
    defaultSettings: {
      alignment: 'center',
      spacing: '0.5rem',
      backgroundColor: '#ffffff',
      textColor: '#333333',
      activeColor: '#3b82f6',
      activeBackground: '#3b82f6',
      activeTextColor: '#ffffff',
      borderColor: '#d1d5db',
      borderRadius: '4px',
      padding: '0.5rem 1rem'
    }
  },
  {
    id: 'sidebar',
    name: 'Sidebar',
    icon: Layout,
    category: 'Theme',
    description: 'Widget sidebar area',
    defaultContent: {
      sidebarId: 'primary',
      widgetSpacing: '2rem',
      showTitles: true,
      titleTag: 'h3'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      widgetBackground: '#ffffff',
      widgetBorder: '1px solid #e5e7eb',
      widgetBorderRadius: '8px',
      widgetPadding: '1.5rem',
      titleSize: '1.25rem',
      titleColor: '#333333',
      titleWeight: 'bold',
      textColor: '#666666'
    }
  },
  {
    id: 'author-archive',
    name: 'Author Archive',
    icon: User,
    category: 'Theme',
    description: 'Author page layout',
    defaultContent: {
      showAvatar: true,
      showBio: true,
      showSocialLinks: true,
      showPostCount: true,
      showContactForm: false,
      avatarSize: 'large',
      layout: 'header' // header, sidebar, card
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      textColor: '#333333',
      avatarSize: '120px',
      nameSize: '2rem',
      bioSize: '1rem',
      padding: '2rem',
      borderRadius: '8px',
      socialIconSize: '1.5rem'
    }
  },
  {
    id: 'category-archive',
    name: 'Category Archive',
    icon: Tag,
    category: 'Theme',
    description: 'Category page layout',
    defaultContent: {
      showDescription: true,
      showCount: true,
      showSubcategories: false,
      layout: 'grid', // grid, list
      subcategoryDisplay: 'cards' // cards, list, grid
    },
    defaultSettings: {
      headerBackground: '#f8fafc',
      headerPadding: '2rem',
      titleSize: '2rem',
      titleColor: '#333333',
      descriptionSize: '1rem',
      descriptionColor: '#666666',
      countColor: '#999999'
    }
  },
  {
    id: 'tag-cloud',
    name: 'Tag Cloud',
    icon: Tag,
    category: 'Theme',
    description: 'Tag cloud widget',
    defaultContent: {
      taxonomy: 'post_tag',
      number: 20,
      orderBy: 'count', // name, count, random
      order: 'desc',
      minFontSize: 12,
      maxFontSize: 24,
      unit: 'px',
      showCount: false
    },
    defaultSettings: {
      textColor: '#666666',
      linkColor: '#3b82f6',
      hoverColor: '#2563eb',
      spacing: '0.5rem',
      lineHeight: 1.8
    }
  },
  {
    id: 'comment-form',
    name: 'Comment Form',
    icon: MessageSquare,
    category: 'Theme',
    description: 'Comment submission form',
    defaultContent: {
      showNameEmail: true,
      showWebsite: false,
      showCookieConsent: true,
      requireLogin: false,
      moderateComments: true,
      allowMarkdown: false,
      placeholder: {
        name: 'Your Name',
        email: 'Your Email',
        website: 'Your Website',
        comment: 'Your Comment'
      }
    },
    defaultSettings: {
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      fieldBorderRadius: '4px',
      fieldPadding: '0.75rem',
      buttonBackground: '#3b82f6',
      buttonColor: '#ffffff',
      textColor: '#333333',
      labelColor: '#374151',
      spacing: '1rem'
    }
  },
  {
    id: 'comment-list',
    name: 'Comment List',
    icon: MessageSquare,
    category: 'Theme',
    description: 'Comments display',
    defaultContent: {
      showAvatars: true,
      showDates: true,
      showReplyLink: true,
      avatarSize: '48px',
      threaded: true,
      maxDepth: 5,
      dateFormat: 'M j, Y \\a\\t g:i a',
      paging: true,
      perPage: 50
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      padding: '1rem',
      margin: '1rem 0',
      authorColor: '#333333',
      dateColor: '#666666',
      contentColor: '#333333',
      replyColor: '#3b82f6',
      threadIndent: '2rem'
    }
  },
  {
    id: 'site-footer',
    name: 'Site Footer',
    icon: Layout,
    category: 'Theme',
    description: 'Site footer area',
    defaultContent: {
      columns: 4,
      showCopyright: true,
      copyrightText: '',
      showSocialLinks: true,
      showBackToTop: true,
      footerMenu: true
    },
    defaultSettings: {
      backgroundColor: '#1f2937',
      textColor: '#d1d5db',
      linkColor: '#3b82f6',
      borderTop: '1px solid #374151',
      padding: '3rem 0 1rem',
      columnGap: '2rem',
      rowGap: '2rem',
      copyrightSize: '0.875rem',
      copyrightColor: '#9ca3af'
    }
  },
  {
    id: 'featured-image',
    name: 'Featured Image',
    icon: Image,
    category: 'Theme',
    description: 'Post featured image',
    defaultContent: {
      showCaption: false,
      linkToPost: false,
      size: 'large',
      lazyLoad: true,
      placeholder: 'blur',
      overlay: false,
      overlayText: '',
      position: 'above' // above, below, background
    },
    defaultSettings: {
      width: '100%',
      height: 'auto',
      objectFit: 'cover',
      borderRadius: '0px',
      overlayColor: 'rgba(0,0,0,0.5)',
      overlayTextColor: '#ffffff',
      captionColor: '#666666',
      captionSize: '0.875rem'
    }
  },
  {
    id: 'related-posts',
    name: 'Related Posts',
    icon: Rss,
    category: 'Theme',
    description: 'Related posts section',
    defaultContent: {
      title: 'Related Posts',
      postsNumber: 3,
      columns: 3,
      relationType: 'category', // category, tags, author
      showImage: true,
      showDate: true,
      showExcerpt: false,
      imageSize: 'medium'
    },
    defaultSettings: {
      titleSize: '1.5rem',
      titleColor: '#333333',
      backgroundColor: '#f8fafc',
      padding: '2rem',
      borderRadius: '8px',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardPadding: '1rem',
      spacing: '1rem'
    }
  },
  {
    id: 'share-buttons',
    name: 'Share Buttons',
    icon: Share2,
    category: 'Theme',
    description: 'Social sharing buttons',
    defaultContent: {
      platforms: ['facebook', 'twitter', 'linkedin', 'pinterest', 'email'],
      style: 'icon', // icon, icon-text, text
      size: 'medium',
      showCounts: false,
      layout: 'horizontal',
      position: 'after-content' // before-content, after-content, floating
    },
    defaultSettings: {
      iconSize: '1.5rem',
      spacing: '0.5rem',
      borderRadius: '50%',
      hoverEffect: 'scale',
      backgroundColor: 'transparent',
      textColor: '#666666'
    }
  },
  {
    id: 'reading-progress',
    name: 'Reading Progress',
    icon: Eye,
    category: 'Theme',
    description: 'Reading progress indicator',
    defaultContent: {
      position: 'top', // top, bottom
      height: 3,
      showPercentage: false,
      smoothScroll: true
    },
    defaultSettings: {
      backgroundColor: '#e5e7eb',
      fillColor: '#3b82f6',
      textColor: '#333333',
      zIndex: 1000
    }
  },
  {
    id: 'estimated-reading-time',
    name: 'Reading Time',
    icon: Clock,
    category: 'Theme',
    description: 'Estimated reading time',
    defaultContent: {
      wordsPerMinute: 200,
      showIcon: true,
      text: 'min read',
      position: 'meta' // meta, before-content, after-title
    },
    defaultSettings: {
      fontSize: '0.875rem',
      textColor: '#666666',
      iconColor: '#999999',
      spacing: '0.25rem'
    }
  },
  {
    id: 'bookmark-button',
    name: 'Bookmark Button',
    icon: Bookmark,
    category: 'Theme',
    description: 'Save/bookmark functionality',
    defaultContent: {
      style: 'icon', // icon, text, icon-text
      saveText: 'Save',
      savedText: 'Saved',
      showCount: false,
      requireLogin: true
    },
    defaultSettings: {
      iconSize: '1.25rem',
      iconColor: '#666666',
      activeColor: '#3b82f6',
      fontSize: '0.875rem',
      spacing: '0.5rem'
    }
  },
  {
    id: 'print-button',
    name: 'Print Button',
    icon: FileText,
    category: 'Theme',
    description: 'Print page functionality',
    defaultContent: {
      style: 'icon', // icon, text, icon-text
      text: 'Print',
      showIcon: true,
      position: 'floating' // inline, floating
    },
    defaultSettings: {
      iconSize: '1.25rem',
      iconColor: '#666666',
      fontSize: '0.875rem',
      backgroundColor: '#ffffff',
      borderColor: '#d1d5db',
      borderRadius: '6px',
      padding: '0.5rem'
    }
  }
];
