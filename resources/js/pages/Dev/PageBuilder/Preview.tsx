import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Edit, Eye } from 'lucide-react';
import PageBuilderRenderer from '@/components/PageBuilderRenderer';

interface PageData {
  id: string;
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  elements: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface Props {
  pageData: PageData;
  testId: string;
  editUrl: string;
  indexUrl: string;
}

export default function Preview({ pageData, testId, editUrl, indexUrl }: Props) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Head title={`Preview: ${pageData.title}`} />
      
      {/* Preview Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link
                href={indexUrl}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Tests
              </Link>
              <div className="h-6 w-px bg-gray-300" />
              <div>
                <h1 className="text-lg font-semibold text-gray-900">{pageData.title}</h1>
                <p className="text-sm text-gray-500">Preview Mode</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                <Eye className="h-3 w-3 mr-1" />
                Preview
              </span>
              
              <Link
                href={editUrl}
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Content */}
      <div className="flex-1">
        {pageData.elements && pageData.elements.length > 0 ? (
          <div className="bg-white">
            <PageBuilderRenderer 
              pageBuilderData={{
                id: parseInt(testId) || 0,
                content_type: 'test-page',
                content_id: parseInt(testId) || 0,
                title: pageData.title,
                slug: testId,
                content: pageData.elements,
                settings: pageData.settings || {},
                status: 'active'
              }}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center max-w-md">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Eye className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Content Yet</h3>
              <p className="text-gray-600 mb-6">
                This test page doesn't have any content yet. Start building by adding elements.
              </p>
              <Link
                href={editUrl}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit className="h-4 w-4 mr-2" />
                Start Building
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Preview Footer */}
      <div className="bg-white border-t border-gray-200 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center space-x-4">
              <span>Test ID: {testId}</span>
              <span>Elements: {pageData.elements?.length || 0}</span>
              <span>Created: {new Date(pageData.created_at).toLocaleDateString()}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Live Preview</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
