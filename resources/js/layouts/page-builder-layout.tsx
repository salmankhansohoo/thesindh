import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import {
  ArrowLeft,
  Save,
  Eye,
  Settings,
  Grid3X3,
  Type,
  Image,
  Video,
  Layout,
  Palette,
  Layers,
  Code2,
  Undo,
  Redo,
  Smartphone,
  Tablet,
  Monitor,
  Maximize2,
  Minimize2,
  X
} from 'lucide-react';
import { Link } from '@inertiajs/react';
import ElementsPanelAdvanced from '@/components/page-builder-components/ElementsPanelAdvanced';
import ElementorSettingsPanel from '@/components/page-builder-components/ElementorSettingsPanel';
import { Toaster } from 'sonner';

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

interface PageBuilderLayoutProps {
  children: React.ReactNode;
  title?: string;
  backUrl?: string;
  onSave?: () => void;
  onPreview?: () => void;
  onSettings?: () => void;
  isSaving?: boolean;
  showSaveButton?: boolean;
  showPreviewButton?: boolean;
  showSettingsButton?: boolean;
  hasUnsavedChanges?: boolean;
  selectedElementId?: string;
  elements?: CanvasElement[];
  onElementSettingsChange?: (elementId: string, settings: Record<string, unknown>) => void;
  onElementContentChange?: (elementId: string, content: Record<string, unknown>) => void;
  onElementAdd?: (elementType: string, elementData: Record<string, unknown>) => void;
  productFeaturesEnabled?: boolean;
}

