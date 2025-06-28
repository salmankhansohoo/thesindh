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

export default function CustomizePost({ post }: { post: any }) {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialElements, setInitialElements] = useState<CanvasElement[]>([]);

  // Load initial data from post if available
  useEffect(() => {
    if (post.page_builder_data && post.page_builder_data.elements) {
      try {
        const parsedElements = JSON.parse(post.page_builder_data.elements);
        setElements(parsedElements);
        setInitialElements(parsedElements);
        console.log('Loaded initial elements from post:', parsedElements);
      } catch (error) {
        console.error('Error parsing page builder data:', error);
      }
    }
  }, [post]);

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
      await router.post(`/admin/posts/${post.id}/pagebuilder`, {
        elements: JSON.stringify(elements),
        content_type: 'post',
        content_id: post.id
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
          alert('Error saving post. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error saving post:', error);
      alert('Error saving post. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = () => {
    // Open preview in new window/tab
    window.open(`/admin/posts/${post.id}/preview`, '_blank');
  };

  return (
    <PageBuilderLayout
      title={`Customize Post: ${post.title}`}
      backUrl={`/admin/posts/${post.id}`}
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
        contentType="post"
        contentId={post.id}
      />
    </PageBuilderLayout>
  );
} 