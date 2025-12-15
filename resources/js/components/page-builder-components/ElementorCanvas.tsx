import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Settings,
  Move,
  GripVertical,
  Edit3,
  MoreHorizontal,
  MousePointer
} from 'lucide-react';
import ComponentRenderer from './renderers/ComponentRenderer';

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

export default function ElementorCanvas({
  elements,
  onElementsChange,
  onElementSelect,
  selectedElementId,
  contentType,
  contentId
}: CanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [dragOverElement, setDragOverElement] = useState<string | null>(null);
  const [hoveredElement, setHoveredElement] = useState<string | null>(null);
  const [isCanvasHovered, setIsCanvasHovered] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  // Debug mode only for test URLs
  const [debugMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname.includes('/test/');
    }
    return false;
  });

  // Helper functions - moved to top to avoid hoisting issues
  function findElementById(elements: CanvasElement[], id: string): CanvasElement | null {
    for (const element of elements) {
      if (element.id === id) return element;
      if (element.children) {
        const found = findElementById(element.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  function isStructuralElement(elementType: string): boolean {
    return ['container', 'section', 'row', 'column', 'grid-container', 'grid-item', 'flex-container', 'flex-item', 'inner-container'].includes(elementType);
  }

  function canDropElement(elementType: string, parentType: string): boolean {
    console.log(`=== CHECKING DROP VALIDATION ===`);
    console.log(`Checking canDrop: ${elementType} into ${parentType}`);
    
    // Layout Containers category - can ONLY contain other layout containers
    if (parentType === 'container') {
      const canDrop = ['section', 'row', 'column', 'inner-container'].includes(elementType);
      console.log(`Container drop result: ${canDrop} (allows: ONLY sections, rows, columns, inner-containers)`);
      return canDrop;
    }
    
    if (parentType === 'section') {
      // Sections can contain any element except containers and grid/flex containers
      const canDrop = !['container', 'grid-container', 'flex-container'].includes(elementType);
      console.log(`Section drop result: ${canDrop} (allows: basic elements, rows, columns, but no containers/grid/flex containers)`);
      return canDrop;
    }
    
    if (parentType === 'row') {
      // Rows can only contain columns
      const canDrop = ['column'].includes(elementType);
      console.log(`Row drop result: ${canDrop} (allows: only columns)`);
      return canDrop;
    }
    
    if (parentType === 'column') {
      // Columns can contain basic elements and some layout elements, but not containers/rows
      const canDrop = !['container', 'row', 'grid-container', 'flex-container'].includes(elementType);
      console.log(`Column drop result: ${canDrop} (allows: basic elements and inner containers, but no containers/rows/grid/flex containers)`);
      return canDrop;
    }
    
    if (parentType === 'inner-container') {
      // Inner containers can contain sections and basic elements
      const canDrop = ['section'].includes(elementType) || !isStructuralElement(elementType);
      console.log(`Inner container drop result: ${canDrop} (allows: sections and basic elements)`);
      return canDrop;
    }
    
    // Grid Systems category - strict hierarchy
    if (parentType === 'grid-container') {
      // Grid containers can ONLY contain grid items
      const canDrop = ['grid-item'].includes(elementType);
      console.log(`Grid container drop result: ${canDrop} (allows: ONLY grid-items)`);
      return canDrop;
    }
    
    if (parentType === 'grid-item') {
      // Grid items can contain basic elements and some layout elements, but no structural containers
      const canDrop = !['container', 'section', 'row', 'column', 'grid-container', 'grid-item', 'flex-container', 'flex-item'].includes(elementType);
      console.log(`Grid item drop result: ${canDrop} (allows: basic elements only, no structural elements)`);
      return canDrop;
    }
    
    // Flex Layout category - strict hierarchy
    if (parentType === 'flex-container') {
      // Flex containers can ONLY contain flex items
      const canDrop = ['flex-item'].includes(elementType);
      console.log(`Flex container drop result: ${canDrop} (allows: ONLY flex-items)`);
      return canDrop;
    }
    
    if (parentType === 'flex-item') {
      // Flex items can contain basic elements and some layout elements, but no structural containers
      const canDrop = !['container', 'section', 'row', 'column', 'grid-container', 'grid-item', 'flex-container', 'flex-item'].includes(elementType);
      console.log(`Flex item drop result: ${canDrop} (allows: basic elements only, no structural elements)`);
      return canDrop;
    }
    
    console.log(`Default drop result: true (unknown parent type: ${parentType})`);
    return true;
  }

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]); // Remove onElementsChange from dependencies to avoid infinite loop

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
      console.log('Cached page builder data:', dataToCache);
    } else {
      localStorage.removeItem(cacheKey);
    }
  }, [elements, cacheKey, contentType, contentId]);

  // Expose clearCache function
  useEffect(() => {
    const clearCache = () => {
      localStorage.removeItem(cacheKey);
      console.log('Cache cleared');
    };
    
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).clearPageBuilderCache = clearCache;
    }
    return () => {
      if (typeof window !== 'undefined') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (window as any).clearPageBuilderCache;
      }
    };
  }, [cacheKey]);

  // Canvas drag handlers
  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragOver(true);
  };

  const handleCanvasDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      console.log('Canvas drop data:', data);

      if (data) {
        // If dropping on empty canvas
        if (elements.length === 0) {
          // Force container as root if not dropping a container
          if (data.elementType !== 'container') {
            // Create container first, then section, then element
            const containerId = `container_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const sectionId = `section_${Date.now() + 1}_${Math.random().toString(36).substr(2, 9)}`;
            const elementId = `element_${Date.now() + 2}_${Math.random().toString(36).substr(2, 9)}`;

            const newContainer: CanvasElement = {
              id: containerId,
              type: 'container',
              elementType: 'container',
              content: {
                direction: 'vertical',
                gap: '0px',
                allowDropping: true,
                minHeight: '100px',
                sections: []
              },
              settings: {
                display: 'block',
                width: '100%',
                maxWidth: '1200px',
                minHeight: '100px',
                margin: { top: 0, right: 'auto', bottom: 0, left: 'auto' },
                padding: { top: 20, right: 20, bottom: 20, left: 20 },
                backgroundColor: 'transparent',
                borderRadius: '0px',
                position: 'relative'
              },
              children: [],
              isVisible: true,
              isSelected: false
            };

            if (data.elementType !== 'section') {
              // Create section for non-structural elements
              const newSection: CanvasElement = {
                id: sectionId,
                type: 'section',
                elementType: 'section',
                content: {
                  direction: 'vertical',
                  gap: '0px',
                  allowDropping: true,
                  elements: []
                },
                settings: {
                  display: 'block',
                  width: '100%',
                  minHeight: '50px',
                  margin: { top: 0, right: 0, bottom: 0, left: 0 },
                  padding: { top: 15, right: 15, bottom: 15, left: 15 },
                  backgroundColor: 'transparent',
                  borderRadius: '0px',
                  position: 'relative'
                },
                children: [],
                isVisible: true,
                isSelected: false
              };

              // Create the actual element
              const newElement: CanvasElement = {
                id: elementId,
                type: 'element',
                elementType: data.id || data.elementType || data.type,
                content: data.defaultContent ? { ...data.defaultContent } : {},
                settings: data.defaultSettings ? { ...data.defaultSettings } : {},
                children: [],
                isVisible: true,
                isSelected: false
              };

              newSection.children = [newElement];
              newContainer.children = [newSection];

              onElementsChange([newContainer]);
              onElementSelect(newElement.id);
              console.log('Created container > section > element structure');
            } else {
              // Just create container > section
              const newSection: CanvasElement = {
                id: sectionId,
                type: 'section',
                elementType: 'section',
                content: data.defaultContent ? { ...data.defaultContent } : {},
                settings: data.defaultSettings ? { ...data.defaultSettings } : {},
                children: [],
                isVisible: true,
                isSelected: false
              };

              newContainer.children = [newSection];
              onElementsChange([newContainer]);
              onElementSelect(newSection.id);
              console.log('Created container > section structure');
            }
          } else {
            // Create standalone container
            const newElement: CanvasElement = {
              id: `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              type: 'container',
              elementType: data.id || data.elementType || data.type,
              content: data.defaultContent ? { ...data.defaultContent } : {},
              settings: data.defaultSettings ? { ...data.defaultSettings } : {},
              children: [],
              isVisible: true,
              isSelected: false
            };

            onElementsChange([newElement]);
            onElementSelect(newElement.id);
            console.log('Created standalone container');
          }
        } else {
          // Canvas has elements - need to enforce hierarchy
          console.warn('Please drop elements into appropriate containers/sections');
          return;
        }
      }
    } catch (error) {
      console.error('Error parsing drop data:', error);
    }
  };

  // Element manipulation functions
  function deleteElement(elementId: string) {
    console.log('=== DELETING ELEMENT ===');
    console.log('Deleting element:', elementId);
    console.log('Current elements structure:', JSON.stringify(elements.map(el => ({ id: el.id, type: el.elementType, children: el.children?.map(c => ({ id: c.id, type: c.elementType })) })), null, 2));

    const removeElementById = (elements: CanvasElement[], id: string): CanvasElement[] => {
      return elements.filter(element => {
        if (element.id === id) {
          console.log('Found and removing element:', element.id, element.elementType);
          return false; // Exclude this element
        }
        if (element.children && element.children.length > 0) {
          // Recursively remove from children
          const updatedChildren = removeElementById(element.children, id);
          element.children = updatedChildren;
        }
        return true; // Keep this element
      });
    };

    const updatedElements = removeElementById([...elements], elementId);
    console.log('Updated elements after deletion:', JSON.stringify(updatedElements.map(el => ({ id: el.id, type: el.elementType, children: el.children?.map(c => ({ id: c.id, type: c.elementType })) })), null, 2));
    onElementsChange(updatedElements);
    
    if (selectedElementId === elementId) {
      onElementSelect('');
    }
    console.log('Element deleted successfully:', elementId);
  }

  function duplicateElement(elementId: string) {
    console.log('=== DUPLICATING ELEMENT ===');
    console.log('Duplicating element:', elementId);

    const duplicateElementRecursive = (elements: CanvasElement[], targetId: string): [CanvasElement[], boolean] => {
      const result: CanvasElement[] = [];
      let found = false;
      
      for (const element of elements) {
        result.push(element);
        
        if (element.id === targetId) {
          // Create a deep copy and update IDs
          const duplicatedElement: CanvasElement = JSON.parse(JSON.stringify(element));
          
          const updateIds = (el: CanvasElement): void => {
            el.id = `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            el.isSelected = false;
            if (el.children) {
              el.children.forEach(updateIds);
            }
          };
          
          updateIds(duplicatedElement);
          result.push(duplicatedElement);
          found = true;
          
          onElementSelect(duplicatedElement.id);
          console.log('Duplicated element:', targetId, '-> New ID:', duplicatedElement.id);
        } else if (element.children && element.children.length > 0) {
          // Recursively process children
          const [updatedChildren, childFound] = duplicateElementRecursive(element.children, targetId);
          if (childFound) {
            result[result.length - 1] = { ...element, children: updatedChildren };
            found = true;
          }
        }
      }
      
      return [result, found];
    };

    const [updatedElements] = duplicateElementRecursive(elements, elementId);
    onElementsChange(updatedElements);
  }

  function toggleElementVisibility(elementId: string) {
    const toggleVisibilityById = (elements: CanvasElement[], id: string): CanvasElement[] => {
      return elements.map(element => {
        if (element.id === id) {
          return { ...element, isVisible: !element.isVisible };
        }
        if (element.children && element.children.length > 0) {
          return {
            ...element,
            children: toggleVisibilityById(element.children, id)
          };
        }
        return element;
      });
    };

    const updatedElements = toggleVisibilityById(elements, elementId);
    onElementsChange(updatedElements);
    console.log('Toggled visibility for element:', elementId);
  }

  const handleElementClick = useCallback((elementId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('=== ELEMENT CLICK EVENT ===');
    console.log('Element clicked:', elementId);
    console.log('Event target:', e.target);
    console.log('Current target:', e.currentTarget);
    
    // Find the element to verify it exists
    const element = findElementById(elements, elementId);
    if (element) {
      console.log('Found element:', element.elementType, 'ID:', element.id);
      onElementSelect(elementId);
    } else {
      console.error('Element not found:', elementId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements, onElementSelect]); // Remove findElementById dependency to avoid circular reference

  const handleElementMouseEnter = useCallback((elementId: string) => {
    setHoveredElement(elementId);
  }, []);

  const handleElementMouseLeave = useCallback(() => {
    setHoveredElement(null);
  }, []);

  // ...existing code...

  // Render element with Elementor-style controls
  const renderElement = (element: CanvasElement): React.ReactNode => {
    // Removed console.log to prevent render performance issues
    
    const isSelected = selectedElementId === element.id;
    const isHovered = hoveredElement === element.id;
    const showControls = isSelected || isHovered;

    if (!element.isVisible) {
      return (
        <div
          key={element.id}
          className="hidden-element opacity-50 border-2 border-dashed border-gray-400 p-4 m-2 rounded relative bg-gray-100"
          onClick={(e) => handleElementClick(element.id, e)}
        >
          <div className="flex items-center justify-center text-gray-500 min-h-[60px]">
            <EyeOff className="h-4 w-4 mr-2" />
            <span className="text-sm">Hidden: {element.elementType}</span>
          </div>
        </div>
      );
    }

    const elementStyles = {
      margin: element.settings?.margin ?
        `${element.settings.margin.top || 0}px ${element.settings.margin.right || 0}px ${element.settings.margin.bottom || 0}px ${element.settings.margin.left || 0}px` :
        '0 0 20px 0',
      padding: element.settings?.padding ?
        `${element.settings.padding.top || 0}px ${element.settings.padding.right || 0}px ${element.settings.padding.bottom || 0}px ${element.settings.padding.left || 0}px` :
        '0',
      backgroundColor: element.settings?.backgroundColor || 'transparent',
      borderRadius: element.settings?.borderRadius || '0px',
      border: element.settings?.border?.width ?
        `${element.settings.border.width}px ${element.settings.border.style || 'solid'} ${element.settings.border.color || '#000'}` :
        'none',
      width: element.settings?.width || 'auto',
      height: element.settings?.height || 'auto',
      position: element.settings?.position || 'relative',
      zIndex: element.settings?.zIndex || 'auto',
      display: element.settings?.display || 'block',
      opacity: element.settings?.opacity || 1,
      minHeight: element.elementType === 'spacer' ? 'auto' : '40px',
      transition: 'all 0.2s ease'
    };

    return (
      <div
        key={element.id}
        className={`elementor-element relative group ${isSelected ? 'elementor-element-selected' : ''}`}
        style={elementStyles}
        onClick={(e) => handleElementClick(element.id, e)}
        onMouseEnter={() => handleElementMouseEnter(element.id)}
        onMouseLeave={handleElementMouseLeave}
      >
        {/* Elementor-style selection outline */}
        {isSelected && (
          <div className="elementor-selection-outline absolute inset-0 border-2 border-blue-500 pointer-events-none z-20" />
        )}

        {/* Hover outline */}
        {isHovered && !isSelected && (
          <div className="elementor-hover-outline absolute inset-0 border-2 border-blue-300 pointer-events-none z-20" />
        )}

        {/* Element controls toolbar */}
        {showControls && (
          <div
            className="elementor-controls absolute -top-8 left-0 right-0 z-30"
            onMouseEnter={() => handleElementMouseEnter(element.id)}
            onMouseLeave={handleElementMouseLeave}
          >
            <div className="bg-blue-600 text-white text-xs px-2 py-1 rounded-t flex items-center justify-between shadow-lg">
              <div className="flex items-center space-x-2">
                <div
                  className="cursor-move"
                  draggable={true}
                  onDragStart={(e) => {
                    e.stopPropagation();
                    const dragData = {
                      type: 'existing-element',
                      elementId: element.id,
                      element: element
                    };
                    e.dataTransfer.setData('application/json', JSON.stringify(dragData));
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                >
                  <GripVertical className="h-3 w-3" />
                </div>
                <span className="font-medium">{element.elementType.toUpperCase()}</span>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onElementSelect(element.id);
                  }}
                  className="hover:bg-blue-700 p-1 rounded transition-colors"
                  title="Edit"
                >
                  <Edit3 className="h-3 w-3" />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateElement(element.id);
                  }}
                  className="hover:bg-blue-700 p-1 rounded transition-colors"
                  title="Duplicate"
                >
                  <Copy className="h-3 w-3" />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleElementVisibility(element.id);
                  }}
                  className="hover:bg-blue-700 p-1 rounded transition-colors"
                  title="Toggle Visibility"
                >
                  {element.isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteElement(element.id);
                  }}
                  className="hover:bg-red-600 p-1 rounded transition-colors"
                  title="Delete"
                >
                  <Trash2 className="h-3 w-3" />
                </button>

                <button
                  className="hover:bg-blue-700 p-1 rounded transition-colors"
                  title="More Options"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Element content */}
        <div className="elementor-element-content relative z-10">
          <ComponentRenderer
            element={element}
            onElementDragOver={handleElementDragOver}
            onElementDragLeave={handleElementDragLeave}
            onElementDrop={handleElementDrop}
            dragOverElement={dragOverElement}
            renderChild={renderElement}
          />
        </div>

        {/* Add element button when hovered/selected */}
        {showControls && (
          <div className="elementor-add-element absolute -bottom-4 left-1/2 transform -translate-x-1/2 z-30">
            <button
              onClick={(e) => {
                e.stopPropagation();
                // Show add element modal or inline add functionality
                console.log('Add element after:', element.id);
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-1 shadow-lg transition-colors"
              title="Add Element"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Element drop handlers for containers/sections
  const handleElementDragOver = (e: React.DragEvent, elementId: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    setDragOverElement(elementId);
    console.log('=== DRAG OVER EVENT ===');
    console.log('Element drag over:', elementId);
    console.log('Event target:', e.target);
    console.log('Current target:', e.currentTarget);
  };

  const handleElementDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Don't stop propagation here to allow parent elements to handle it
    console.log('=== DRAG LEAVE EVENT ===');
    console.log('Element drag leave');
    
    // Only clear drag over if we're actually leaving the element (not entering a child)
    const relatedTarget = e.relatedTarget as Element;
    const currentTarget = e.currentTarget as Element;
    
    if (!relatedTarget || !currentTarget.contains(relatedTarget)) {
      setDragOverElement(null);
      console.log('Cleared drag over element');
    }
  };

  const handleElementDrop = (e: React.DragEvent, parentElementId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverElement(null);

    console.log('=== DROP EVENT DEBUG ===');
    console.log('handleElementDrop called with parentElementId:', parentElementId);
    console.log('Elements structure:', elements.map(el => ({ id: el.id, type: el.elementType, children: el.children?.map(c => ({ id: c.id, type: c.elementType })) })));

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      console.log('Element drop data:', data, 'Parent:', parentElementId);

      if (data) {
        const parentElement = findElementById(elements, parentElementId);
        if (!parentElement) {
          console.error('Parent element not found:', parentElementId);
          return;
        }

        console.log('Found parent element:', parentElement.elementType);

        if (data.type === 'existing-element') {
          // Moving an existing element
          const elementToMove = data.element;
          if (!elementToMove || elementToMove.id === parentElementId) {
            console.warn('Invalid element to move or same parent');
            return;
          }

          // Check if target is a child of the element being moved (prevent dropping parent into child)
          if (isDescendant(elementToMove, parentElementId)) {
            console.warn('Cannot move element into its own descendant');
            return;
          }

          // Validate drop
          const canDrop = canDropElement(elementToMove.elementType, parentElement.elementType);
          if (!canDrop) {
            console.warn(`Cannot drop ${elementToMove.elementType} into ${parentElement.elementType}`);
            return;
          }

          // Remove element from its current position
          const elementsWithoutMoved = removeElementById(elements, elementToMove.id);

          // Add element to new position
          let updatedElements;
          if (parentElement.elementType === 'container' && !isStructuralElement(elementToMove.elementType)) {
            // Create a new section for non-structural elements dropped into containers
            const sectionId = `section_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const newSection: CanvasElement = {
              id: sectionId,
              type: 'section',
              elementType: 'section',
              content: {
                direction: 'vertical',
                gap: '0px',
                allowDropping: true,
                elements: []
              },
              settings: {
                display: 'block',
                width: '100%',
                minHeight: '50px',
                margin: { top: 0, right: 0, bottom: 0, left: 0 },
                padding: { top: 15, right: 15, bottom: 15, left: 15 },
                backgroundColor: 'transparent',
                borderRadius: '0px',
                position: 'relative'
              },
              children: [elementToMove],
              isVisible: true,
              isSelected: false
            };
            updatedElements = addElementToParent(elementsWithoutMoved, parentElementId, newSection);
            console.log('Created new section for moved element in container');
          } else {
            updatedElements = addElementToParent(elementsWithoutMoved, parentElementId, elementToMove);
            console.log('Moved element directly to parent');
          }

          onElementsChange(updatedElements);
          onElementSelect(elementToMove.id);
          console.log('Moved existing element successfully');
        } else {
          // Adding a new element from sidebar
          const elementType = data.id || data.elementType || data.type;
          console.log('=== ADDING NEW ELEMENT FROM SIDEBAR ===');
          console.log('Element type:', elementType);
          console.log('Parent element:', parentElement.elementType, parentElement.id);
          
          const canDrop = canDropElement(elementType, parentElement.elementType);
          if (!canDrop) {
            console.warn(`Cannot drop ${elementType} into ${parentElement.elementType}`);
            return;
          }

          const newElementId = `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          const newElement: CanvasElement = {
            id: newElementId,
            type: 'element',
            elementType: elementType,
            content: data.defaultContent ? { ...data.defaultContent } : {},
            settings: data.defaultSettings ? { ...data.defaultSettings } : {},
            children: [],
            isVisible: true,
            isSelected: false
          };

          console.log('Created new element:', newElement);

          // If dropping non-structural element into container, create section first
          if (parentElement.elementType === 'container' && !isStructuralElement(elementType)) {
            const sectionId = `section_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const newSection: CanvasElement = {
              id: sectionId,
              type: 'section',
              elementType: 'section',
              content: {
                direction: 'vertical',
                gap: '0px',
                allowDropping: true,
                elements: []
              },
              settings: {
                display: 'block',
                width: '100%',
                minHeight: '50px',
                margin: { top: 0, right: 0, bottom: 0, left: 0 },
                padding: { top: 15, right: 15, bottom: 15, left: 15 },
                backgroundColor: 'transparent',
                borderRadius: '0px',
                position: 'relative'
              },
              children: [newElement],
              isVisible: true,
              isSelected: false
            };

            const updatedElements = addElementToParent(elements, parentElementId, newSection);
            onElementsChange(updatedElements);
            onElementSelect(newElement.id);
            console.log('Added element to new section in container - Element ID:', newElement.id);
          } else {
            // Direct drop
            const updatedElements = addElementToParent(elements, parentElementId, newElement);
            onElementsChange(updatedElements);
            onElementSelect(newElement.id);
            console.log('Added element directly to parent - Element ID:', newElement.id);
          }
        }
      }
    } catch (error) {
      console.error('Error parsing element drop data:', error);
    }
  };

  // Helper functions

  // Helper functions for element operations
  const addElementToParent = (elements: CanvasElement[], parentId: string, newElement: CanvasElement): CanvasElement[] => {
    return elements.map(element => {
      if (element.id === parentId) {
        return {
          ...element,
          children: [...(element.children || []), newElement]
        };
      }
      if (element.children) {
        return {
          ...element,
          children: addElementToParent(element.children, parentId, newElement)
        };
      }
      return element;
    });
  };

  const removeElementById = (elements: CanvasElement[], elementId: string): CanvasElement[] => {
    return elements.filter(element => {
      if (element.id === elementId) {
        return false;
      }
      if (element.children) {
        element.children = removeElementById(element.children, elementId);
      }
      return true;
    });
  };

  const isDescendant = (ancestor: CanvasElement, descendantId: string): boolean => {
    if (!ancestor.children) return false;

    for (const child of ancestor.children) {
      if (child.id === descendantId) {
        return true;
      }
      if (isDescendant(child, descendantId)) {
        return true;
      }
    }
    return false;
  };

  return (
    <div className="elementor-canvas h-full flex flex-col bg-gray-50">
      {/* Canvas Header */}
      <div className="canvas-header bg-white border-b border-gray-200 p-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Canvas</h2>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-500">
              {elements.length} element{elements.length !== 1 ? 's' : ''}
            </span>
            {selectedElementId && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                <MousePointer className="h-3 w-3" />
                <span>Element Selected</span>
              </div>
            )}
            {dragOverElement && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                <span>Drag Over: {dragOverElement}</span>
              </div>
            )}
          </div>
        </div>
        {debugMode && (
          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
            <strong>Debug Mode:</strong> DragOver: {dragOverElement || 'None'} | Selected: {selectedElementId || 'None'} | Elements: {elements.length}
          </div>
        )}
      </div>

      {/* Canvas Content */}
      <div
        ref={canvasRef}
        className={`canvas-content flex-1 overflow-auto p-6 transition-all ${isDragOver ? 'bg-blue-50 border-2 border-dashed border-blue-300' : ''}`}
        onDragOver={handleCanvasDragOver}
        onDragLeave={handleCanvasDragLeave}
        onDrop={handleCanvasDrop}
        onMouseEnter={() => setIsCanvasHovered(true)}
        onMouseLeave={() => setIsCanvasHovered(false)}
        onClick={() => onElementSelect('')}
      >
        <div className="canvas-inner min-h-full relative">
          {elements.length === 0 ? (
            /* Empty state */
            <div className={`empty-canvas flex flex-col items-center justify-center h-96 border-2 border-dashed rounded-lg bg-white transition-all ${isDragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300'}`}>
              <div className="text-center">
                <Plus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Start Building Your Page</h3>
                <p className="text-gray-500 mb-4">Drag elements from the sidebar to start building your page</p>
                <div className="text-sm text-gray-400">
                  {isDragOver ? 'Drop your element here!' : 'Or click the + button to add your first element'}
                </div>
              </div>
            </div>
          ) : (
            /* Render elements */
            <div className="canvas-elements space-y-0">
              {elements.map((element) => renderElement(element))}

              {/* Add element at bottom */}
              {isCanvasHovered && (
                <div className="add-element-bottom flex justify-center mt-8">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log('Add element at bottom');
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg transition-all transform hover:scale-110"
                    title="Add Element"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Canvas Footer */}
      <div className="canvas-footer bg-white border-t border-gray-200 p-3 flex-shrink-0">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center space-x-4">
            <span>Canvas ready for editing</span>
            {isDragOver && (
              <span className="text-blue-600 font-medium">Ready to drop element!</span>
            )}
          </div>
          <div>Click elements to configure, drag from sidebar to add</div>
        </div>
      </div>

      {/* Custom CSS for Elementor-like styling */}
      <style>{`
        .elementor-element {
          transition: all 0.2s ease;
        }

        .elementor-element:hover {
          cursor: pointer;
        }

        .elementor-selection-outline {
          animation: pulse-border 2s infinite;
          border-style: solid !important;
        }

        .elementor-hover-outline {
          opacity: 0.7;
          border-style: solid !important;
        }

        .elementor-controls {
          animation: slideDown 0.2s ease;
        }

        @keyframes pulse-border {
          0%, 100% { border-color: #3b82f6; }
          50% { border-color: #60a5fa; }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .elementor-element-content {
          position: relative;
          z-index: 1;
        }

        .elementor-element-content > * {
          pointer-events: auto;
        }

        .canvas-elements > .elementor-element:last-child {
          margin-bottom: 0;
        }

        .empty-canvas {
          min-height: calc(100vh - 200px);
        }

        .drag-over {
          border-color: #3b82f6 !important;
          background-color: rgba(59, 130, 246, 0.05) !important;
          transform: scale(1.02);
          transition: all 0.2s ease;
        }

        .page-builder-container.drag-over,
        .page-builder-section.drag-over {
          border-style: solid !important;
        }
      `}</style>
    </div>
  );
}
