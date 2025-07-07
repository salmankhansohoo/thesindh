import {
  Grid,
  Layout,
  Image,
  Images,
  Map,
  Star,
  Calendar,
  Clock,
  Play,
  Music,
  Volume2,
  FileText,
  Database,
  BarChart3,
  Type,
  User,
  Share2
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const generalComponents: ComponentElement[] = [
  {
    id: 'image-box',
    name: 'Image Box',
    icon: Image,
    category: 'General',
    description: 'Image with title, description and button',
    defaultContent: {
      image: '',
      title: 'Image Box Title',
      description: 'Description text goes here...',
      buttonText: 'Learn More',
      buttonUrl: '',
      layout: 'overlay' // overlay, below, hover
    },
    defaultSettings: {
      imageHeight: '300px',
      overlayColor: 'rgba(0,0,0,0.5)',
      titleColor: '#ffffff',
      titleSize: '1.5rem',
      descriptionColor: '#ffffff',
      descriptionSize: '1rem',
      buttonStyle: 'primary',
      alignment: 'center'
    }
  },
  {
    id: 'icon-box',
    name: 'Icon Box',
    icon: Star,
    category: 'General',
    description: 'Icon with title and description',
    defaultContent: {
      icon: 'star',
      title: 'Icon Box Title',
      description: 'Description text goes here...',
      buttonText: '',
      buttonUrl: '',
      layout: 'top', // top, left, right
      link: '',
      linkTarget: '_self'
    },
    defaultSettings: {
      iconSize: '3rem',
      iconColor: '#3b82f6',
      iconBackground: 'transparent',
      iconBorder: 'none',
      iconPadding: '1rem',
      titleSize: '1.25rem',
      titleColor: '#333333',
      descriptionSize: '1rem',
      descriptionColor: '#666666',
      spacing: '1rem',
      alignment: 'center'
    }
  },
  {
    id: 'star-rating',
    name: 'Star Rating',
    icon: Star,
    category: 'General',
    description: 'Display star ratings',
    defaultContent: {
      rating: 4.5,
      maxRating: 5,
      title: '',
      showTitle: false,
      scale: '0-5', // 0-5, 0-10, percentage
      unmarkedStyle: 'outline' // outline, solid
    },
    defaultSettings: {
      starSize: '1.5rem',
      starColor: '#fbbf24',
      unmarkedColor: '#e5e7eb',
      spacing: '0.25rem',
      alignment: 'left',
      titleSize: '1rem',
      titleColor: '#333333'
    }
  },
  {
    id: 'image-carousel',
    name: 'Image Carousel',
    icon: Images,
    category: 'General',
    description: 'Slideshow of images',
    defaultContent: {
      images: [],
      autoplay: true,
      autoplaySpeed: 3000,
      showDots: true,
      showArrows: true,
      infinite: true,
      slideSpeed: 500,
      effect: 'slide' // slide, fade, cube, coverflow
    },
    defaultSettings: {
      height: '400px',
      borderRadius: '0px',
      arrowColor: '#ffffff',
      arrowSize: '2rem',
      dotColor: '#ffffff',
      dotActiveColor: '#3b82f6',
      overlayColor: 'rgba(0,0,0,0.3)'
    }
  },
  {
    id: 'image-gallery',
    name: 'Image Gallery',
    icon: Grid,
    category: 'General',
    description: 'Grid gallery with lightbox',
    defaultContent: {
      images: [],
      columns: 3,
      gap: '1rem',
      showCaption: true,
      lightbox: true,
      layout: 'grid', // grid, masonry, justified
      ratio: '1:1' // 1:1, 3:2, 4:3, 16:9, original
    },
    defaultSettings: {
      borderRadius: '0px',
      hoverEffect: 'zoom', // none, zoom, overlay, fade
      overlayColor: 'rgba(0,0,0,0.5)',
      captionPosition: 'overlay', // overlay, below
      captionColor: '#ffffff',
      captionSize: '1rem'
    }
  },
  {
    id: 'video-playlist',
    name: 'Video Playlist',
    icon: Play,
    category: 'General',
    description: 'Video playlist with thumbnails',
    defaultContent: {
      videos: [],
      layout: 'horizontal', // horizontal, vertical, grid
      autoplay: false,
      showTitle: true,
      showDuration: true
    },
    defaultSettings: {
      playerHeight: '315px',
      thumbnailSize: '120px',
      titleColor: '#333333',
      titleSize: '1rem',
      durationColor: '#666666',
      durationSize: '0.875rem',
      activeColor: '#3b82f6'
    }
  },
  {
    id: 'audio-player',
    name: 'Audio Player',
    icon: Music,
    category: 'General',
    description: 'Custom audio player',
    defaultContent: {
      audioFile: '',
      title: 'Audio Title',
      artist: 'Artist Name',
      cover: '',
      autoplay: false,
      loop: false,
      playlist: []
    },
    defaultSettings: {
      playerStyle: 'modern', // modern, classic, minimal
      primaryColor: '#3b82f6',
      backgroundColor: '#f8fafc',
      textColor: '#333333',
      showWaveform: true,
      showTime: true
    }
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    icon: Volume2,
    category: 'General',
    description: 'Embed SoundCloud tracks',
    defaultContent: {
      url: '',
      height: 166,
      autoPlay: false,
      showArtwork: true,
      showComments: true,
      showUser: true,
      showReposts: false,
      visual: true,
      color: '#ff5500'
    },
    defaultSettings: {
      borderRadius: '0px',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  {
    id: 'call-to-action',
    name: 'Call to Action',
    icon: Layout,
    category: 'General',
    description: 'CTA section with background',
    defaultContent: {
      title: 'Ready to Get Started?',
      description: 'Join thousands of satisfied customers today.',
      buttonText: 'Get Started',
      buttonUrl: '',
      secondaryButtonText: '',
      secondaryButtonUrl: '',
      backgroundImage: '',
      layout: 'center' // left, center, right
    },
    defaultSettings: {
      backgroundColor: '#3b82f6',
      backgroundOverlay: 'rgba(0,0,0,0.5)',
      textColor: '#ffffff',
      padding: { top: 60, bottom: 60, left: 30, right: 30 },
      borderRadius: '0px',
      titleSize: '2.5rem',
      descriptionSize: '1.25rem',
      buttonStyle: 'secondary'
    }
  },
  {
    id: 'flip-box',
    name: 'Flip Box',
    icon: Layout,
    category: 'General',
    description: 'Box that flips on hover',
    defaultContent: {
      frontTitle: 'Front Title',
      frontDescription: 'Front description text',
      frontIcon: 'star',
      frontImage: '',
      backTitle: 'Back Title',
      backDescription: 'Back description text',
      backButtonText: 'Learn More',
      backButtonUrl: '',
      flipDirection: 'horizontal' // horizontal, vertical
    },
    defaultSettings: {
      height: '300px',
      flipSpeed: 0.6,
      frontBackgroundColor: '#3b82f6',
      backBackgroundColor: '#1e40af',
      frontTextColor: '#ffffff',
      backTextColor: '#ffffff',
      borderRadius: '8px',
      frontIconSize: '3rem',
      frontIconColor: '#ffffff'
    }
  },
  {
    id: 'price-list',
    name: 'Price List',
    icon: FileText,
    category: 'General',
    description: 'Service price listing',
    defaultContent: {
      items: [
        {
          title: 'Service 1',
          description: 'Service description',
          price: '$99',
          image: ''
        },
        {
          title: 'Service 2',
          description: 'Service description',
          price: '$149',
          image: ''
        }
      ],
      currency: '$',
      layout: 'inline' // inline, block
    },
    defaultSettings: {
      titleColor: '#333333',
      titleSize: '1.125rem',
      descriptionColor: '#666666',
      descriptionSize: '1rem',
      priceColor: '#3b82f6',
      priceSize: '1.25rem',
      separatorStyle: 'dots', // dots, line, none
      separatorColor: '#e5e7eb',
      spacing: '1rem',
      imageSize: '60px'
    }
  },
  {
    id: 'price-table',
    name: 'Price Table',
    icon: Database,
    category: 'General',
    description: 'Pricing table comparison',
    defaultContent: {
      plans: [
        {
          title: 'Basic',
          price: '$9',
          period: 'month',
          features: ['Feature 1', 'Feature 2', 'Feature 3'],
          buttonText: 'Choose Plan',
          buttonUrl: '',
          featured: false
        },
        {
          title: 'Pro',
          price: '$19',
          period: 'month',
          features: ['Feature 1', 'Feature 2', 'Feature 3', 'Feature 4'],
          buttonText: 'Choose Plan',
          buttonUrl: '',
          featured: true
        }
      ],
      currency: '$',
      showRibbon: true
    },
    defaultSettings: {
      columnGap: '2rem',
      backgroundColor: '#ffffff',
      featuredColor: '#3b82f6',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      titleColor: '#333333',
      priceColor: '#3b82f6',
      featureColor: '#666666',
      ribbonColor: '#ef4444',
      ribbonText: 'Most Popular'
    }
  },
  {
    id: 'animated-headline',
    name: 'Animated Headline',
    icon: Type,
    category: 'General',
    description: 'Headlines with text animations',
    defaultContent: {
      beforeText: 'We are',
      animatedWords: ['Creative', 'Professional', 'Innovative'],
      afterText: 'designers',
      animationStyle: 'typing', // typing, slide, fade, zoom, rotate
      speed: 2000,
      loop: true,
      cursor: true
    },
    defaultSettings: {
      fontSize: '2.5rem',
      fontWeight: 'bold',
      textColor: '#333333',
      animatedColor: '#3b82f6',
      alignment: 'center',
      cursorColor: '#3b82f6'
    }
  },
  {
    id: 'countdown',
    name: 'Countdown',
    icon: Clock,
    category: 'General',
    description: 'Countdown timer',
    defaultContent: {
      targetDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      format: 'dhms', // dhms (days, hours, minutes, seconds), hms, ms
      showLabels: true,
      labels: {
        days: 'Days',
        hours: 'Hours',
        minutes: 'Minutes',
        seconds: 'Seconds'
      },
      separator: ':',
      action: 'hide', // hide, message, redirect
      expiredMessage: 'Time\'s up!'
    },
    defaultSettings: {
      digitSize: '2rem',
      digitColor: '#333333',
      digitBackground: '#f8fafc',
      labelSize: '0.875rem',
      labelColor: '#666666',
      separatorColor: '#333333',
      digitPadding: '1rem',
      digitBorderRadius: '4px',
      spacing: '1rem'
    }
  },
  {
    id: 'posts',
    name: 'Posts',
    icon: FileText,
    category: 'General',
    description: 'Display blog posts or custom content',
    defaultContent: {
      postType: 'post', // Dynamic based on available content types
      postsPerPage: 6,
      columns: 3,
      layout: 'grid', // grid, list, carousel
      showImage: true,
      showTitle: true,
      showExcerpt: true,
      showDate: true,
      showAuthor: true,
      showReadMore: true,
      readMoreText: 'Read More',
      imageRatio: '16:9',
      orderBy: 'date',
      order: 'desc',
      showPagination: true,
      paginationType: 'numbers' // numbers, load-more, infinite
    },
    defaultSettings: {
      columnGap: '2rem',
      rowGap: '2rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      cardPadding: '1rem',
      titleColor: '#333333',
      titleSize: '1.25rem',
      excerptColor: '#666666',
      excerptSize: '1rem',
      metaColor: '#999999',
      metaSize: '0.875rem',
      readMoreColor: '#3b82f6',
      hoverEffect: 'lift' // none, lift, zoom
    }
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    icon: Grid,
    category: 'General',
    description: 'Portfolio gallery with filters',
    defaultContent: {
      items: [],
      showFilter: true,
      filterPosition: 'top', // top, bottom
      columns: 3,
      gap: '1rem',
      showOverlay: true,
      showTitle: true,
      showCategory: true,
      lightbox: true
    },
    defaultSettings: {
      filterAlignment: 'center',
      filterColor: '#666666',
      filterActiveColor: '#3b82f6',
      overlayColor: 'rgba(0,0,0,0.8)',
      titleColor: '#ffffff',
      categoryColor: '#ffffff',
      borderRadius: '0px',
      hoverEffect: 'zoom'
    }
  },
  {
    id: 'testimonial-carousel',
    name: 'Testimonial Carousel',
    icon: Star,
    category: 'General',
    description: 'Rotating testimonials',
    defaultContent: {
      testimonials: [
        {
          content: 'Amazing service and support!',
          author: 'John Doe',
          title: 'CEO, Company',
          image: '',
          rating: 5
        }
      ],
      autoplay: true,
      autoplaySpeed: 4000,
      showDots: true,
      showArrows: false,
      showRating: true,
      layout: 'card' // card, quote, minimal
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      textColor: '#333333',
      authorColor: '#666666',
      ratingColor: '#fbbf24',
      borderRadius: '8px',
      padding: '2rem',
      arrowColor: '#3b82f6',
      dotColor: '#e5e7eb',
      dotActiveColor: '#3b82f6'
    }
  },
  {
    id: 'team-member',
    name: 'Team Member',
    icon: User,
    category: 'General',
    description: 'Team member profile',
    defaultContent: {
      image: '',
      name: 'Team Member',
      title: 'Position',
      description: 'Brief description about the team member.',
      socialLinks: {
        facebook: '',
        twitter: '',
        linkedin: '',
        instagram: ''
      },
      layout: 'overlay' // overlay, below, card
    },
    defaultSettings: {
      imageRatio: '1:1',
      nameColor: '#333333',
      nameSize: '1.25rem',
      titleColor: '#666666',
      titleSize: '1rem',
      descriptionColor: '#666666',
      descriptionSize: '0.875rem',
      socialIconSize: '1.5rem',
      socialIconColor: '#3b82f6',
      overlayColor: 'rgba(0,0,0,0.7)',
      borderRadius: '0px'
    }
  },
  {
    id: 'social-icons',
    name: 'Social Icons',
    icon: Share2,
    category: 'General',
    description: 'Social media icons',
    defaultContent: {
      icons: [
        { platform: 'facebook', url: '' },
        { platform: 'twitter', url: '' },
        { platform: 'instagram', url: '' },
        { platform: 'linkedin', url: '' }
      ],
      style: 'icon', // icon, icon-label, label
      shape: 'square', // square, circle, rounded
      layout: 'horizontal' // horizontal, vertical
    },
    defaultSettings: {
      iconSize: '2rem',
      iconColor: '#333333',
      iconBackground: 'transparent',
      iconBorder: 'none',
      spacing: '0.5rem',
      alignment: 'left',
      hoverEffect: 'scale', // none, scale, color-change
      labelSize: '1rem',
      labelColor: '#333333'
    }
  },
  {
    id: 'chart',
    name: 'Chart',
    icon: BarChart3,
    category: 'General',
    description: 'Data visualization charts',
    isPro: true,
    defaultContent: {
      chartType: 'bar', // bar, line, pie, doughnut, radar
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
        datasets: [{
          label: 'Dataset 1',
          data: [12, 19, 3, 5, 2],
          backgroundColor: '#3b82f6'
        }]
      },
      title: 'Chart Title',
      showTitle: true,
      showLegend: true,
      showGrid: true
    },
    defaultSettings: {
      height: '400px',
      titleColor: '#333333',
      titleSize: '1.25rem',
      gridColor: '#e5e7eb',
      legendPosition: 'top', // top, bottom, left, right
      animation: true
    }
  },
  {
    id: 'map',
    name: 'Map',
    icon: Map,
    category: 'General',
    description: 'Interactive maps',
    defaultContent: {
      mapType: 'google', // google, openstreet
      address: '',
      latitude: 0,
      longitude: 0,
      zoom: 14,
      height: 400,
      markers: [],
      showControls: true,
      style: 'standard' // standard, satellite, hybrid, terrain
    },
    defaultSettings: {
      borderRadius: '0px',
      filter: 'none' // none, grayscale, sepia, invert
    }
  },
  {
    id: 'calendar',
    name: 'Calendar',
    icon: Calendar,
    category: 'General',
    description: 'Event calendar',
    isPro: true,
    defaultContent: {
      view: 'month', // month, week, day, list
      events: [],
      showNavigation: true,
      showToday: true,
      firstDay: 0, // 0 = Sunday, 1 = Monday
      height: 500
    },
    defaultSettings: {
      headerColor: '#3b82f6',
      headerTextColor: '#ffffff',
      eventColor: '#3b82f6',
      eventTextColor: '#ffffff',
      todayColor: '#ef4444',
      weekendColor: '#f8fafc'
    }
  }
];
