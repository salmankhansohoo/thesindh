import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { Edit, Eye } from 'lucide-react';
import ComponentRenderer from '@/components/page-builder-components/renderers/ComponentRenderer';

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

interface PageData {
  id: string | number;
  title: string;
  content?: {
    title?: string;
    description?: string;
    elements?: string;
  };
}

interface Props {
  page: PageData;
  isPublicTest?: boolean;
}

export default function PageBuilder({ page, isPublicTest = false }: Props) {
  // Parse elements from JSON string if available
  let elements: CanvasElement[] = [];
  try {
    elements = page.content?.elements ? JSON.parse(page.content.elements) : [];
  } catch (error) {
    console.warn('Failed to parse page elements:', error);
    elements = [];
  }

  const title = page.content?.title || page.title || 'Test Page';

  return (
    <div className="min-h-screen bg-gray-50">
      <Head title={`Preview: ${title}`} />

      {/* Preview Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div>
                <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
                <p className="text-sm text-gray-500">
                  {isPublicTest ? 'Public Test Preview' : 'Preview Mode'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                <Eye className="h-3 w-3 mr-1" />
                Preview
              </span>
              {isPublicTest && (
                <Link
                  href={`/admin/pagebuilder/test/content-manager/page/${page.id}`}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Page
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Preview Content */}
      <div className="max-w-7xl mx-auto py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Page Content */}
          <div className="p-6">
            {elements.length > 0 ? (
              <div className="space-y-4">
                {elements.map((element: CanvasElement, index: number) => (
                  <ComponentRenderer
                    key={`${element.id || index}-${element.type}`}
                    element={element}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Content Yet</h3>
                <p className="text-gray-500 mb-6">
                  This page doesn't have any content yet.
                  {isPublicTest && " Start building by clicking the 'Edit Page' button above."}
                </p>
                {isPublicTest && (
                  <Link
                    href={`/admin/pagebuilder/test/content-manager/page/${page.id}`}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Start Building
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
