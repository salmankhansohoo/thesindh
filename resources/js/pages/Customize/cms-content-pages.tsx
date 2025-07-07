import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import PageBuilderLayout from '@/layouts/page-builder-layout';
import Canvas from '@/components/page-builder-components/Canvas';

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

interface ContentManagerProps {
  entry: {
    id: number;
    title?: string;
    name?: string;
    page_builder_data?: {
      elements?: string;
    };
    [key: string]: any;
  };
  contentType?: {
    singular_name?: string;
    api_id?: string;
    slug?: string;
    [key: string]: any;
  };
  builderData?: {
    id: number;
    content: any;
    [key: string]: any;
  };
}

export default function CustomizeContentManager({ entry, contentType, builderData }: ContentManagerProps) {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialElements, setInitialElements] = useState<CanvasElement[]>([]);

  // Load initial data from entry if available
  useEffect(() => {
    if (entry.page_builder_data && entry.page_builder_data.elements) {
      try {
        const parsedElements = JSON.parse(entry.page_builder_data.elements);
        setElements(parsedElements);
        setInitialElements(parsedElements);
        console.log('Loaded initial elements from entry:', parsedElements);
      } catch (error) {
        console.error('Error parsing page builder data:', error);
      }
    }
  }, [entry]);

  const handleElementsChange = (newElements: CanvasElement[]) => {
    console.log('Elements changed:', newElements);
    setElements(newElements);
    
    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(newElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
    console.log('Has unsaved changes:', hasChanges);
  };

  const handleElementSelect = (elementId: string) => {
    console.log('Element selected:', elementId);
    setSelectedElementId(elementId);
  };

  const handleElementSettingsChange = (elementId: string, newSettings: any) => {
    console.log('Element settings changed:', elementId, newSettings);
    
    const updateElementSettings = (elements: CanvasElement[], targetId: string, settings: any): CanvasElement[] => {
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
    
    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(updatedElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      console.log('Saving elements:', elements);
      
      // Save to database via Inertia
      await router.post(`/admin/content/${contentType?.slug}/${entry.id}/pagebuilder`, {
        elements: JSON.stringify(elements),
        content_type: contentType?.slug,
        content_id: entry.id
      }, {
        onSuccess: () => {
          // Clear cache after successful save
          if (typeof window !== 'undefined' && (window as any).clearPageBuilderCache) {
            (window as any).clearPageBuilderCache();
          }
          console.log('Page builder data saved successfully');
          setHasUnsavedChanges(false);
          setInitialElements([...elements]); // Update initial state after save
        },
        onError: (errors) => {
          console.error('Error saving page builder data:', errors);
          alert('Error saving content. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error saving content:', error);
      alert('Error saving content. Please try again.');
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
    >
      <Canvas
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