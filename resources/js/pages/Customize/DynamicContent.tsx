import React, { useState, useEffect, useCallback } from 'react';
import { Head, router } from '@inertiajs/react';
import { toast } from 'sonner';
import PageBuilderLayout from '@/layouts/page-builder-layout';
import AdvancedCanvas from '@/components/page-builder-components/AdvancedCanvas';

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

export default function CustomizeContentManager({
  contentType,
  content,
  isPublicTest = false
}: {
  contentType: any,
  content: any,
  isPublicTest?: boolean
}) {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialElements, setInitialElements] = useState<CanvasElement[]>([]);

  // Helper function to ensure elements have required AdvancedCanvas properties
  const ensureElementProperties = useCallback((element: Record<string, unknown>): CanvasElement => {
    return {
      ...element,
      id: element.id as string,
      type: element.type as string,
      elementType: element.elementType as string,
      content: element.content as Record<string, unknown> || {},
      settings: element.settings as Record<string, unknown> || {},
      isVisible: element.isVisible as boolean ?? true,
      isSelected: element.isSelected as boolean ?? false,
      position: (element.position as { x: number; y: number }) || { x: 50, y: 50 },
      size: (element.size as { width: number; height: number }) || { width: 300, height: 100 },
      rotation: (element.rotation as number) || 0,
      zIndex: (element.zIndex as number) || 0,
      children: element.children ? (element.children as Record<string, unknown>[]).map(ensureElementProperties) : []
    };
  }, []);

  const handleElementsChange = (newElements: CanvasElement[]) => {
    setElements(newElements);
    // Only set unsaved changes if elements are different from initial state
    const hasChanges = JSON.stringify(newElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleElementAdd = (elementType: string, elementData: Record<string, unknown>) => {
    console.log('Adding element:', elementType, elementData);
    // Convert elementData to CanvasElement and ensure properties
    const canvasElement = ensureElementProperties(elementData);
    // Add the new element to the elements array
    const newElements = [...elements, canvasElement];
    setElements(newElements);

    // Mark as having unsaved changes
    const hasChanges = JSON.stringify(newElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleElementSelect = (elementId: string) => {
    setSelectedElementId(elementId);
  };  const handleElementSettingsChange = (elementId: string, newSettings: Record<string, unknown>) => {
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

    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(updatedElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleElementContentChange = (elementId: string, newContent: Record<string, unknown>) => {
    console.log('=== DYNAMIC CONTENT - ELEMENT CONTENT CHANGE ===');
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
    console.log('Updated elements array:', updatedElements);
    setElements(updatedElements);

    // Check if elements are different from initial state
    const hasChanges = JSON.stringify(updatedElements) !== JSON.stringify(initialElements);
    setHasUnsavedChanges(hasChanges);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Determine the save URL based on whether it's a public test
      const saveUrl = isPublicTest
        ? `/admin/pagebuilder/test/content-manager/page/${content.id}/save`
        : `/admin/pagebuilder/content-manager/${contentType.slug}/${content.id}`;

      // Save to database via Inertia
      await router.post(saveUrl, {
        elements: JSON.stringify(elements),
        content_type: contentType.slug,
        content_id: content.id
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
    window.open(`/admin/content-manager/${contentType.slug}/${content.id}`, '_blank');
  };
  // Generate the correct back URL based on content type kind
  const getBackUrl = () => {
    if (contentType.kind === 'collection') {
      return `/admin/content-manager/collection/api::${contentType.api_id}`;
    } else {
      return `/admin/content-manager/single/api::${contentType.api_id}`;
    }
  };

  return (
    <PageBuilderLayout
      title={`Customize ${contentType.name}: ${content.title || content.name}`}
      backUrl={getBackUrl()}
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
        contentType={contentType.slug}
        contentId={content.id}
      />
    </PageBuilderLayout>
  );
}
