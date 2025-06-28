import React from 'react';
import { 
  Layout, 
  Users, 
  MessageSquare, 
  MapPin, 
  Phone, 
  Mail, 
  Star, 
  DollarSign, 
  Clock, 
  BarChart3,
  Image,
  FileText,
  ShoppingCart,
  Calendar,
  Award,
  TrendingUp,
  Shield,
  Heart,
  Zap,
  Target,
  Globe,
  Camera,
  Music,
  Video,
  Code2,
  Palette,
  Settings,
  Search
} from 'lucide-react';

interface Section {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  preview: string;
  isPro?: boolean;
}

const sections: Section[] = [
  // Hero Sections
  { 
    id: 'hero-basic', 
    name: 'Basic Hero', 
    icon: <Layout className="h-4 w-4" />, 
    category: 'Hero', 
    description: 'Simple hero with title and CTA',
    preview: 'Basic hero section with centered content'
  },
  { 
    id: 'hero-video', 
    name: 'Video Hero', 
    icon: <Video className="h-4 w-4" />, 
    category: 'Hero', 
    description: 'Hero with background video',
    preview: 'Hero with video background and overlay content',
    isPro: true
  },
  { 
    id: 'hero-slider', 
    name: 'Hero Slider', 
    icon: <Image className="h-4 w-4" />, 
    category: 'Hero', 
    description: 'Hero with image slider',
    preview: 'Hero with multiple slides and navigation',
    isPro: true
  },

  // Content Sections
  { 
    id: 'features-grid', 
    name: 'Features Grid', 
    icon: <Target className="h-4 w-4" />, 
    category: 'Content', 
    description: 'Grid of feature cards',
    preview: '3-column grid of feature highlights'
  },
  { 
    id: 'testimonials', 
    name: 'Testimonials', 
    icon: <MessageSquare className="h-4 w-4" />, 
    category: 'Content', 
    description: 'Customer testimonials carousel',
    preview: 'Sliding testimonials with customer photos'
  },
  { 
    id: 'team-grid', 
    name: 'Team Grid', 
    icon: <Users className="h-4 w-4" />, 
    category: 'Content', 
    description: 'Team member profiles',
    preview: 'Grid of team member cards with photos'
  },
  { 
    id: 'pricing-table', 
    name: 'Pricing Table', 
    icon: <DollarSign className="h-4 w-4" />, 
    category: 'Content', 
    description: 'Pricing plans comparison',
    preview: '3-column pricing table with features'
  },
  { 
    id: 'faq-accordion', 
    name: 'FAQ Accordion', 
    icon: <FileText className="h-4 w-4" />, 
    category: 'Content', 
    description: 'Frequently asked questions',
    preview: 'Collapsible FAQ section'
  },

  // Media Sections
  { 
    id: 'gallery-grid', 
    name: 'Gallery Grid', 
    icon: <Image className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Image gallery with lightbox',
    preview: 'Responsive image grid with hover effects',
    isPro: true
  },
  { 
    id: 'video-showcase', 
    name: 'Video Showcase', 
    icon: <Video className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Video gallery with thumbnails',
    preview: 'Video grid with play buttons',
    isPro: true
  },
  { 
    id: 'audio-player', 
    name: 'Audio Player', 
    icon: <Music className="h-4 w-4" />, 
    category: 'Media', 
    description: 'Custom audio player',
    preview: 'Stylish audio player with controls',
    isPro: true
  },

  // Business Sections
  { 
    id: 'contact-form', 
    name: 'Contact Form', 
    icon: <Mail className="h-4 w-4" />, 
    category: 'Business', 
    description: 'Contact form with validation',
    preview: 'Professional contact form'
  },
  { 
    id: 'newsletter-signup', 
    name: 'Newsletter Signup', 
    icon: <Mail className="h-4 w-4" />, 
    category: 'Business', 
    description: 'Email newsletter subscription',
    preview: 'Newsletter signup with social proof'
  },
  { 
    id: 'countdown-timer', 
    name: 'Countdown Timer', 
    icon: <Clock className="h-4 w-4" />, 
    category: 'Business', 
    description: 'Event countdown timer',
    preview: 'Animated countdown to event',
    isPro: true
  },
  { 
    id: 'progress-stats', 
    name: 'Progress Stats', 
    icon: <BarChart3 className="h-4 w-4" />, 
    category: 'Business', 
    description: 'Animated statistics',
    preview: 'Animated progress bars and counters',
    isPro: true
  },

  // E-commerce Sections
  { 
    id: 'product-grid', 
    name: 'Product Grid', 
    icon: <ShoppingCart className="h-4 w-4" />, 
    category: 'E-commerce', 
    description: 'Product catalog grid',
    preview: 'Product cards with prices and images',
    isPro: true
  },
  { 
    id: 'product-details', 
    name: 'Product Details', 
    icon: <ShoppingCart className="h-4 w-4" />, 
    category: 'E-commerce', 
    description: 'Single product page layout',
    preview: 'Product image gallery with details',
    isPro: true
  },
  { 
    id: 'shopping-cart', 
    name: 'Shopping Cart', 
    icon: <ShoppingCart className="h-4 w-4" />, 
    category: 'E-commerce', 
    description: 'Shopping cart sidebar',
    preview: 'Cart with product list and totals',
    isPro: true
  },

  // Advanced Sections
  { 
    id: 'map-location', 
    name: 'Map Location', 
    icon: <MapPin className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Google Maps integration',
    preview: 'Interactive map with location markers',
    isPro: true
  },
  { 
    id: 'calendar-events', 
    name: 'Calendar Events', 
    icon: <Calendar className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Event calendar widget',
    preview: 'Monthly calendar with event listings',
    isPro: true
  },
  { 
    id: 'data-table', 
    name: 'Data Table', 
    icon: <BarChart3 className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Sortable data table',
    preview: 'Interactive table with sorting and filtering',
    isPro: true
  },
  { 
    id: 'custom-code', 
    name: 'Custom Code', 
    icon: <Code2 className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Custom HTML/CSS/JS section',
    preview: 'Section for custom code implementation',
    isPro: true
  },
];

