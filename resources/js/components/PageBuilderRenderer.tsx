import React from 'react';
import { sanitizeHtml } from '@/lib/sanitize-html';

interface PageBuilderBlock {
  id: string;
  type: string;
  content: any;
  settings?: any;
  children?: PageBuilderBlock[];
}

interface PageBuilderData {
  id: number;
  content_type: string;
  content_id: number;
  title: string;
  slug: string;
  content: PageBuilderBlock[] | { title?: string; content?: string; [key: string]: any };
  settings: any;
  status: string;
}

interface PageBuilderRendererProps {
  pageBuilderData: PageBuilderData | null;
  fallbackContent?: React.ReactNode;
}

const PageBuilderRenderer: React.FC<PageBuilderRendererProps> = ({ 
  pageBuilderData, 
  fallbackContent 
}) => {
  if (!pageBuilderData) {
    return fallbackContent ? <>{fallbackContent}</> : null;
  }

  // Handle both new block-based format and existing simple format
  const content = pageBuilderData.content;
  
  // If content is an array, it's the new block-based format
  if (Array.isArray(content) && content.length > 0) {
    const renderBlock = (block: PageBuilderBlock): React.ReactNode => {
      const { type, content, settings, children } = block;

      switch (type) {
        case 'heading':
          return (
            <div key={block.id} className="mb-6">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                {content.text || content.title || 'Heading'}
              </h2>
              {content.subtitle && (
                <p className="text-lg text-gray-600 dark:text-gray-400">
                  {content.subtitle}
                </p>
              )}
            </div>
          );

        case 'text':
          return (
            <div key={block.id} className="mb-6">
              <div 
                className="prose prose-lg dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(content.html || content.text || '') }}
              />
            </div>
          );

        case 'image':
          return (
            <div key={block.id} className="mb-6">
              <img 
                src={content.url || content.src || ''} 
                alt={content.alt || content.caption || 'Image'}
                className="w-full h-auto rounded-lg shadow-lg"
              />
              {content.caption && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 text-center">
                  {content.caption}
                </p>
              )}
            </div>
          );

        case 'gallery':
          return (
            <div key={block.id} className="mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(content.images || []).map((image: any, index: number) => (
                  <div key={index} className="relative">
                    <img 
                      src={image.url || image.src} 
                      alt={image.alt || image.caption || `Gallery image ${index + 1}`}
                      className="w-full h-48 object-cover rounded-lg shadow-md"
                    />
                    {image.caption && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        {image.caption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );

        case 'video':
          return (
            <div key={block.id} className="mb-6">
              <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
                <iframe
                  src={content.url || content.embed_url || ''}
                  title={content.title || 'Video'}
                  className="absolute top-0 left-0 w-full h-full rounded-lg"
                  frameBorder="0"
                  allowFullScreen
                />
              </div>
              {content.caption && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 text-center">
                  {content.caption}
                </p>
              )}
            </div>
          );

        case 'button':
          return (
            <div key={block.id} className="mb-6">
              <a 
                href={content.url || content.link || '#'}
                className={`inline-flex items-center px-6 py-3 rounded-lg font-semibold transition-all ${
                  content.style === 'primary' 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600'
                }`}
              >
                {content.text || 'Click Here'}
              </a>
            </div>
          );

        case 'columns':
          return (
            <div key={block.id} className="mb-6">
              <div className={`grid gap-6 ${
                content.columns === 2 ? 'grid-cols-1 md:grid-cols-2' :
                content.columns === 3 ? 'grid-cols-1 md:grid-cols-3' :
                content.columns === 4 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4' :
                'grid-cols-1'
              }`}>
                {(children || []).map((child: PageBuilderBlock) => (
                  <div key={child.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    {renderBlock(child)}
                  </div>
                ))}
              </div>
            </div>
          );

        case 'card':
          return (
            <div key={block.id} className="mb-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                {content.title && (
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
                    {content.title}
                  </h3>
                )}
                {content.description && (
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {content.description}
                  </p>
                )}
                {content.image && (
                  <img 
                    src={content.image} 
                    alt={content.title || 'Card image'}
                    className="w-full h-48 object-cover rounded-lg mb-4"
                  />
                )}
                {content.button && (
                  <a 
                    href={content.button.url || '#'}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    {content.button.text || 'Learn More'}
                  </a>
                )}
              </div>
            </div>
          );

        case 'divider':
          return (
            <hr key={block.id} className="my-8 border-gray-200 dark:border-gray-700" />
          );

        case 'spacer':
          return (
            <div key={block.id} className={`${content.height === 'small' ? 'h-4' : content.height === 'large' ? 'h-16' : 'h-8'}`} />
          );

        case 'custom':
          return (
            <div key={block.id} className="mb-6">
              <div 
                className="custom-block"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(content.html) }}
              />
            </div>
          );

        default:
          return (
            <div key={block.id} className="mb-6 p-4 bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded-lg">
              <p className="text-yellow-800 dark:text-yellow-200">
                Unknown block type: {type}
              </p>
              <pre className="text-xs mt-2 text-yellow-700 dark:text-yellow-300">
                {JSON.stringify(content, null, 2)}
              </pre>
            </div>
          );
      }
    };

    return (
      <div className="page-builder-content">
        {content.map((block: PageBuilderBlock) => renderBlock(block))}
      </div>
    );
  }
  
  // Handle existing simple content format
  if (content && typeof content === 'object' && !Array.isArray(content)) {
    const simpleContent = content as { title?: string; content?: string; [key: string]: any };
    return (
      <div className="page-builder-content">
        {simpleContent.title && (
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {simpleContent.title}
          </h2>
        )}
        {simpleContent.content && (
          <div 
            className="prose prose-lg dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(simpleContent.content) }}
          />
        )}
        {!simpleContent.title && !simpleContent.content && (
          <div className="text-gray-500 dark:text-gray-400 text-center py-8">
            No page builder content available
          </div>
        )}
      </div>
    );
  }

  // Fallback to provided content
  return fallbackContent ? <>{fallbackContent}</> : null;
};

export default PageBuilderRenderer; 