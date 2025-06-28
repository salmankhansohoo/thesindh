import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Eye, 
  EyeOff, 
  Copy, 
  Trash2, 
  Settings,
  Move,
  GripVertical,
  Image as ImageIcon,
  Layers
} from 'lucide-react';

interface CanvasElement {
  id: string;
  type: string;
  elementType: string;
  content: any;
  settings: any;
  children?: CanvasElement[];
  isVisible: boolean;
  isSelected: boolean;
}

interface CanvasProps {
  elements: CanvasElement[];
  onElementsChange: (elements: CanvasElement[]) => void;
  onElementSelect: (elementId: string) => void;
  selectedElementId?: string;
  contentType?: string;
  contentId?: number;
  onSectionAdd?: (section: any) => void;
}

export default function Canvas({ 
  elements, 
  onElementsChange, 
  onElementSelect, 
  selectedElementId,
  contentType,
  contentId,
  onSectionAdd
}: CanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [dragOverElement, setDragOverElement] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Cache key for this specific content
  const cacheKey = `pagebuilder_${contentType}_${contentId}`;

  // Load cached data on component mount
  useEffect(() => {
    const cachedData = localStorage.getItem(cacheKey);
    if (cachedData) {
      try {
        const parsedData = JSON.parse(cachedData);
        if (parsedData.elements && parsedData.elements.length > 0) {
          onElementsChange(parsedData.elements);
          console.log('Loaded cached page builder data:', parsedData.elements);
        }
      } catch (error) {
        console.error('Error loading cached data:', error);
        localStorage.removeItem(cacheKey);
      }
    }
  }, [cacheKey]);

  // Save to cache whenever elements change
  useEffect(() => {
    if (elements.length > 0) {
      const dataToCache = {
        elements,
        lastModified: new Date().toISOString(),
        contentType,
        contentId
      };
      localStorage.setItem(cacheKey, JSON.stringify(dataToCache));
      setHasUnsavedChanges(true);
      console.log('Cached page builder data:', dataToCache);
    } else {
      // If no elements, remove from cache
      localStorage.removeItem(cacheKey);
      setHasUnsavedChanges(false);
    }
  }, [elements, cacheKey, contentType, contentId]);

  // Clear cache when component unmounts (after successful save)
  const clearCache = () => {
    localStorage.removeItem(cacheKey);
    setHasUnsavedChanges(false);
    console.log('Cache cleared');
  };

  // Expose clearCache function to parent component
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).clearPageBuilderCache = clearCache;
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).clearPageBuilderCache;
      }
    };
  }, []);

  // Separate elements into header, content, and footer
  const headerElements = elements.filter(el => el.elementType === 'header');
  const footerElements = elements.filter(el => el.elementType === 'footer');
  const contentElements = elements.filter(el => el.elementType !== 'header' && el.elementType !== 'footer');

  const builtinSections = {
    headers: [
      {
        id: 'header-simple',
        name: 'Simple Header',
        description: 'Basic header with logo and navigation',
        preview: 'Simple Header',
        elements: [
          {
            id: 'header-container',
            type: 'element',
            elementType: 'header',
            content: {},
            settings: {
              backgroundColor: '#ffffff',
              padding: { top: 16, right: 24, bottom: 16, left: 24 },
              borderBottom: '1px solid #e5e7eb'
            },
            children: [
              {
                id: 'header-content',
                type: 'element',
                elementType: 'container',
                content: {},
                settings: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  maxWidth: '1200px',
                  margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' }
                },
                children: [
                  {
                    id: 'logo',
                    type: 'element',
                    elementType: 'heading',
                    content: { text: 'Your Logo' },
                    settings: {
                      fontSize: '1.5rem',
                      fontWeight: 'bold',
                      color: '#1f2937'
                    },
                    children: [],
                    isVisible: true,
                    isSelected: false
                  },
                  {
                    id: 'nav',
                    type: 'element',
                    elementType: 'container',
                    content: {},
                    settings: {
                      display: 'flex',
                      gap: '24px'
                    },
                    children: [
                      {
                        id: 'nav-link-1',
                        type: 'element',
                        elementType: 'text',
                        content: { text: 'Home' },
                        settings: {
                          color: '#374151',
                          cursor: 'pointer'
                        },
                        children: [],
                        isVisible: true,
                        isSelected: false
                      },
                      {
                        id: 'nav-link-2',
                        type: 'element',
                        elementType: 'text',
                        content: { text: 'About' },
                        settings: {
                          color: '#374151',
                          cursor: 'pointer'
                        },
                        children: [],
                        isVisible: true,
                        isSelected: false
                      },
                      {
                        id: 'nav-link-3',
                        type: 'element',
                        elementType: 'text',
                        content: { text: 'Contact' },
                        settings: {
                          color: '#374151',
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
      }
    ],
    footers: [
      {
        id: 'footer-simple',
        name: 'Simple Footer',
        description: 'Basic footer with links and copyright',
        preview: 'Simple Footer',
        elements: [
          {
            id: 'footer-container',
            type: 'element',
            elementType: 'footer',
            content: {},
            settings: {
              backgroundColor: '#1f2937',
              color: '#ffffff',
              padding: { top: 40, right: 24, bottom: 40, left: 24 }
            },
            children: [
              {
                id: 'footer-content',
                type: 'element',
                elementType: 'container',
                content: {},
                settings: {
                  maxWidth: '1200px',
                  margin: { top: 0, bottom: 0, left: 'auto', right: 'auto' },
                  textAlign: 'center'
                },
                children: [
                  {
                    id: 'footer-text',
                    type: 'element',
                    elementType: 'text',
                    content: { text: '© 2024 Your Company. All rights reserved.' },
                    settings: {
                      color: '#9ca3af'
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
    ]
  };

  const addSection = (section: any) => {
    console.log('Adding section:', section);
    if (!section || !section.elements) {
      console.warn('Invalid section data:', section);
      return;
    }

    const generateUniqueIds = (children: any[]): any[] => {
      return children.map(child => ({
        ...child,
        id: `${child.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        children: child.children ? generateUniqueIds(child.children) : undefined
      }));
    };

    const newElements = generateUniqueIds(section.elements);
    console.log('Generated new elements:', newElements);
    const updatedElements = [...elements, ...newElements];
    console.log('Updated elements after adding section:', updatedElements);
    onElementsChange(updatedElements);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    // Remove the blue overlay - just allow smooth dragging
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Remove the blue overlay when leaving
    setDragOverElement(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // If we're dropping on a specific element (container/grid), don't handle here
    if (dragOverElement) {
      setDragOverElement(null);
      return;
    }
    
    setDragOverElement(null);

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      
      if (data.type === 'element') {
        // Handle section elements differently
        if (data.elementType.startsWith('header-') || data.elementType.startsWith('footer-')) {
          const sectionType = data.elementType.startsWith('header-') ? 'header' : 'footer';
          const newElement: CanvasElement = {
            id: `section_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'element',
            elementType: sectionType,
            content: data.defaultContent || {},
            settings: data.defaultSettings || {},
            children: [],
            isVisible: true,
            isSelected: false
          };
          
          // Add section to the appropriate area
          onElementsChange([...elements, newElement]);
          console.log('Added section element:', newElement);
        } else {
          // Handle regular elements
          const newElement: CanvasElement = {
            id: `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'element',
            elementType: data.elementType,
            content: data.defaultContent || {},
            settings: data.defaultSettings || {},
            children: [],
            isVisible: true,
            isSelected: false
          };

          // Add to root level only if not dropping on a container
          onElementsChange([...elements, newElement]);
          console.log('Added element to root level:', newElement);
        }
      }
    } catch (error) {
      console.error('Error parsing drag data:', error);
    }
  };

  const addElementToContainer = (elements: CanvasElement[], containerId: string, newElement: CanvasElement): CanvasElement[] => {
    return elements.map(element => {
      if (element.id === containerId) {
        return {
          ...element,
          children: [...(element.children || []), newElement]
        };
      }
      if (element.children) {
        return {
          ...element,
          children: addElementToContainer(element.children, containerId, newElement)
        };
      }
      return element;
    });
  };

  const handleElementClick = (elementId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onElementSelect(elementId);
  };

  const toggleElementVisibility = (elementId: string) => {
    const updatedElements = updateElementVisibility(elements, elementId);
    onElementsChange(updatedElements);
  };

  const updateElementVisibility = (elements: CanvasElement[], elementId: string): CanvasElement[] => {
    return elements.map(element => {
      if (element.id === elementId) {
        return { ...element, isVisible: !element.isVisible };
      }
      if (element.children) {
        return {
          ...element,
          children: updateElementVisibility(element.children, elementId)
        };
      }
      return element;
    });
  };

  const duplicateElement = (elementId: string) => {
    const elementToDuplicate = findElement(elements, elementId);
    if (elementToDuplicate) {
      const duplicatedElement: CanvasElement = {
        ...elementToDuplicate,
        id: `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        isSelected: false
      };
      onElementsChange([...elements, duplicatedElement]);
    }
  };

  const deleteElement = (elementId: string) => {
    console.log('Deleting element:', elementId);
    console.log('Current elements:', elements);
    const updatedElements = removeElement(elements, elementId);
    console.log('Updated elements after delete:', updatedElements);
    onElementsChange(updatedElements);
  };

  const removeElement = (elements: CanvasElement[], elementId: string): CanvasElement[] => {
    return elements.filter(element => {
      if (element.id === elementId) {
        console.log('Removing element:', elementId);
        return false;
      }
      if (element.children && element.children.length > 0) {
        element.children = removeElement(element.children, elementId);
      }
      return true;
    });
  };

  const findElement = (elements: CanvasElement[], elementId: string): CanvasElement | null => {
    for (const element of elements) {
      if (element.id === elementId) {
        return element;
      }
      if (element.children) {
        const found = findElement(element.children, elementId);
        if (found) return found;
      }
    }
    return null;
  };

  const handleElementDragOver = (e: React.DragEvent, elementId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const element = findElement(elements, elementId);
    if (element && (element.elementType === 'container' || element.elementType === 'grid' || element.elementType === 'columns')) {
      setDragOverElement(elementId);
    }
  };

  const handleElementDrop = (e: React.DragEvent, elementId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverElement(null);
    
    console.log('Element drop handler called for:', elementId);
    
    const element = findElement(elements, elementId);
    if (element && (element.elementType === 'container' || element.elementType === 'grid' || element.elementType === 'columns')) {
      try {
        const data = JSON.parse(e.dataTransfer.getData('application/json'));
        if (data.type === 'element') {
          const newElement: CanvasElement = {
            id: `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type: 'element',
            elementType: data.elementType,
            content: data.defaultContent || {},
            settings: data.defaultSettings || {},
            children: [],
            isVisible: true,
            isSelected: false
          };
          
          const updatedElements = addElementToContainer(elements, elementId, newElement);
          onElementsChange(updatedElements);
          console.log('Added element to container:', elementId, newElement);
        }
      } catch (error) {
        console.error('Error parsing drag data:', error);
      }
    } else {
      console.log('Element is not a valid container:', elementId, element?.elementType);
    }
  };

  const renderElement = (element: CanvasElement, depth: number = 0): React.ReactNode => {
    const isSelected = selectedElementId === element.id;
    const isContainer = element.elementType === 'container' || element.elementType === 'grid' || element.elementType === 'columns';
    
    const elementStyle = {
      ...element.settings,
      position: 'relative' as const,
      minHeight: isContainer ? '100px' : 'auto',
      border: isSelected ? '2px solid #3b82f6' : '1px dashed #d1d5db',
      borderRadius: element.settings.borderRadius || '4px',
      padding: element.settings.padding || '8px',
      backgroundColor: element.settings.backgroundColor || (isContainer ? '#f9fafb' : 'transparent'),
      opacity: element.isVisible ? 1 : 0.5,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      marginBottom: '8px',
      width: '100%'
    };

    if (isContainer) {
      return (
        <div
          key={element.id}
          className={`canvas-element ${isSelected ? 'selected' : ''} container-element ${dragOverElement === element.id ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-300' : ''}`}
          style={{
            width: element.settings.width || '100%',
            maxWidth: element.settings.maxWidth || '1200px',
            backgroundColor: element.settings.backgroundColor || '#f9fafb',
            borderRadius: element.settings.borderRadius || '4px',
            border: element.settings.border?.width
              ? `${element.settings.border.width}px ${element.settings.border.style} ${element.settings.border.color}`
              : '1px dashed #d1d5db',
            padding: `${element.settings.padding?.top || 0}px ${element.settings.padding?.right || 0}px ${element.settings.padding?.bottom || 0}px ${element.settings.padding?.left || 0}px`,
            minHeight: '60px',
            marginBottom: '8px',
            position: 'relative',
            transition: 'all 0.2s ease',
            cursor: 'pointer'
          }}
          onClick={(e) => handleElementClick(element.id, e)}
          onDragOver={(e) => handleElementDragOver(e, element.id)}
          onDrop={(e) => handleElementDrop(e, element.id)}
          draggable
        >
          {/* Element Header */}
          <div className="element-header" style={{
            position: 'absolute',
            top: '-24px',
            left: '0',
            right: '0',
            height: '24px',
            backgroundColor: isSelected ? '#3b82f6' : '#6b7280',
            color: 'white',
            fontSize: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px',
            borderRadius: '4px 4px 0 0',
            opacity: isSelected ? 1 : 0.7,
            zIndex: 10
          }}>
            <div className="flex items-center space-x-1">
              <GripVertical className="h-3 w-3" />
              <span>{element.elementType}</span>
            </div>
            <div className="flex items-center space-x-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleElementVisibility(element.id);
                }}
                className="hover:bg-white/20 p-0.5 rounded"
              >
                {element.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  duplicateElement(element.id);
                }}
                className="hover:bg-white/20 p-0.5 rounded"
              >
                <Copy className="h-3 w-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteElement(element.id);
                }}
                className="hover:bg-white/20 p-0.5 rounded"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Container Content */}
          <div className="element-content" style={{ paddingTop: '24px' }}>
            {/* Always show children if they exist */}
            {element.children && element.children.length > 0 && (
              <div className="space-y-2 mb-4">
                {element.children.map(child => renderElement(child, depth + 1))}
              </div>
            )}
            
            {/* Always show drop zone indicator */}
            <div className="h-full flex items-center justify-center text-gray-400 min-h-[40px] border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <div className="text-center">
                <Plus className="h-6 w-6 mx-auto mb-2" />
                <p className="text-sm">Drop elements here</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={element.id}
        className={`canvas-element ${isSelected ? 'selected' : ''}`}
        style={elementStyle}
        onClick={(e) => handleElementClick(element.id, e)}
        onDragOver={(e) => handleElementDragOver(e, element.id)}
        onDrop={(e) => handleElementDrop(e, element.id)}
        draggable
      >
        {/* Element Header */}
        <div className="element-header" style={{
          position: 'absolute',
          top: '-24px',
          left: '0',
          right: '0',
          height: '24px',
          backgroundColor: isSelected ? '#3b82f6' : '#6b7280',
          color: 'white',
          fontSize: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 8px',
          borderRadius: '4px 4px 0 0',
          opacity: isSelected ? 1 : 0.7,
          zIndex: 10
        }}>
          <div className="flex items-center space-x-1">
            <GripVertical className="h-3 w-3" />
            <span>{element.elementType}</span>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleElementVisibility(element.id);
              }}
              className="hover:bg-white/20 p-0.5 rounded"
            >
              {element.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                duplicateElement(element.id);
              }}
              className="hover:bg-white/20 p-0.5 rounded"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                deleteElement(element.id);
              }}
              className="hover:bg-white/20 p-0.5 rounded"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Element Content */}
        <div className="element-content" style={{ paddingTop: '8px' }}>
          {renderElementContent(element)}
        </div>
      </div>
    );
  };

  const renderElementContent = (element: CanvasElement): React.ReactNode => {
    switch (element.elementType) {
      case 'heading':
        return (
          <div style={{
            fontSize: element.settings.fontSize || '2rem',
            fontWeight: element.settings.fontWeight || 'bold',
            color: element.settings.color || '#000000',
            textAlign: element.settings.textAlign || 'left'
          }}>
            {element.content.text || 'Your Heading Here'}
          </div>
        );
      
      case 'text':
        return (
          <div style={{
            fontSize: element.settings.fontSize || '1rem',
            fontWeight: element.settings.fontWeight || 'normal',
            color: element.settings.color || '#333333',
            textAlign: element.settings.textAlign || 'left',
            lineHeight: element.settings.lineHeight || 1.6
          }}>
            {element.content.text || 'Your paragraph text goes here...'}
          </div>
        );
      
      case 'image':
        return (
          <div style={{
            width: element.settings.width || '100%',
            height: element.settings.height || 'auto',
            backgroundColor: '#f3f4f6',
            border: '1px dashed #d1d5db',
            borderRadius: element.settings.borderRadius || '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100px'
          }}>
            {element.content.src ? (
              <img 
                src={element.content.src} 
                alt={element.content.alt || 'Image'} 
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  objectFit: element.settings.objectFit || 'cover'
                }}
              />
            ) : (
              <div className="text-center text-gray-500">
                <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                <p className="text-sm">Image Placeholder</p>
              </div>
            )}
          </div>
        );
      
      case 'button':
        return (
          <button style={{
            backgroundColor: element.settings.backgroundColor || '#3b82f6',
            color: element.settings.color || '#ffffff',
            padding: `${element.settings.padding?.top || 12}px ${element.settings.padding?.right || 24}px ${element.settings.padding?.bottom || 12}px ${element.settings.padding?.left || 24}px`,
            borderRadius: element.settings.borderRadius || '6px',
            fontSize: element.settings.fontSize || '1rem',
            fontWeight: element.settings.fontWeight || 'medium',
            border: 'none',
            cursor: 'pointer'
          }}>
            {element.content.text || 'Click Me'}
          </button>
        );
      
      case 'spacer':
        return (
          <div style={{
            height: element.settings.height || '50px',
            width: element.settings.width || '100%',
            backgroundColor: element.settings.backgroundColor || 'transparent'
          }} />
        );
      
      case 'divider':
        return (
          <div style={{
            height: element.settings.height || '1px',
            width: element.settings.width || '100%',
            backgroundColor: element.settings.backgroundColor || '#e5e7eb'
          }} />
        );
      
      default:
        return (
          <div className="text-center text-gray-500 p-4">
            <p className="text-sm">{element.elementType} Element</p>
            <p className="text-xs">Configure in settings panel</p>
          </div>
        );
    }
  };

  return (
    <div className="canvas-container h-full flex flex-col">
      {/* Canvas Area */}
      <div 
        ref={canvasRef}
        className="canvas-area flex-1 bg-gray-50 dark:bg-neutral-900 overflow-auto"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          backgroundImage: `
            linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px',
          minHeight: '100%'
        }}
      >
        {/* Header Section */}
        <div className="header-section min-h-[80px] bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700">
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              {headerElements.length === 0 && (
                <span className="text-xs text-gray-500">Drop header sections here</span>
              )}
            </div>
            {headerElements.length > 0 ? (
              <div className="space-y-2">
                {headerElements.map(element => renderElement(element))}
              </div>
            ) : (
              <div 
                className="h-16 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg transition-all duration-200 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.add('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                }}
                onDragLeave={(e) => {
                  e.currentTarget.classList.remove('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                }}
                onDrop={(e) => {
                  e.currentTarget.classList.remove('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                  handleDrop(e);
                }}
              >
                <div className="text-center">
                  <Plus className="h-6 w-6 mx-auto mb-2" />
                  <p className="text-sm">Add header from Elements</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Content Section */}
        <div className="content-section flex-1 min-h-[400px]">
          {contentElements.length === 0 && headerElements.length === 0 && footerElements.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-neutral-800 rounded-full flex items-center justify-center">
                    <Plus className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                    Start Building Your Page
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md">
                    Use the Elements panel on the left to add sections and elements to your page
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl">
                  <div className="p-4 bg-white dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-600">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Add a header section from Elements
                    </p>
                  </div>
                  <div className="p-4 bg-white dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-600">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Drag elements from the left sidebar
                    </p>
                  </div>
                  <div className="p-4 bg-white dark:bg-neutral-800 rounded-lg border border-gray-200 dark:border-neutral-600">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Add a footer section from Elements
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                {contentElements.length === 0 && (
                  <span className="text-xs text-gray-500">Drag elements here</span>
                )}
              </div>
              {contentElements.length > 0 ? (
                <div className="space-y-2">
                  {contentElements.map(element => renderElement(element))}
                </div>
              ) : (
                <div 
                  className="h-32 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg transition-all duration-200 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                  }}
                  onDragLeave={(e) => {
                    e.currentTarget.classList.remove('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                  }}
                  onDrop={(e) => {
                    e.currentTarget.classList.remove('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                    handleDrop(e);
                  }}
                >
                  <div className="text-center">
                    <Plus className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">Drop elements here</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Section */}
        <div className="footer-section min-h-[80px] bg-white dark:bg-neutral-800 border-t border-gray-200 dark:border-neutral-700">
          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              {footerElements.length === 0 && (
                <span className="text-xs text-gray-500">Drop footer sections here</span>
              )}
            </div>
            {footerElements.length > 0 ? (
              <div className="space-y-2">
                {footerElements.map(element => renderElement(element))}
              </div>
            ) : (
              <div 
                className="h-16 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg transition-all duration-200 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.add('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                }}
                onDragLeave={(e) => {
                  e.currentTarget.classList.remove('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                }}
                onDrop={(e) => {
                  e.currentTarget.classList.remove('border-blue-500', 'bg-blue-100', 'dark:bg-blue-900/20');
                  handleDrop(e);
                }}
              >
                <div className="text-center">
                  <Plus className="h-6 w-6 mx-auto mb-2" />
                  <p className="text-sm">Add footer from Elements</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 