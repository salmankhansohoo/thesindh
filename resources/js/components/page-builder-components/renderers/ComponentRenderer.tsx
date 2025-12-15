import React from 'react';
import {
  Image as ImageIcon,
  Video,
  Layout
} from 'lucide-react';

interface CanvasElement {
  id: string;
  type: string;
  elementType: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  settings: Record<string, any>;
  children?: CanvasElement[];
  isVisible: boolean;
  isSelected: boolean;
}

interface ComponentRendererProps {
  element: CanvasElement;
  onElementDragOver?: (e: React.DragEvent, elementId: string) => void;
  onElementDragLeave?: (e: React.DragEvent) => void;
  onElementDrop?: (e: React.DragEvent, parentElementId: string) => void;
  dragOverElement?: string | null;
  renderChild?: (child: CanvasElement) => React.ReactNode;
}

export default function ComponentRenderer({
  element,
  onElementDragOver,
  onElementDragLeave,
  onElementDrop,
  dragOverElement,
  renderChild
}: ComponentRendererProps) {
  const renderContent = (): React.ReactNode => {
    switch (element.elementType) {
      // Container Components
      case 'container': {
        const containerStyles = {
          display: element.settings.display || 'block',
          width: element.settings.width || '100%',
          maxWidth: element.settings.maxWidth || '1200px',
          minHeight: element.settings.minHeight || '100px',
          margin: element.settings.margin ?
            `${element.settings.margin.top || 0}px ${element.settings.margin.right || 'auto'}px ${element.settings.margin.bottom || 0}px ${element.settings.margin.left || 'auto'}px` :
            '0 auto',
          padding: element.settings.padding ?
            `${element.settings.padding.top || 20}px ${element.settings.padding.right || 20}px ${element.settings.padding.bottom || 20}px ${element.settings.padding.left || 20}px` :
            '20px',
          backgroundColor: element.settings.backgroundColor || 'transparent',
          border: element.settings.border?.width ?
            `${element.settings.border.width}px ${element.settings.border.style} ${element.settings.border.color}` :
            '2px dashed #e5e7eb',
          borderRadius: element.settings.borderRadius || '0px',
          position: (element.settings.position as 'relative' | 'absolute' | 'fixed' | 'sticky' | 'static') || 'relative',
          opacity: element.settings.opacity || 1,
          transition: element.settings.transition || 'all 0.3s ease'
        };

        const isDragOver = dragOverElement === element.id;

        return (
          <div
            style={containerStyles}
            className={`page-builder-container ${isDragOver ? 'drag-over' : ''}`}
            onDragOver={onElementDragOver ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              onElementDragOver(e, element.id);
            } : undefined}
            onDragLeave={onElementDragLeave ? (e) => {
              e.preventDefault();
              onElementDragLeave(e);
            } : undefined}
            onDrop={onElementDrop ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              onElementDrop(e, element.id);
            } : undefined}
          >
            {(!element.children || element.children.length === 0) && (
              <div className="text-center text-gray-500 py-12">
                <Layout className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium text-gray-600">Container Drop Zone</p>
                <p className="text-sm text-gray-500">Drop sections and elements here</p>
                <p className="text-xs text-blue-500 font-bold mt-2">
                  {isDragOver ? '🎯 DROP NOW!' : '🎯 Ready for sections...'}
                </p>
                <p className="text-xs text-gray-400 mt-1">ID: {element.id}</p>
              </div>
            )}
            {/* Render child sections/elements here */}
            {element.children && element.children.map((child) => {
              // Removed console.log to prevent render performance issues
              return renderChild ? renderChild(child) : (
                <ComponentRenderer
                  key={child.id}
                  element={child}
                  onElementDragOver={onElementDragOver}
                  onElementDragLeave={onElementDragLeave}
                  onElementDrop={onElementDrop}
                  dragOverElement={dragOverElement}
                  renderChild={renderChild}
                />
              );
            })}
          </div>
        );
      }

      case 'section': {
        const sectionStyles = {
          display: element.settings.display || 'block',
          width: element.settings.width || '100%',
          minHeight: element.settings.minHeight || '50px',
          margin: element.settings.margin ?
            `${element.settings.margin.top || 0}px ${element.settings.margin.right || 0}px ${element.settings.margin.bottom || 0}px ${element.settings.margin.left || 0}px` :
            '0',
          padding: element.settings.padding ?
            `${element.settings.padding.top || 15}px ${element.settings.padding.right || 15}px ${element.settings.padding.bottom || 15}px ${element.settings.padding.left || 15}px` :
            '15px',
          backgroundColor: element.settings.backgroundColor || 'transparent',
          border: element.settings.border?.width ?
            `${element.settings.border.width}px ${element.settings.border.style} ${element.settings.border.color}` :
            '1px dashed #d1d5db',
          borderRadius: element.settings.borderRadius || '0px',
          position: (element.settings.position as 'relative' | 'absolute' | 'fixed' | 'sticky' | 'static') || 'relative',
          opacity: element.settings.opacity || 1,
          transition: element.settings.transition || 'all 0.3s ease'
        };

        const isDragOver = dragOverElement === element.id;

        return (
          <section
            style={sectionStyles}
            className={`page-builder-section ${isDragOver ? 'drag-over' : ''}`}
            onDragOver={onElementDragOver ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              // Removed console.log to prevent render performance issues
              onElementDragOver(e, element.id);
            } : undefined}
            onDragLeave={onElementDragLeave ? (e) => {
              e.preventDefault();
              // Removed console.log to prevent render performance issues
              onElementDragLeave(e);
            } : undefined}
            onDrop={onElementDrop ? (e) => {
              e.preventDefault();
              e.stopPropagation();
              // Removed console.log to prevent render performance issues
              onElementDrop(e, element.id);
            } : undefined}
          >
            {(!element.children || element.children.length === 0) && (
              <div 
                className="text-center text-gray-400 py-8 border-2 border-dashed border-gray-300 rounded bg-gray-50" 
                style={{ 
                  pointerEvents: 'none',
                  minHeight: '80px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}
              >
                <p className="text-sm font-medium text-gray-600">Section Drop Zone</p>
                <p className="text-xs text-gray-500">Drop elements here</p>
                <p className="text-xs text-blue-500 font-bold">
                  {isDragOver ? '🎯 DROP NOW!' : '🎯 Ready for elements...'}
                </p>
                <p className="text-xs text-gray-400 mt-1">ID: {element.id}</p>
              </div>
            )}
            {/* Render child elements here */}
            {element.children && element.children.map((child) => {
              // Removed console.log to prevent render performance issues
              return renderChild ? renderChild(child) : (
                <ComponentRenderer
                  key={child.id}
                  element={child}
                  onElementDragOver={onElementDragOver}
                  onElementDragLeave={onElementDragLeave}
                  onElementDrop={onElementDrop}
                  dragOverElement={dragOverElement}
                  renderChild={renderChild}
                />
              );
            })}
          </section>
        );
      }

      // Basic Text Components
      case 'text': {
        return (
          <div 
            style={{ minHeight: '40px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            <p>{element.content.text || 'Sample text content'}</p>
          </div>
        );
      }

      case 'heading': {
        const level = element.content.level || 2;
        const headingProps = {
          children: element.content.text || 'Sample Heading',
          style: { minHeight: '40px', padding: '10px' }
        };

        const HeadingWrapper = ({ children }: { children: React.ReactNode }) => (
          <div style={headingProps.style} className="elementor-component-wrapper">
            {children}
          </div>
        );

        switch (level) {
          case 1: return <HeadingWrapper><h1>{headingProps.children}</h1></HeadingWrapper>;
          case 2: return <HeadingWrapper><h2>{headingProps.children}</h2></HeadingWrapper>;
          case 3: return <HeadingWrapper><h3>{headingProps.children}</h3></HeadingWrapper>;
          case 4: return <HeadingWrapper><h4>{headingProps.children}</h4></HeadingWrapper>;
          case 5: return <HeadingWrapper><h5>{headingProps.children}</h5></HeadingWrapper>;
          case 6: return <HeadingWrapper><h6>{headingProps.children}</h6></HeadingWrapper>;
          default: return <HeadingWrapper><h2>{headingProps.children}</h2></HeadingWrapper>;
        }
      }

      case 'paragraph': {
        return (
          <div 
            style={{ minHeight: '40px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            <p>{element.content.text || 'Sample paragraph text'}</p>
          </div>
        );
      }

      case 'button': {
        return (
          <div 
            style={{ minHeight: '40px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            <button 
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors"
              type="button"
            >
              {element.content.text || 'Button'}
            </button>
          </div>
        );
      }

      case 'link': {
        return (
          <div 
            style={{ minHeight: '40px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            <a href={element.content.url || '#'} className="text-blue-500 hover:underline">
              {element.content.text || 'Link Text'}
            </a>
          </div>
        );
      }

      // Media Components  
      case 'image': {
        return (
          <div 
            style={{ minHeight: '200px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            {element.content.src ? (
              <img 
                src={element.content.src} 
                alt={element.content.alt || 'Image'} 
                className="max-w-full h-auto"
              />
            ) : (
              <div className="border-2 border-dashed border-gray-300 p-8 text-center">
                <ImageIcon className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                <p className="text-gray-500">No image selected</p>
              </div>
            )}
          </div>
        );
      }

      case 'video': {
        return (
          <div 
            style={{ minHeight: '200px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            {element.content.src ? (
              <video controls className="w-full h-auto">
                <source src={element.content.src} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="border-2 border-dashed border-gray-300 p-8 text-center">
                <Video className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                <p className="text-gray-500">No video selected</p>
              </div>
            )}
          </div>
        );
      }

      // Form Components
      case 'input': {
        return (
          <div 
            style={{ minHeight: '40px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            <input
              type={element.content.type || 'text'}
              placeholder={element.content.placeholder || 'Enter text...'}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        );
      }

      case 'textarea': {
        return (
          <div 
            style={{ minHeight: '100px', padding: '10px' }}
            className="elementor-component-wrapper"
          >
            <textarea
              placeholder={element.content.placeholder || 'Enter your message...'}
              rows={element.content.rows || 4}
              className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        );
      }

      // Default fallback for unimplemented components
      default: {
        return (
          <div 
            style={{ 
              minHeight: '60px', 
              padding: '20px',
              border: '2px dashed #ef4444',
              borderRadius: '8px',
              backgroundColor: '#fef2f2'
            }}
            className="text-center"
          >
            <div className="text-red-600">
              <p className="font-semibold">{element.elementType}</p>
              <p className="text-sm">Component renderer not implemented</p>
            </div>
          </div>
        );
      }
    }
  };

  return renderContent();
}
