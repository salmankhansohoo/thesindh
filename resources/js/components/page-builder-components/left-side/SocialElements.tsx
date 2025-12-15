import React from 'react';
import { 
  Share2, 
  MessageCircle, 
  Heart, 
  Star, 
  Users, 
  ThumbsUp, 
  MessageSquare
} from 'lucide-react';

interface SocialElement {
  id: string;
  name: string;
  icon: React.ReactNode;
  category: string;
  description: string;
  isPro?: boolean;
  defaultContent?: any;
  defaultSettings?: any;
}

const socialElements: SocialElement[] = [
  { 
    id: 'social-share', 
    name: 'Social Share', 
    icon: <Share2 className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Social media share buttons',
    defaultContent: { 
      platforms: ['facebook', 'twitter', 'linkedin'],
      title: 'Share this page',
      url: window.location.href
    },
    defaultSettings: { 
      size: 'medium',
      style: 'rounded',
      color: 'brand',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'comments', 
    name: 'Comments', 
    icon: <MessageCircle className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Comments section',
    defaultContent: { 
      allowComments: true,
      moderation: false,
      maxLength: 500
    },
    defaultSettings: { 
      width: '100%',
      backgroundColor: '#f9fafb',
      borderRadius: 8,
      padding: { top: 20, bottom: 20, left: 20, right: 20 },
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'like-button', 
    name: 'Like Button', 
    icon: <Heart className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Like/Unlike functionality',
    defaultContent: { 
      count: 0,
      liked: false,
      text: 'Like'
    },
    defaultSettings: { 
      color: '#ef4444',
      size: 'medium',
      animation: true,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'rating', 
    name: 'Rating', 
    icon: <Star className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Star rating system',
    defaultContent: { 
      rating: 0,
      maxRating: 5,
      allowUserRating: true,
      showAverage: true
    },
    defaultSettings: { 
      size: 'medium',
      color: '#fbbf24',
      emptyColor: '#d1d5db',
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'follow-button', 
    name: 'Follow Button', 
    icon: <Users className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Follow/Unfollow button',
    defaultContent: { 
      text: 'Follow',
      followed: false,
      count: 0
    },
    defaultSettings: { 
      backgroundColor: '#3b82f6',
      color: '#ffffff',
      borderRadius: 6,
      padding: { top: 8, bottom: 8, left: 16, right: 16 },
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'reaction-buttons', 
    name: 'Reactions', 
    icon: <ThumbsUp className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Multiple reaction options',
    defaultContent: { 
      reactions: [
        { emoji: '👍', text: 'Like', count: 0 },
        { emoji: '❤️', text: 'Love', count: 0 },
        { emoji: '😄', text: 'Laugh', count: 0 },
        { emoji: '😮', text: 'Wow', count: 0 },
        { emoji: '😢', text: 'Sad', count: 0 }
      ]
    },
    defaultSettings: { 
      size: 'medium',
      showCount: true,
      margin: { top: 0, bottom: 16, left: 0, right: 0 }
    }
  },
  { 
    id: 'chat-widget', 
    name: 'Chat Widget', 
    icon: <MessageSquare className="h-4 w-4" />, 
    category: 'Social', 
    description: 'Live chat widget',
    defaultContent: { 
      enabled: true,
      position: 'bottom-right',
      title: 'Chat with us',
      placeholder: 'Type your message...'
    },
    defaultSettings: { 
      backgroundColor: '#3b82f6',
      color: '#ffffff',
      borderRadius: 8,
      width: '300px',
      height: '400px'
    }
  }
];

interface SocialElementsProps {
  onElementSelect?: (element: SocialElement) => void;
}

export default function SocialElements({ onElementSelect }: SocialElementsProps) {
  const handleElementClick = (element: SocialElement) => {
    onElementSelect?.(element);
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {socialElements.map((element) => (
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