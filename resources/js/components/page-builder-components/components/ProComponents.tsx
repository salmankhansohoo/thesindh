import {
  Layers,
  Zap,
  Globe,
  Share2,
  MessageCircle,
  ShoppingCart,
  Users,
  TrendingUp,
  BarChart3,
  FileText,
  Image,
  Code,
  Search,
  Filter,
  Calendar,
  BookOpen,
  Navigation,
  Eye,
  Download,
  Lock,
  Award,
  Target,
  Sparkles
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const proComponents: ComponentElement[] = [
  {
    id: 'animated-text',
    name: 'Animated Text',
    icon: Zap,
    category: 'Pro',
    description: 'Advanced text animations',
    isPro: true,
    isStructural: false,
    defaultContent: {
      text: 'Animated Text',
      animationType: 'typewriter', // typewriter, fade-in, slide-up, bounce, rotate, wave
      duration: 2000,
      delay: 0,
      loop: false,
      trigger: 'viewport' // viewport, click, hover, load
    },
    defaultSettings: {
      fontSize: '2rem',
      fontWeight: 'bold',
      color: '#333333',
      textAlign: 'center',
      animationEasing: 'ease-in-out'
    }
  },
  {
    id: 'lottie-animation',
    name: 'Lottie Animation',
    icon: Sparkles,
    category: 'Pro',
    description: 'Lottie JSON animations',
    isPro: true,
    isStructural: false,
    defaultContent: {
      animationData: null,
      animationUrl: '',
      loop: true,
      autoplay: true,
      speed: 1,
      trigger: 'viewport', // viewport, click, hover, scroll
      width: 300,
      height: 300
    },
    defaultSettings: {
      alignment: 'center',
      backgroundColor: 'transparent',
      borderRadius: '0px'
    }
  },
  {
    id: 'parallax-element',
    name: 'Parallax Element',
    icon: Layers,
    category: 'Pro',
    description: 'Parallax scrolling effects',
    isPro: true,
    isStructural: false,
    defaultContent: {
      elementType: 'image', // image, text, div
      content: '',
      parallaxType: 'scroll', // scroll, mouse, tilt
      speed: 0.5,
      direction: 'vertical', // vertical, horizontal, both
      scale: 1,
      opacity: 1
    },
    defaultSettings: {
      height: '400px',
      overflow: 'hidden',
      position: 'relative'
    }
  },
  {
    id: 'sticky-element',
    name: 'Sticky Element',
    icon: Navigation,
    category: 'Pro',
    description: 'Sticky positioned elements',
    isPro: true,
    isStructural: false,
    defaultContent: {
      content: 'Sticky Content',
      position: 'top', // top, bottom, left, right
      offset: 0,
      activeOn: 'all', // all, desktop, tablet, mobile
      zIndex: 1000
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: '1rem',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      borderRadius: '0px'
    }
  },
  {
    id: 'popup-modal',
    name: 'Popup/Modal',
    icon: Eye,
    category: 'Pro',
    description: 'Popup and modal windows',
    isPro: true,
    defaultContent: {
      trigger: 'button', // button, auto, exit-intent, scroll, time
      triggerElement: 'Open Popup',
      content: 'Modal content goes here...',
      showCloseButton: true,
      closeOnOverlay: true,
      closeOnEscape: true,
      size: 'medium', // small, medium, large, fullscreen
      delay: 0,
      scrollPercent: 50
    },
    defaultSettings: {
      overlayColor: 'rgba(0,0,0,0.8)',
      backgroundColor: '#ffffff',
      borderRadius: '8px',
      padding: '2rem',
      maxWidth: '600px',
      animation: 'fade', // fade, slide, zoom, bounce
      position: 'center' // center, top, bottom
    }
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    icon: MessageCircle,
    category: 'Pro',
    description: 'Interactive tooltips',
    isPro: true,
    defaultContent: {
      triggerContent: 'Hover me',
      tooltipContent: 'This is a tooltip',
      trigger: 'hover', // hover, click, focus
      position: 'top', // top, bottom, left, right, auto
      animation: 'fade',
      delay: 0,
      hideDelay: 0
    },
    defaultSettings: {
      backgroundColor: '#333333',
      textColor: '#ffffff',
      fontSize: '0.875rem',
      padding: '0.5rem 0.75rem',
      borderRadius: '4px',
      maxWidth: '250px',
      zIndex: 1000,
      arrow: true
    }
  },
  {
    id: 'tabs',
    name: 'Tabs',
    icon: Layers,
    category: 'Pro',
    description: 'Tabbed content sections',
    isPro: true,
    defaultContent: {
      tabs: [
        {
          title: 'Tab 1',
          content: 'Content for tab 1',
          icon: '',
          active: true
        },
        {
          title: 'Tab 2',
          content: 'Content for tab 2',
          icon: '',
          active: false
        }
      ],
      tabPosition: 'top', // top, bottom, left, right
      tabStyle: 'default', // default, pills, underline, card
      activeTab: 0
    },
    defaultSettings: {
      tabBackgroundColor: '#f8fafc',
      tabActiveColor: '#3b82f6',
      tabTextColor: '#666666',
      tabActiveTextColor: '#ffffff',
      contentBackgroundColor: '#ffffff',
      contentTextColor: '#333333',
      borderRadius: '6px',
      padding: '1rem'
    }
  },
  {
    id: 'accordion',
    name: 'Accordion',
    icon: Layers,
    category: 'Pro',
    description: 'Collapsible content sections',
    isPro: true,
    defaultContent: {
      items: [
        {
          title: 'Accordion Item 1',
          content: 'Content for accordion item 1',
          open: false,
          icon: ''
        },
        {
          title: 'Accordion Item 2',
          content: 'Content for accordion item 2',
          open: false,
          icon: ''
        }
      ],
      allowMultiple: false,
      iconPosition: 'right' // left, right, none
    },
    defaultSettings: {
      headerBackgroundColor: '#f8fafc',
      headerTextColor: '#333333',
      contentBackgroundColor: '#ffffff',
      contentTextColor: '#666666',
      borderColor: '#e5e7eb',
      borderRadius: '6px',
      headerPadding: '1rem',
      contentPadding: '1rem',
      iconColor: '#666666'
    }
  },
  {
    id: 'toggle-content',
    name: 'Toggle Content',
    icon: Eye,
    category: 'Pro',
    description: 'Show/hide content toggle',
    isPro: true,
    defaultContent: {
      toggleText: 'Show More',
      hideText: 'Show Less',
      content: 'Hidden content goes here...',
      defaultState: 'hidden', // visible, hidden
      animation: 'slide', // slide, fade, none
      togglePosition: 'bottom' // top, bottom, both
    },
    defaultSettings: {
      toggleColor: '#3b82f6',
      toggleSize: '1rem',
      contentColor: '#333333',
      contentSize: '1rem',
      spacing: '1rem',
      animationDuration: 300
    }
  },
  {
    id: 'search-form',
    name: 'Search Form',
    icon: Search,
    category: 'Pro',
    description: 'Advanced search functionality',
    isPro: true,
    defaultContent: {
      placeholder: 'Search...',
      searchIn: 'posts', // posts, pages, products, all
      showResults: true,
      resultsPosition: 'dropdown', // dropdown, below, modal
      maxResults: 10,
      showImages: true,
      showExcerpt: true,
      noResultsText: 'No results found',
      searchButton: true,
      buttonText: 'Search'
    },
    defaultSettings: {
      inputBackground: '#ffffff',
      inputBorder: '1px solid #d1d5db',
      inputBorderRadius: '6px',
      inputPadding: '0.75rem',
      buttonBackground: '#3b82f6',
      buttonColor: '#ffffff',
      resultsBackground: '#ffffff',
      resultsBorder: '1px solid #e5e7eb',
      resultsMaxHeight: '300px'
    }
  },
  {
    id: 'filter-gallery',
    name: 'Filter Gallery',
    icon: Filter,
    category: 'Pro',
    description: 'Filterable image gallery',
    isPro: true,
    defaultContent: {
      images: [],
      filters: ['All', 'Category 1', 'Category 2'],
      layout: 'grid', // grid, masonry
      columns: 3,
      showAll: true,
      allText: 'All',
      animation: 'fade', // fade, slide, zoom
      lightbox: true
    },
    defaultSettings: {
      filterAlignment: 'center',
      filterStyle: 'buttons', // buttons, dropdown, tabs
      filterColor: '#666666',
      filterActiveColor: '#3b82f6',
      filterSpacing: '0.5rem',
      imageSpacing: '1rem',
      borderRadius: '0px'
    }
  },
  {
    id: 'breadcrumbs',
    name: 'Breadcrumbs',
    icon: Navigation,
    category: 'Pro',
    description: 'Navigation breadcrumbs',
    isPro: true,
    defaultContent: {
      separator: '/', // /, >, •, custom
      showHome: true,
      homeText: 'Home',
      homeUrl: '/',
      customSeparator: '',
      schema: true // Enable schema markup
    },
    defaultSettings: {
      textColor: '#666666',
      linkColor: '#3b82f6',
      activeColor: '#333333',
      fontSize: '0.875rem',
      spacing: '0.5rem',
      separatorColor: '#999999'
    }
  },
  {
    id: 'table-of-contents',
    name: 'Table of Contents',
    icon: BookOpen,
    category: 'Pro',
    description: 'Auto-generated TOC',
    isPro: true,
    defaultContent: {
      headingLevels: ['h2', 'h3', 'h4'],
      title: 'Table of Contents',
      showTitle: true,
      numbered: false,
      sticky: false,
      smoothScroll: true,
      highlightActive: true
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      textColor: '#333333',
      linkColor: '#3b82f6',
      activeColor: '#ef4444',
      padding: '1rem',
      borderRadius: '6px',
      fontSize: '0.875rem',
      lineHeight: 1.6
    }
  },
  {
    id: 'reading-progress',
    name: 'Reading Progress',
    icon: TrendingUp,
    category: 'Pro',
    description: 'Article reading progress bar',
    isPro: true,
    defaultContent: {
      position: 'top', // top, bottom, custom
      height: 4,
      showPercentage: false,
      target: 'article' // article, page, custom-selector
    },
    defaultSettings: {
      backgroundColor: '#e5e7eb',
      fillColor: '#3b82f6',
      textColor: '#333333',
      zIndex: 1000
    }
  },
  {
    id: 'back-to-top',
    name: 'Back to Top',
    icon: TrendingUp,
    category: 'Pro',
    description: 'Scroll to top button',
    isPro: true,
    defaultContent: {
      icon: 'arrow-up',
      text: '',
      showAfter: 300, // pixels scrolled
      position: 'bottom-right', // bottom-right, bottom-left, bottom-center
      animation: 'fade', // fade, slide, bounce
      smoothScroll: true
    },
    defaultSettings: {
      backgroundColor: '#3b82f6',
      iconColor: '#ffffff',
      size: '3rem',
      borderRadius: '50%',
      offset: '2rem',
      zIndex: 1000,
      boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
    }
  },
  {
    id: 'share-buttons',
    name: 'Share Buttons',
    icon: Share2,
    category: 'Pro',
    description: 'Social media share buttons',
    isPro: true,
    defaultContent: {
      platforms: ['facebook', 'twitter', 'linkedin', 'pinterest', 'email'],
      style: 'icon', // icon, icon-text, text
      shape: 'square', // square, circle, rounded
      size: 'medium', // small, medium, large
      showCounts: false,
      layout: 'horizontal', // horizontal, vertical
      title: 'Share this:',
      showTitle: true
    },
    defaultSettings: {
      spacing: '0.5rem',
      iconSize: '1.5rem',
      textSize: '0.875rem',
      borderRadius: '4px',
      hover: 'scale' // none, scale, fade, slide
    }
  },
  {
    id: 'comments',
    name: 'Comments',
    icon: MessageCircle,
    category: 'Pro',
    description: 'Comment system integration',
    isPro: true,
    defaultContent: {
      provider: 'native', // native, disqus, facebook
      showCount: true,
      showAvatar: true,
      allowGuests: true,
      moderateComments: true,
      emailNotifications: true,
      threaded: true,
      maxDepth: 3
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      textColor: '#333333',
      borderColor: '#e5e7eb',
      avatarSize: '2.5rem',
      padding: '1rem',
      borderRadius: '6px'
    }
  },
  {
    id: 'related-posts',
    name: 'Related Posts',
    icon: FileText,
    category: 'Pro',
    description: 'Related content suggestions',
    isPro: true,
    defaultContent: {
      relationBy: 'category', // category, tags, author, manual
      postsCount: 3,
      columns: 3,
      showImage: true,
      showDate: true,
      showExcerpt: false,
      title: 'Related Posts',
      showTitle: true,
      layout: 'grid' // grid, list, carousel
    },
    defaultSettings: {
      titleColor: '#333333',
      titleSize: '1.5rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      spacing: '1rem'
    }
  },
  {
    id: 'author-box',
    name: 'Author Box',
    icon: Users,
    category: 'Pro',
    description: 'Author information display',
    isPro: true,
    defaultContent: {
      showAvatar: true,
      showBio: true,
      showSocialLinks: true,
      showPostCount: true,
      showEmail: false,
      layout: 'horizontal', // horizontal, vertical
      avatarShape: 'circle' // circle, square, rounded
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      textColor: '#333333',
      avatarSize: '4rem',
      padding: '1.5rem',
      borderRadius: '8px',
      nameSize: '1.25rem',
      bioSize: '1rem'
    }
  },
  {
    id: 'event-calendar',
    name: 'Event Calendar',
    icon: Calendar,
    category: 'Pro',
    description: 'Events calendar display',
    isPro: true,
    defaultContent: {
      view: 'month', // month, week, day, list, agenda
      showNavigation: true,
      showToday: true,
      firstDay: 0, // 0 = Sunday
      eventSources: [],
      showFilters: true,
      showSearch: true,
      allowBooking: false
    },
    defaultSettings: {
      headerColor: '#3b82f6',
      headerTextColor: '#ffffff',
      eventColor: '#3b82f6',
      eventTextColor: '#ffffff',
      todayColor: '#ef4444',
      weekendColor: '#f8fafc',
      borderColor: '#e5e7eb'
    }
  },
  {
    id: 'woocommerce-products',
    name: 'WooCommerce Products',
    icon: ShoppingCart,
    category: 'Pro',
    description: 'Product grid/list display',
    isPro: true,
    defaultContent: {
      productsPerPage: 8,
      columns: 4,
      layout: 'grid', // grid, list, carousel
      showImage: true,
      showTitle: true,
      showPrice: true,
      showRating: true,
      showCart: true,
      showSale: true,
      orderBy: 'date',
      order: 'desc',
      category: '',
      featured: false,
      onSale: false
    },
    defaultSettings: {
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      imageRatio: '1:1',
      spacing: '1rem',
      titleColor: '#333333',
      priceColor: '#3b82f6',
      saleColor: '#ef4444'
    }
  },
  {
    id: 'login-form',
    name: 'Login Form',
    icon: Lock,
    category: 'Pro',
    description: 'User login form',
    isPro: true,
    defaultContent: {
      showRememberMe: true,
      showLostPassword: true,
      showRegisterLink: true,
      redirectAfterLogin: '',
      socialLogin: false,
      socialProviders: ['google', 'facebook', 'twitter'],
      recaptcha: false
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      buttonBackground: '#3b82f6',
      buttonColor: '#ffffff',
      linkColor: '#3b82f6',
      borderRadius: '6px',
      padding: '1.5rem'
    }
  },
  {
    id: 'registration-form',
    name: 'Registration Form',
    icon: Users,
    category: 'Pro',
    description: 'User registration form',
    isPro: true,
    defaultContent: {
      fields: ['username', 'email', 'password', 'confirm-password'],
      showTerms: true,
      termsText: 'I agree to the Terms & Conditions',
      emailVerification: true,
      redirectAfterRegister: '',
      autoLogin: false,
      recaptcha: false
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      fieldBackground: '#ffffff',
      fieldBorder: '1px solid #d1d5db',
      buttonBackground: '#3b82f6',
      buttonColor: '#ffffff',
      linkColor: '#3b82f6',
      borderRadius: '6px',
      padding: '1.5rem'
    }
  },
  {
    id: 'user-profile',
    name: 'User Profile',
    icon: Users,
    category: 'Pro',
    description: 'User profile display/edit',
    isPro: true,
    defaultContent: {
      fields: ['avatar', 'name', 'email', 'bio', 'website'],
      editable: true,
      showSocialLinks: true,
      showStats: true,
      layout: 'card' // card, detailed, minimal
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      avatarSize: '6rem',
      nameSize: '1.5rem',
      bioSize: '1rem',
      padding: '2rem',
      borderRadius: '8px',
      border: '1px solid #e5e7eb'
    }
  },
  {
    id: 'advanced-slider',
    name: 'Advanced Slider',
    icon: Image,
    category: 'Pro',
    description: 'Advanced image/content slider',
    isPro: true,
    defaultContent: {
      slides: [],
      autoplay: true,
      autoplaySpeed: 4000,
      showDots: true,
      showArrows: true,
      infinite: true,
      fade: false,
      adaptiveHeight: false,
      centerMode: false,
      slidesToShow: 1,
      slidesToScroll: 1,
      variableWidth: false,
      vertical: false,
      rtl: false
    },
    defaultSettings: {
      height: '500px',
      arrowColor: '#ffffff',
      arrowSize: '2rem',
      dotColor: '#ffffff',
      dotActiveColor: '#3b82f6',
      overlayColor: 'rgba(0,0,0,0.3)',
      borderRadius: '0px'
    }
  },
  {
    id: 'content-timeline',
    name: 'Content Timeline',
    icon: TrendingUp,
    category: 'Pro',
    description: 'Timeline display of content',
    isPro: true,
    defaultContent: {
      items: [],
      layout: 'vertical', // vertical, horizontal
      showDates: true,
      showImages: true,
      alternating: true,
      dateFormat: 'M j, Y',
      icon: 'circle'
    },
    defaultSettings: {
      lineColor: '#e5e7eb',
      lineWidth: '2px',
      iconColor: '#3b82f6',
      iconSize: '1rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      spacing: '2rem'
    }
  },
  {
    id: 'before-after',
    name: 'Before/After',
    icon: Eye,
    category: 'Pro',
    description: 'Before and after image comparison',
    isPro: true,
    defaultContent: {
      beforeImage: '',
      afterImage: '',
      orientation: 'vertical', // vertical, horizontal
      defaultOffset: 0.5,
      showLabels: true,
      beforeLabel: 'Before',
      afterLabel: 'After',
      handle: 'default' // default, arrow, circle
    },
    defaultSettings: {
      height: '400px',
      handleColor: '#3b82f6',
      labelColor: '#ffffff',
      labelBackground: 'rgba(0,0,0,0.7)',
      labelSize: '1rem',
      borderRadius: '0px'
    }
  },
  {
    id: 'hotspots',
    name: 'Image Hotspots',
    icon: Target,
    category: 'Pro',
    description: 'Interactive image hotspots',
    isPro: true,
    defaultContent: {
      image: '',
      hotspots: [],
      tooltipTrigger: 'hover', // hover, click
      tooltipPosition: 'top', // top, bottom, left, right, auto
      animation: 'pulse' // none, pulse, bounce, shake
    },
    defaultSettings: {
      hotspotColor: '#3b82f6',
      hotspotSize: '1rem',
      tooltipBackground: '#333333',
      tooltipTextColor: '#ffffff',
      tooltipMaxWidth: '250px',
      tooltipBorderRadius: '4px'
    }
  },
  {
    id: 'advanced-charts',
    name: 'Advanced Charts',
    icon: BarChart3,
    category: 'Pro',
    description: 'Advanced data visualization',
    isPro: true,
    defaultContent: {
      chartType: 'line', // line, bar, pie, doughnut, radar, polar, scatter, bubble
      data: {
        labels: [],
        datasets: []
      },
      options: {
        responsive: true,
        animation: true,
        legend: true,
        tooltips: true,
        scales: true
      },
      dataSource: 'manual' // manual, csv, api
    },
    defaultSettings: {
      height: '400px',
      backgroundColor: '#ffffff',
      gridColor: '#e5e7eb',
      textColor: '#333333',
      colorScheme: 'default' // default, blue, green, red, purple
    }
  },
  {
    id: 'mega-menu',
    name: 'Mega Menu',
    icon: Navigation,
    category: 'Pro',
    description: 'Advanced navigation menu',
    isPro: true,
    defaultContent: {
      menuItems: [],
      layout: 'horizontal', // horizontal, vertical
      showIcons: true,
      showDescriptions: false,
      columns: 4,
      width: 'container', // container, full, custom
      trigger: 'hover', // hover, click
      animation: 'fade' // fade, slide, none
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      textColor: '#333333',
      hoverColor: '#3b82f6',
      border: '1px solid #e5e7eb',
      borderRadius: '6px',
      padding: '1rem',
      zIndex: 1000,
      boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
    }
  },
  {
    id: 'live-copy',
    name: 'Live Copy',
    icon: Code,
    category: 'Pro',
    description: 'Copy content from live pages',
    isPro: true,
    defaultContent: {
      sourceUrl: '',
      selector: '',
      updateInterval: 3600, // seconds
      cacheEnabled: true,
      fallbackContent: 'Content unavailable'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      textColor: 'inherit',
      fontSize: 'inherit'
    }
  },
  {
    id: 'countdown-evergreen',
    name: 'Evergreen Countdown',
    icon: Award,
    category: 'Pro',
    description: 'Personalized countdown timer',
    isPro: true,
    defaultContent: {
      duration: 24, // hours
      resetType: 'visitor', // visitor, daily, weekly, monthly
      action: 'hide', // hide, redirect, message
      message: 'Offer expired!',
      redirectUrl: '',
      cookieExpiry: 30 // days
    },
    defaultSettings: {
      digitSize: '2rem',
      digitColor: '#333333',
      digitBackground: '#f8fafc',
      labelSize: '0.875rem',
      labelColor: '#666666',
      urgencyColor: '#ef4444'
    }
  },
  {
    id: 'weather-widget',
    name: 'Weather Widget',
    icon: Globe,
    category: 'Pro',
    description: 'Weather information display',
    isPro: true,
    defaultContent: {
      location: '',
      units: 'metric', // metric, imperial
      showForecast: true,
      forecastDays: 5,
      updateInterval: 60, // minutes
      apiKey: ''
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      textColor: '#333333',
      iconColor: '#3b82f6',
      borderRadius: '8px',
      padding: '1rem',
      layout: 'horizontal' // horizontal, vertical, compact
    }
  },
  {
    id: 'rss-feed',
    name: 'RSS Feed',
    icon: Download,
    category: 'Pro',
    description: 'Display RSS feed content',
    isPro: true,
    defaultContent: {
      feedUrl: '',
      itemsCount: 5,
      showImage: true,
      showDate: true,
      showExcerpt: true,
      excerptLength: 150,
      openNewWindow: true,
      updateInterval: 60 // minutes
    },
    defaultSettings: {
      itemSpacing: '1rem',
      titleColor: '#333333',
      titleSize: '1.125rem',
      dateColor: '#666666',
      dateSize: '0.875rem',
      excerptColor: '#666666',
      excerptSize: '1rem'
    }
  }
];