const categories = ['Hero', 'Content', 'Media', 'Business', 'E-commerce', 'Advanced'];

interface SectionsPanelProps {
  onSectionSelect?: (section: Section) => void;
}

export default function SectionsPanel({ onSectionSelect }: SectionsPanelProps) {
  const [selectedCategory, setSelectedCategory] = React.useState('Hero');
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredSections = sections.filter(section => {
    const matchesCategory = section.category === selectedCategory;
    const matchesSearch = section.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         section.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSectionClick = (section: Section) => {
    onSectionSelect?.(section);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search sections..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex border-b border-gray-200 dark:border-neutral-700 overflow-x-auto">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`flex-shrink-0 px-4 py-2 text-sm font-medium whitespace-nowrap ${
              selectedCategory === category
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Sections List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {filteredSections.map((section) => (
            <div
              key={section.id}
              onClick={() => handleSectionClick(section)}
              className="group relative p-4 border border-gray-200 dark:border-neutral-600 rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-700 cursor-pointer transition-colors"
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 p-2 bg-gray-100 dark:bg-neutral-700 rounded-lg">
                  <div className="text-gray-600 dark:text-gray-300">
                    {section.icon}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {section.name}
                    </h3>
                    {section.isPro && (
                      <span className="text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white px-1.5 py-0.5 rounded">
                        PRO
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    {section.description}
                  </p>
                  <div className="text-xs text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-neutral-800 px-2 py-1 rounded">
                    {section.preview}
                  </div>
                </div>
              </div>
              
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </div>
          ))}
        </div>

        {filteredSections.length === 0 && (
          <div className="text-center py-8">
            <Search className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No sections found</p>
          </div>
        )}
      </div>
    </div>
  );
} 