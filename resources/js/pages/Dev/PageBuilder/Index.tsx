import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { Plus, Eye, Edit, Calendar } from 'lucide-react';

interface TestPage {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface Props {
  testPages: TestPage[];
}

export default function Index({ testPages }: Props) {
  return (
    <div className="min-h-screen bg-gray-50">
      <Head title="Page Builder Testing" />
      
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Page Builder Testing</h1>
              <p className="mt-2 text-gray-600">
                Test and experiment with the page builder components in a sandboxed environment.
              </p>
            </div>
            <Link
              href="/dev/pagebuilder/test"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Test Page
            </Link>
          </div>
        </div>

        {/* Test Pages Grid */}
        {testPages.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testPages.map((page) => (
              <div key={page.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{page.title}</h3>
                  
                  <div className="text-sm text-gray-500 mb-4">
                    <div className="flex items-center mb-1">
                      <Calendar className="h-3 w-3 mr-1" />
                      Created: {new Date(page.created_at).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-3 w-3 mr-1" />
                      Updated: {new Date(page.updated_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Link
                      href={`/dev/pagebuilder/test/${page.id}`}
                      className="inline-flex items-center px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors"
                    >
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Link>
                    
                    <Link
                      href={`/dev/pagebuilder/preview/${page.id}`}
                      className="inline-flex items-center px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Preview
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <div className="bg-gray-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <Plus className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No test pages yet</h3>
              <p className="text-gray-500 mb-6">
                Create your first test page to start experimenting with the page builder.
              </p>
              <Link
                href="/dev/pagebuilder/test"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Test Page
              </Link>
            </div>
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-12 border-t border-gray-200 pt-8">
          <div className="bg-blue-50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Development Environment</h4>
            <p className="text-sm text-blue-700">
              This testing interface is only available in development environments. 
              Test pages are stored locally and will not affect your production content.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