export default function PageBuilderLayout({
  children,
  title = 'Page Builder',
  backUrl,
  onSave,
  onPreview,
  isSaving = false,
  showSaveButton = true,
  showPreviewButton = true,
  hasUnsavedChanges = false,
  selectedElementId,
  elements = [],
  onElementSettingsChange,
  onElementContentChange,
  onElementAdd,
  productFeaturesEnabled = false,
}: PageBuilderLayoutProps) {
  const [isRightSidebarOpen] = useState(true);
  const [isLeftSidebarOpen] = useState(true);
  const [deviceMode, setDeviceMode] = useState('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedElement, setSelectedElement] = useState<CanvasElement | null>(null);
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(280);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(320);
  const [sectionAddHandler] = useState<((section: Record<string, unknown>) => void) | null>(null);
  const [showSectionsModal, setShowSectionsModal] = useState(false);

  // Section templates
  const sectionTemplates = [
    {
      type: 'header-simple',
      name: 'Simple Header',
      icon: Layout,
      category: 'Sections',
      description: 'Basic header with logo and navigation',
      defaultContent: {},
      defaultSettings: {
        backgroundColor: '#ffffff',
        padding: { top: 16, right: 24, bottom: 16, left: 24 },
        borderBottom: '1px solid #e5e7eb'
      }
    },
    {
      type: 'header-centered',
      name: 'Centered Header',
      icon: Layout,
      category: 'Sections',
      description: 'Header with centered logo and navigation',
      defaultContent: {},
      defaultSettings: {
        backgroundColor: '#ffffff',
        padding: { top: 20, right: 24, bottom: 20, left: 24 },
        textAlign: 'center'
      }
    },
    {
      type: 'footer-simple',
      name: 'Simple Footer',
      icon: Layout,
      category: 'Sections',
      description: 'Basic footer with links and copyright',
      defaultContent: {},
      defaultSettings: {
        backgroundColor: '#f9fafb',
        padding: { top: 24, right: 24, bottom: 24, left: 24 },
        borderTop: '1px solid #e5e7eb'
      }
    },
    {
      type: 'footer-complex',
      name: 'Complex Footer',
      icon: Layout,
      category: 'Sections',
      description: 'Footer with multiple columns and social links',
      defaultContent: {},
      defaultSettings: {
        backgroundColor: '#1f2937',
        color: '#ffffff',
        padding: { top: 32, right: 24, bottom: 32, left: 24 }
      }
    }
  ];

  // Load saved widths from localStorage on mount
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLeftWidth = localStorage.getItem('page-builder-left-sidebar-width');
      const savedRightWidth = localStorage.getItem('page-builder-right-sidebar-width');

      if (savedLeftWidth) {
        const width = parseInt(savedLeftWidth, 10);
        if (width >= 200 && width <= 400) {
          setLeftSidebarWidth(width);
        }
      }

      if (savedRightWidth) {
        const width = parseInt(savedRightWidth, 10);
        if (width >= 300 && width <= 600) {
          setRightSidebarWidth(width);
        }
      }
    }
  }, []);

  // Save widths to localStorage when they change
  const handleLeftSidebarResize = (width: number) => {
    setLeftSidebarWidth(width);
    if (typeof window !== 'undefined') {
      localStorage.setItem('page-builder-left-sidebar-width', width.toString());
    }
  };

  const handleRightSidebarResize = (width: number) => {
    setRightSidebarWidth(width);
    if (typeof window !== 'undefined') {
      localStorage.setItem('page-builder-right-sidebar-width', width.toString());
    }
  };

  // Find the selected element from the elements array
  const findSelectedElement = React.useCallback((elements: CanvasElement[], elementId: string): CanvasElement | null => {
    for (const element of elements) {
      if (element.id === elementId) {
        return element;
      }
      if (element.children) {
        const found = findSelectedElement(element.children, elementId);
        if (found) return found;
      }
    }
    return null;
  }, []);

  // Update selected element when selectedElementId or elements change
  React.useEffect(() => {
    if (selectedElementId && elements.length > 0) {
      const foundElement = findSelectedElement(elements, selectedElementId);
      setSelectedElement(foundElement);
    } else {
      setSelectedElement(null);
    }
  }, [selectedElementId, elements, findSelectedElement]);

  const handleSettingsChange = (elementId: string, settings: Record<string, unknown>) => {
    console.log('Settings changed in layout:', elementId, settings);
    if (onElementSettingsChange) {
      onElementSettingsChange(elementId, settings);
    }
  };

  const handleContentChange = (elementId: string, content: Record<string, unknown>) => {
    console.log('Content changed in layout:', elementId, content);
    if (onElementContentChange) {
      onElementContentChange(elementId, content);
    }
  };

  const handleSectionSelect = (section: Record<string, unknown>) => {
    if (sectionAddHandler) {
      sectionAddHandler(section);
    }
    setShowSectionsModal(false);
  };

  // Pass the section add handler to children
  const childrenWithProps = React.Children.map(children, child => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, { onSectionAdd: handleSectionSelect } as Record<string, unknown>);
    }
    return child;
  });

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-neutral-900 overflow-hidden">
      <Head title={title} />

      {/* Top Header */}
      <header className="bg-white dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 h-14 flex-shrink-0">
        <div className="flex items-center justify-between h-full px-4">
          {/* Left side - Back button and title */}
          <div className="flex items-center space-x-4">
            {backUrl && (
              <Link
                href={backUrl}
                className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm font-medium">Exit</span>
              </Link>
            )}
            <div className="h-6 w-px bg-gray-300 dark:bg-neutral-600" />
            <button
              onClick={() => setShowSectionsModal(true)}
              className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Layers className="h-4 w-4" />
              <span className="text-sm font-medium">Add Section</span>
            </button>
            <div className="h-6 w-px bg-gray-300 dark:bg-neutral-600" />
            <h1 className="text-sm font-semibold text-gray-900 dark:text-white">
              {title}
            </h1>
          </div>

          {/* Center - Device preview controls */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setDeviceMode('mobile')}
              className={`p-2 rounded ${deviceMode === 'mobile' ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              title="Mobile View"
            >
              <Smartphone className="h-4 w-4" />
            </button>
            <button
              onClick={() => setDeviceMode('tablet')}
              className={`p-2 rounded ${deviceMode === 'tablet' ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              title="Tablet View"
            >
              <Tablet className="h-4 w-4" />
            </button>
            <button
              onClick={() => setDeviceMode('desktop')}
              className={`p-2 rounded ${deviceMode === 'desktop' ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
              title="Desktop View"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <div className="h-6 w-px bg-gray-300 dark:bg-neutral-600" />
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-gray-500 hover:text-gray-700"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Right side - Action buttons and status */}
          <div className="flex items-center space-x-2">
            {/* Elements count */}
            <div className="text-xs text-gray-500 dark:text-gray-400 px-2 py-1 bg-gray-100 dark:bg-neutral-800 rounded">
              {elements.length} elements
            </div>

            {/* Status indicators */}
            {hasUnsavedChanges && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded text-xs text-yellow-700 dark:text-yellow-300">
                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                <span>Unsaved changes</span>
              </div>
            )}

            {isSaving && (
              <div className="flex items-center space-x-2 px-3 py-1 bg-blue-100 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded text-xs text-blue-700 dark:text-blue-300">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-spin"></div>
                <span>Saving...</span>
              </div>
            )}

            {showPreviewButton && (
              <button
                onClick={onPreview}
                className="flex items-center space-x-2 px-3 py-1.5 text-sm border border-gray-300 dark:border-neutral-600 rounded hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
                title="Preview page (opens in new tab)"
              >
                <Eye className="h-4 w-4" />
                <span>Preview</span>
              </button>
            )}
            {showSaveButton && (
              <button
                onClick={onSave}
                disabled={isSaving}
                className="flex items-center space-x-2 px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Save page (Ctrl+S / Cmd+S)"
              >
                <Save className="h-4 w-4" />
                <span>{isSaving ? 'Saving...' : 'Save'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Elements */}
        {isLeftSidebarOpen && (
          <ElementsPanelAdvanced
            width={leftSidebarWidth}
            onWidthChange={handleLeftSidebarResize}
            productFeaturesEnabled={productFeaturesEnabled}
            onElementAdd={(elementType, elementData) => {
              if (onElementAdd) {
                onElementAdd(elementType, elementData as Record<string, unknown>);
              }
            }}
            onElementDragStart={(elementType, elementData) => {
              console.log('Element drag started:', elementType, elementData);
            }}
          />
        )}

        {/* Center - Page content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto p-4">
            <div className={`min-h-full mx-auto transition-all duration-300 ${
              deviceMode === 'mobile' ? 'max-w-sm' :
              deviceMode === 'tablet' ? 'max-w-2xl' :
              'max-w-none'
            }`}>
              {childrenWithProps}
            </div>
          </div>
        </div>

        {/* Right Sidebar - Settings */}
        {isRightSidebarOpen && (
          <ElementorSettingsPanel
            selectedElement={selectedElement || undefined}
            onSettingsChange={handleSettingsChange}
            onContentChange={handleContentChange}
            width={rightSidebarWidth}
            onWidthChange={handleRightSidebarResize}
          />
        )}
      </div>

      {/* Sections Modal */}
      {showSectionsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-200 dark:border-neutral-600">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Add Section</h2>
                <button
                  onClick={() => setShowSectionsModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-4 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Header Sections */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-neutral-600 pb-2">
                    Header Sections
                  </h3>
                  {sectionTemplates.filter(section => section.type.startsWith('header-')).map((section) => (
                    <div
                      key={section.type}
                      className="p-3 border border-gray-200 dark:border-neutral-600 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 cursor-pointer transition-colors bg-white dark:bg-neutral-700"
                      onClick={() => handleSectionSelect(section)}
                    >
                      <div className="flex items-center space-x-2 mb-1">
                        <section.icon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">{section.name}</h4>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{section.description}</p>
                    </div>
                  ))}
                </div>

                {/* Footer Sections */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-neutral-600 pb-2">
                    Footer Sections
                  </h3>
                  {sectionTemplates.filter(section => section.type.startsWith('footer-')).map((section) => (
                    <div
                      key={section.type}
                      className="p-3 border border-gray-200 dark:border-neutral-600 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 cursor-pointer transition-colors bg-white dark:bg-neutral-700"
                      onClick={() => handleSectionSelect(section)}
                    >
                      <div className="flex items-center space-x-2 mb-1">
                        <section.icon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">{section.name}</h4>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{section.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <Toaster />
    </div>
  );
}
