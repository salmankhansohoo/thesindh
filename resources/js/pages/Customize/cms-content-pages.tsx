import React, { useState, useEffect, useCallback } from 'react';
import { Head, router } from '@inertiajs/react';
import { toast } from 'sonner';
import PageBuilderLayout from '@/layouts/page-builder-layout';
import AdvancedCanvas from '@/components/page-builder-components/AdvancedCanvas';

// Extend Window interface for page builder cache function
interface WindowWithPageBuilderCache extends Window {
  clearPageBuilderCache?: () => void;
}

interface CanvasElement {
  id: string;
  type: string;
  elementType: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  children?: CanvasElement[];
  isVisible: boolean;
  isSelected: boolean;
  position: { x: number; y: number };
  size: { width: number; height: number };
  rotation?: number;
  zIndex?: number;
}

interface ContentManagerProps {
  entry: {
    id: number;
    title?: string;
    name?: string;
    page_builder_data?: {
      elements?: string;
      content?: {
        elements?: string | unknown[];
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  contentType?: {
    singular_name?: string;
    api_id?: string;
    slug?: string;
    [key: string]: unknown;
  };
  builderData?: {
    id: number;
    content?: {
      elements?: string | unknown[];
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
}

export default function CustomizeContentManager({ entry, contentType, builderData }: ContentManagerProps) {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialElements, setInitialElements] = useState<CanvasElement[]>([]);

  // Local storage key for this specific content
  const localStorageKey = `pagebuilder_${contentType?.slug}_${entry.id}`;

  // Helper function to ensure elements have required AdvancedCanvas properties
  const ensureElementProperties = useCallback((element: Record<string, unknown>): CanvasElement => {
    // Ensure we have a valid ID
    const elementId = element.id as string || `element_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      ...element,
      id: elementId,
      type: element.type as string || 'element',
      elementType: element.elementType as string || element.type as string || 'text',
      content: element.content as Record<string, unknown> || {},
      settings: element.settings as Record<string, unknown> || {},
      isVisible: element.isVisible as boolean ?? true,
      isSelected: element.isSelected as boolean ?? false,
      position: (element.position as { x: number; y: number }) || { x: 100, y: 100 },
      size: (element.size as { width: number; height: number }) || { width: 300, height: 150 },
      rotation: (element.rotation as number) || 0,
      zIndex: (element.zIndex as number) || 0,
      children: element.children ? (element.children as Record<string, unknown>[]).map(ensureElementProperties) : []
    };
  }, []);

  // Helper function to save to local storage
  const saveToLocalStorage = useCallback((elementsData: CanvasElement[]) => {
    try {
      localStorage.setItem(localStorageKey, JSON.stringify(elementsData));
      console.log('Saved to local storage:', elementsData);
    } catch (error) {
      console.error('Error saving to local storage:', error);
    }
  }, [localStorageKey]);

  // Helper function to load from local storage
  const loadFromLocalStorage = useCallback((): CanvasElement[] | null => {
    try {
      const saved = localStorage.getItem(localStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log('Loaded from local storage:', parsed);
        return Array.isArray(parsed) ? parsed.map(ensureElementProperties) : null;
      }
    } catch (error) {
      console.error('Error loading from local storage:', error);
    }
    return null;
  }, [localStorageKey, ensureElementProperties]);

  // Load initial data from entry if available
  useEffect(() => {
    console.log('=== LOADING INITIAL DATA ===');
    console.log('Entry:', entry);
    console.log('Builder data:', builderData);
    
    // First, check if there are local storage changes
    const localStorageElements = loadFromLocalStorage();
    if (localStorageElements && localStorageElements.length > 0) {
      console.log('Loading elements from local storage:', localStorageElements);
      setElements(localStorageElements);
      setInitialElements(localStorageElements);
      console.log('Successfully loaded', localStorageElements.length, 'elements from local storage');
      return;
    }
    
    // If no local storage, try different data sources for page builder elements
    let elementsData = null;
    
    // Option 1: Direct page_builder_data elements
    if (entry.page_builder_data && entry.page_builder_data.elements) {
      console.log('Found elements in entry.page_builder_data.elements');
      elementsData = entry.page_builder_data.elements;
    }
    // Option 2: page_builder_data content elements  
    else if (entry.page_builder_data && entry.page_builder_data.content && entry.page_builder_data.content.elements) {
      console.log('Found elements in entry.page_builder_data.content.elements');
      elementsData = entry.page_builder_data.content.elements;
    }
    // Option 3: builderData content elements
    else if (builderData && builderData.content && builderData.content.elements) {
      console.log('Found elements in builderData.content.elements');
      elementsData = builderData.content.elements;
    }
    
    if (elementsData) {
      try {
        // Parse if string, use directly if already object
        const parsedElements = typeof elementsData === 'string' ? JSON.parse(elementsData) : elementsData;
        console.log('Parsed elements:', parsedElements);
        
        const normalizedElements = Array.isArray(parsedElements) ? parsedElements.map(ensureElementProperties) : [];
        console.log('Normalized elements:', normalizedElements);
        
        setElements(normalizedElements);
        setInitialElements(normalizedElements);
        console.log('Successfully loaded', normalizedElements.length, 'elements');
      } catch (error) {
        console.error('Error parsing page builder data:', error);
      }
    } else {
      console.log('No page builder elements found - starting with empty canvas');
    }
  }, [entry, builderData, ensureElementProperties, loadFromLocalStorage]);

  const handleElementsChange = (newElements: CanvasElement[]) => {
    console.log('Elements changed:', newElements);
    setElements(newElements);
    
    // Save to local storage for immediate persistence
    saveToLocalStorage(newElements);
    
    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(newElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
    console.log('Has unsaved changes:', hasChanges);
  };

  const handleElementSelect = (elementId: string) => {
    console.log('Element selected:', elementId);
    setSelectedElementId(elementId);
  };

  const handleElementSettingsChange = (elementId: string, newSettings: Record<string, unknown>) => {
    console.log('Element settings changed:', elementId, newSettings);
    
    const updateElementSettings = (elements: CanvasElement[], targetId: string, settings: Record<string, unknown>): CanvasElement[] => {
      return elements.map(element => {
        if (element.id === targetId) {
          return {
            ...element,
            settings: { ...element.settings, ...settings }
          };
        }
        if (element.children) {
          return {
            ...element,
            children: updateElementSettings(element.children, targetId, settings)
          };
        }
        return element;
      });
    };

    const updatedElements = updateElementSettings(elements, elementId, newSettings);
    setElements(updatedElements);
    
    // Save to local storage for immediate persistence
    saveToLocalStorage(updatedElements);
    
    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(updatedElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleElementAdd = (elementType: string, elementData: Record<string, unknown>) => {
    console.log('=== CMS CONTENT PAGES - ELEMENT ADD ===');
    console.log('Element type:', elementType);
    console.log('Raw element data:', elementData);
    
    // Convert elementData to CanvasElement and ensure properties
    const canvasElement = ensureElementProperties(elementData);
    console.log('Processed canvas element:', canvasElement);
    
    // Add the new element to the elements array
    const newElements = [...elements, canvasElement];
    console.log('All elements after add:', newElements);
    
    setElements(newElements);

    // Save to local storage for immediate persistence
    saveToLocalStorage(newElements);

    // Mark as having unsaved changes
    const hasChanges = JSON.stringify(newElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
    
    // Auto-select the new element
    setSelectedElementId(canvasElement.id);
    console.log('Selected new element:', canvasElement.id);
  };

  const handleElementContentChange = (elementId: string, newContent: Record<string, unknown>) => {
    console.log('=== CMS CONTENT PAGES - ELEMENT CONTENT CHANGE ===');
    console.log('Element content changed:', elementId, newContent);

    const updateElementContent = (elements: CanvasElement[], targetId: string, content: Record<string, unknown>): CanvasElement[] => {
      return elements.map(element => {
        if (element.id === targetId) {
          console.log('Found element to update content:', element.id, 'Old content:', element.content, 'New content:', content);
          return {
            ...element,
            content: { ...element.content, ...content }
          };
        }
        if (element.children) {
          return {
            ...element,
            children: updateElementContent(element.children, targetId, content)
          };
        }
        return element;
      });
    };

    const updatedElements = updateElementContent(elements, elementId, newContent);
    setElements(updatedElements);

    // Save to local storage for immediate persistence
    saveToLocalStorage(updatedElements);

    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(updatedElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      console.log('Saving elements:', elements);
      
      // Save to database via Inertia - use the correct pagebuilder route
      await router.post(`/admin/pagebuilder/content-manager/${contentType?.slug}/${entry.id}`, {
        elements: JSON.stringify(elements),
        content_type: contentType?.slug,
        content_id: entry.id
      }, {
        onSuccess: () => {
          // Clear local storage after successful save so future loads come from backend
          localStorage.removeItem(localStorageKey);
          
          // Clear cache after successful save
          if (typeof window !== 'undefined') {
            (window as WindowWithPageBuilderCache).clearPageBuilderCache?.();
          }
          console.log('Page builder data saved successfully');
          setHasUnsavedChanges(false);
          setInitialElements([...elements]); // Update initial state after save
        },
        onError: (errors) => {
          console.error('Error saving page builder data:', errors);
          toast.error('Error saving content. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error saving content:', error);
      toast.error('Error saving content. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    // Open preview in new window/tab
    window.open(`/admin/content/${contentType?.slug}/${entry.id}/preview`, '_blank');
  };

  const entryTitle = entry?.title || entry?.name || entry?.id;
  const contentTypeName = contentType?.singular_name || 'Entry';

  return (
    <PageBuilderLayout
      title={`Customize ${contentTypeName}: ${entryTitle}`}
      backUrl={`/admin/content/${contentType?.slug}/${entry.id}`}
      onSave={handleSave}
      onPreview={handlePreview}
      isSaving={isSaving}
      showSaveButton={true}
      showPreviewButton={true}
      hasUnsavedChanges={hasUnsavedChanges}
      selectedElementId={selectedElementId}
      elements={elements}
      onElementSettingsChange={handleElementSettingsChange}
      onElementContentChange={handleElementContentChange}
      onElementAdd={handleElementAdd}
    >
      <AdvancedCanvas
        elements={elements}
        onElementsChange={handleElementsChange}
        onElementSelect={handleElementSelect}
        selectedElementId={selectedElementId}
        contentType={contentType?.slug || 'dynamic'}
        contentId={entry.id}
      />
    </PageBuilderLayout>
  );
}