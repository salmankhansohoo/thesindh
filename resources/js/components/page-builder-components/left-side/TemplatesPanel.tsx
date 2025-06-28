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
  Search,
  Home,
  User,
  File,
  Briefcase,
  BookOpen,
  ShoppingBag,
  CreditCard,
  HelpCircle,
  Info,
  AlertCircle,
  Check,
  Smartphone
} from 'lucide-react';

interface Template {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  preview: string;
  tags: string[];
  isPro?: boolean;
  isPopular?: boolean;
  isNew?: boolean;
}

const templates: Template[] = [
  // Landing Pages
  { 
    id: 'landing-basic', 
    name: 'Basic Landing', 
    icon: <Home className="h-4 w-4" />, 
    category: 'Landing Pages', 
    description: 'Simple landing page with hero and features',
    preview: 'Clean landing page with call-to-action',
    tags: ['landing', 'hero', 'features'],
    isPopular: true
  },
  { 
    id: 'landing-saas', 
    name: 'SaaS Landing', 
    icon: <Zap className="h-4 w-4" />, 
    category: 'Landing Pages', 
    description: 'Software as a Service landing page',
    preview: 'Modern SaaS landing with pricing and testimonials',
    tags: ['saas', 'pricing', 'testimonials'],
    isPro: true
  },
  { 
    id: 'landing-ecommerce', 
    name: 'E-commerce Landing', 
    icon: <ShoppingBag className="h-4 w-4" />, 
    category: 'Landing Pages', 
    description: 'Product landing page with shop',
    preview: 'E-commerce landing with product showcase',
    tags: ['ecommerce', 'products', 'shop'],
    isPro: true
  },

  // Business Pages
  { 
    id: 'about-company', 
    name: 'About Company', 
    icon: <Users className="h-4 w-4" />, 
    category: 'Business Pages', 
    description: 'Company about page with team',
    preview: 'Professional about page with team section',
    tags: ['about', 'company', 'team']
  },
  { 
    id: 'services-page', 
    name: 'Services Page', 
    icon: <Briefcase className="h-4 w-4" />, 
    category: 'Business Pages', 
    description: 'Services showcase page',
    preview: 'Services page with detailed offerings',
    tags: ['services', 'offerings', 'business']
  },
  { 
    id: 'contact-page', 
    name: 'Contact Page', 
    icon: <Mail className="h-4 w-4" />, 
    category: 'Business Pages', 
    description: 'Contact page with form and map',
    preview: 'Contact page with form and location',
    tags: ['contact', 'form', 'map']
  },
  { 
    id: 'pricing-page', 
    name: 'Pricing Page', 
    icon: <DollarSign className="h-4 w-4" />, 
    category: 'Business Pages', 
    description: 'Pricing plans page',
    preview: 'Pricing page with plan comparison',
    tags: ['pricing', 'plans', 'comparison']
  },

  // Blog Pages
  { 
    id: 'blog-home', 
    name: 'Blog Home', 
    icon: <BookOpen className="h-4 w-4" />, 
    category: 'Blog Pages', 
    description: 'Blog homepage with articles',
    preview: 'Blog homepage with article grid',
    tags: ['blog', 'articles', 'news']
  },
  { 
    id: 'blog-post', 
    name: 'Blog Post', 
    icon: <FileText className="h-4 w-4" />, 
    category: 'Blog Pages', 
    description: 'Single blog post template',
    preview: 'Blog post with sidebar and comments',
    tags: ['blog', 'post', 'article']
  },
  { 
    id: 'blog-category', 
    name: 'Blog Category', 
    icon: <FileText className="h-4 w-4" />, 
    category: 'Blog Pages', 
    description: 'Blog category page',
    preview: 'Category page with filtered articles',
    tags: ['blog', 'category', 'filter']
  },

  // E-commerce Pages
  { 
    id: 'shop-home', 
    name: 'Shop Home', 
    icon: <ShoppingBag className="h-4 w-4" />, 
    category: 'E-commerce', 
    description: 'Online store homepage',
    preview: 'Shop homepage with featured products',
    tags: ['shop', 'products', 'store'],
    isPro: true
  },
  { 
    id: 'product-page', 
    name: 'Product Page', 
    icon: <ShoppingBag className="h-4 w-4" />, 
    category: 'E-commerce', 
    description: 'Single product page',
    preview: 'Product page with gallery and details',
    tags: ['product', 'gallery', 'details'],
    isPro: true
  },
  { 
    id: 'cart-page', 
    name: 'Cart Page', 
    icon: <ShoppingCart className="h-4 w-4" />, 
    category: 'E-commerce', 
    description: 'Shopping cart page',
    preview: 'Cart page with product list and checkout',
    tags: ['cart', 'checkout', 'shopping'],
    isPro: true
  },

  // Portfolio Pages
  { 
    id: 'portfolio-grid', 
    name: 'Portfolio Grid', 
    icon: <Image className="h-4 w-4" />, 
    category: 'Portfolio', 
    description: 'Portfolio with project grid',
    preview: 'Portfolio grid with project thumbnails',
    tags: ['portfolio', 'projects', 'gallery']
  },
  { 
    id: 'portfolio-single', 
    name: 'Portfolio Single', 
    icon: <Image className="h-4 w-4" />, 
    category: 'Portfolio', 
    description: 'Single project page',
    preview: 'Project page with detailed showcase',
    tags: ['portfolio', 'project', 'showcase']
  },

  // Special Pages
  { 
    id: '404-page', 
    name: '404 Error Page', 
    icon: <AlertCircle className="h-4 w-4" />, 
    category: 'Special Pages', 
    description: 'Custom 404 error page',
    preview: 'Stylish 404 page with navigation',
    tags: ['404', 'error', 'not-found']
  },
  { 
    id: 'maintenance-page', 
    name: 'Maintenance Page', 
    icon: <Settings className="h-4 w-4" />, 
    category: 'Special Pages', 
    description: 'Site maintenance page',
    preview: 'Maintenance page with countdown',
    tags: ['maintenance', 'coming-soon', 'countdown'],
    isPro: true
  },
  { 
    id: 'thank-you-page', 
    name: 'Thank You Page', 
    icon: <Check className="h-4 w-4" />, 
    category: 'Special Pages', 
    description: 'Thank you/confirmation page',
    preview: 'Thank you page with next steps',
    tags: ['thank-you', 'confirmation', 'success']
  },

  // Advanced Templates
  { 
    id: 'dashboard', 
    name: 'Dashboard', 
    icon: <BarChart3 className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Admin dashboard template',
    preview: 'Dashboard with charts and widgets',
    tags: ['dashboard', 'admin', 'analytics'],
    isPro: true,
    isNew: true
  },
  { 
    id: 'app-landing', 
    name: 'App Landing', 
    icon: <Smartphone className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Mobile app landing page',
    preview: 'App landing with download buttons',
    tags: ['app', 'mobile', 'download'],
    isPro: true
  },
  { 
    id: 'event-page', 
    name: 'Event Page', 
    icon: <Calendar className="h-4 w-4" />, 
    category: 'Advanced', 
    description: 'Event registration page',
    preview: 'Event page with registration form',
    tags: ['event', 'registration', 'calendar'],
    isPro: true
  },
];

