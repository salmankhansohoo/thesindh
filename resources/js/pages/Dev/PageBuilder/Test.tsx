import React, { useState, useEffect, useCallback } from 'react';
import { Head } from '@inertiajs/react';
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

interface PageData {
  id: string;
  title: string;
  elements: CanvasElement[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface Props {
  pageData: PageData;
  testId: string;
  saveUrl: string;
  previewUrl: string;
  indexUrl: string;
}

export default function Test({ pageData, testId, saveUrl, previewUrl, indexUrl }: Props) {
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

  const [elements, setElements] = useState<CanvasElement[]>(
    (pageData.elements || []).map((element) => ensureElementProperties(element as unknown as Record<string, unknown>))
  );
  const [selectedElementId, setSelectedElementId] = useState<string>('');
  const [pageTitle, setPageTitle] = useState(pageData.title || `Test Page ${testId}`);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);

  const handleSave = useCallback(async () => {
    if (isSaving) return; // Prevent double saves

    setIsSaving(true);
    try {
      const response = await fetch(saveUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
        },
        body: JSON.stringify({
          title: pageTitle,
          elements: elements,
          settings: pageData.settings,
          created_at: pageData.created_at,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Page saved successfully:', result);
        setHasUnsavedChanges(false);
        setLastSaveTime(new Date());

        // Show success notification
        const notification = document.createElement('div');
        notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded shadow-lg z-50 transition-all duration-300';
        notification.textContent = 'Page saved successfully!';
        document.body.appendChild(notification);
        setTimeout(() => {
          notification.style.opacity = '0';
          setTimeout(() => notification.remove(), 300);
        }, 2500);

        // Update URL if this is a new page
        if (testId !== result.id) {
          window.history.replaceState({}, '', `/dev/pagebuilder/test/${result.id}`);
        }
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMessage = errorData?.message || `HTTP ${response.status}: ${response.statusText}`;
        console.error('Failed to save page:', errorMessage);

        // Show error notification
        const notification = document.createElement('div');
        notification.className = 'fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded shadow-lg z-50 transition-all duration-300';
        notification.textContent = errorMessage;
        document.body.appendChild(notification);
        setTimeout(() => {
          notification.style.opacity = '0';
          setTimeout(() => notification.remove(), 300);
        }, 4500);
      }
    } catch (error) {
      console.error('Error saving page:', error);

      // Show error notification
      const notification = document.createElement('div');
      notification.className = 'fixed top-4 right-4 bg-red-500 text-white px-4 py-2 rounded shadow-lg z-50 transition-all duration-300';
      notification.textContent = error instanceof Error ? error.message : 'Error saving page. Please check your connection and try again.';
      document.body.appendChild(notification);
      setTimeout(() => {
        notification.style.opacity = '0';
        setTimeout(() => notification.remove(), 300);
      }, 4500);
    } finally {
      setIsSaving(false);
    }
  }, [saveUrl, pageTitle, elements, pageData.settings, pageData.created_at, testId, isSaving]);

  // Track changes and auto-save
  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [elements, pageTitle]);

  // Auto-save functionality
  useEffect(() => {
    if (!hasUnsavedChanges || isSaving) return;

    const autoSaveTimer = setTimeout(() => {
      handleSave();
    }, 5000); // Auto-save after 5 seconds of inactivity

    return () => clearTimeout(autoSaveTimer);
  }, [hasUnsavedChanges, isSaving, handleSave]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S or Cmd+S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handlePreview = () => {
    window.open(previewUrl, '_blank');
  };

  const handleElementsChange = (newElements: CanvasElement[]) => {
    setElements(newElements);
    console.log('Elements updated:', newElements);
  };

  const handleElementSelect = (elementId: string) => {
    setSelectedElementId(elementId);
    console.log('Element selected:', elementId);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleElementSettingsChange = (elementId: string, settings: any) => {
    const updateElementSettings = (elements: CanvasElement[]): CanvasElement[] => {
      return elements.map(element => {
        if (element.id === elementId) {
          return { ...element, settings: { ...element.settings, ...settings } };
        }
        if (element.children) {
          return { ...element, children: updateElementSettings(element.children) };
        }
        return element;
      });
    };

    const updatedElements = updateElementSettings(elements);
    setElements(updatedElements);
    console.log('Element settings updated:', elementId, settings);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleElementContentChange = (elementId: string, content: any) => {
    const updateElementContent = (elements: CanvasElement[]): CanvasElement[] => {
      return elements.map(element => {
        if (element.id === elementId) {
          return { ...element, content: { ...element.content, ...content } };
        }
        if (element.children) {
          return { ...element, children: updateElementContent(element.children) };
        }
        return element;
      });
    };

    const updatedElements = updateElementContent(elements);
    setElements(updatedElements);
    console.log('Element content updated:', elementId, content);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleElementAdd = (elementType: string, elementData: any) => {
    console.log('Element add requested:', elementType, elementData);
    // This is handled by the canvas drag-and-drop system
  };

  // Auto-save every 30 seconds if there are unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const autoSaveInterval = setInterval(() => {
      if (hasUnsavedChanges && !isSaving) {
        console.log('Auto-saving...');
        handleSave();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [hasUnsavedChanges, isSaving, handleSave]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  return (
    <>
      <Head title={`${pageTitle} - Page Builder Test`} />

      <PageBuilderLayout
        title={pageTitle}
        backUrl={indexUrl}
        onSave={handleSave}
        onPreview={handlePreview}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
        selectedElementId={selectedElementId}
        elements={elements}
        onElementSettingsChange={handleElementSettingsChange}
        onElementContentChange={handleElementContentChange}
        onElementAdd={handleElementAdd}
        productFeaturesEnabled={true} // Enable all features for testing
      >
        <div className="bg-white min-h-screen">
          {/* Page Title Editor */}
          <div className="border-b border-gray-200 p-4 bg-gray-50">
            <input
              type="text"
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              className="text-xl font-semibold bg-transparent border-none outline-none w-full text-gray-900 placeholder-gray-500"
              placeholder="Enter page title..."
            />
            <div className="flex items-center text-sm text-gray-500 mt-1 space-x-4">
              <span>Test ID: {testId}</span>
              {lastSaveTime && (
                <span>Last saved: {lastSaveTime.toLocaleTimeString()}</span>
              )}
              <span>{elements.length} elements</span>
            </div>
          </div>

          {/* Canvas */}
          <div className="relative">
            <AdvancedCanvas
              elements={elements}
              onElementsChange={handleElementsChange}
              onElementSelect={handleElementSelect}
              selectedElementId={selectedElementId}
              contentType="test-page"
              contentId={parseInt(testId) || 0}
            />

            {/* Empty state */}
            {elements.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center max-w-md mx-auto p-8">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg
                      className="w-10 h-10 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Start Building</h3>
                  <p className="text-gray-600 mb-6">
                    Drag components from the left sidebar to start building your page.
                    You can drag sections into containers and then add elements inside sections.
                  </p>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                    <h4 className="font-medium text-blue-900 mb-2">Quick Tips:</h4>
                    <ul className="text-sm text-blue-800 space-y-1">
                      <li>• Start with a Container from the Structure category</li>
                      <li>• Add Sections inside containers</li>
                      <li>• Drop elements like headings, text, and images into sections</li>
                      <li>• Click any element to edit its settings on the right</li>
                      <li>• Use Ctrl/Cmd + S to save</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </PageBuilderLayout>
    </>
  );
}