const categories = ['Landing Pages', 'Business Pages', 'Blog Pages', 'E-commerce', 'Portfolio', 'Special Pages', 'Advanced'];

interface TemplatesPanelProps {
  onTemplateSelect?: (template: Template) => void;
}

export default function TemplatesPanel({ onTemplateSelect }: TemplatesPanelProps) {
  const [selectedCategory, setSelectedCategory] = React.useState('Landing Pages');
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredTemplates = templates.filter(template => {
    const matchesCategory = template.category === selectedCategory;
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleTemplateClick = (template: Template) => {
    onTemplateSelect?.(template);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search templates..."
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

      {/* Templates List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4">
          {filteredTemplates.map((template) => (
            <div
              key={template.id}
              onClick={() => handleTemplateClick(template)}
              className="group relative p-4 border border-gray-200 dark:border-neutral-600 rounded-lg hover:bg-gray-50 dark:hover:bg-neutral-700 cursor-pointer transition-colors"
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 p-2 bg-gray-100 dark:bg-neutral-700 rounded-lg">
                  <div className="text-gray-600 dark:text-gray-300">
                    {template.icon}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {template.name}
                    </h3>
                    {template.isPro && (
                      <span className="text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white px-1.5 py-0.5 rounded">
                        PRO
                      </span>
                    )}
                    {template.isPopular && (
                      <span className="text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded">
                        POPULAR
                      </span>
                    )}
                    {template.isNew && (
                      <span className="text-xs bg-green-500 text-white px-1.5 py-0.5 rounded">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                    {template.description}
                  </p>
                  <div className="text-xs text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-neutral-800 px-2 py-1 rounded mb-2">
                    {template.preview}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {template.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </div>
          ))}
        </div>

        {filteredTemplates.length === 0 && (
          <div className="text-center py-8">
            <Search className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No templates found</p>
          </div>
        )}
      </div>
    </div>
  );
} 