import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { useLightThemeLock } from '@/hooks/use-appearance';
import { AnimatedSection, FadeIn } from '@/components/Frontend/AnimatedSection';

interface ContentManagerEntry {
  id: number;
  data: Record<string, unknown>;
  status: string;
  created_at: string;
  updated_at: string;
  created_by_name?: string;
  slug?: string;
}

interface ContentType {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  frontend_slug?: string;
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: { url?: string | null; label: string; active: boolean }[];
}

interface Props {
  entries: {
    data: ContentManagerEntry[];
  } & PaginationMeta;
  contentType: ContentType;
  url: string;
}

export default function ContentManagerListing({ entries, contentType, url }: Props) {
  useLightThemeLock();

  // Helper function to get display value from data
  const getDisplayValue = (data: Record<string, unknown>): string => {
    const possibleTitleFields = ['title', 'name', 'heading', 'subject'];
    for (const field of possibleTitleFields) {
      if (data[field] && typeof data[field] === 'string') {
        return data[field] as string;
      }
    }
    for (const [, value] of Object.entries(data)) {
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }
    return 'Untitled Entry';
  };

  return (
    <>
      <Head title={contentType.plural_name} />
      
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <AnimatedSection className="mb-12" parallax={35}>
            <header className="mb-12">
            <div className="mb-4">
              <span className="px-3 py-1 text-sm bg-purple-100 text-purple-800 rounded-full dark:bg-purple-900 dark:text-purple-100">
                {contentType.name}
              </span>
            </div>
            
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {contentType.plural_name}
            </h1>
            
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-3xl">
              Browse all {contentType.plural_name.toLowerCase()} in our collection.
            </p>
            </header>
          </AnimatedSection>
          
          {entries.data.length === 0 ? (
            <div className="text-center py-12">
              <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                <svg className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold mb-2">No {contentType.plural_name.toLowerCase()} found</h3>
              <p className="text-gray-600 dark:text-gray-400">
                There are no {contentType.plural_name.toLowerCase()} available at the moment.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                {entries.data.map((entry) => {
                  const title = getDisplayValue(entry.data);
                  const entrySlug = entry.slug || entry.id;
                  const entryUrl = `/${contentType.frontend_slug || contentType.api_id}/${entrySlug}`;
                  
                  return (
                    <FadeIn key={entry.id} direction="up" delay={0.05}>
                      <article className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-shadow">
                      <div className="p-6">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3 line-clamp-2">
                          <Link href={entryUrl} className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                            {title}
                          </Link>
                        </h2>
                        
                        <div className="flex items-center text-sm text-gray-600 dark:text-gray-400 space-x-4 mb-4">
                          <span>{new Date(entry.created_at).toLocaleDateString()}</span>
                          {entry.created_by_name && <span>By: {entry.created_by_name}</span>}
                        </div>
                        
                        {/* Show first few data fields */}
                        {Object.keys(entry.data).length > 0 && (
                          <div className="space-y-2">
                            {Object.entries(entry.data).slice(0, 3).map(([key, value]) => (
                              <div key={key} className="text-sm">
                                <span className="font-medium text-gray-700 dark:text-gray-300">{key}:</span>
                                <span className="ml-2 text-gray-600 dark:text-gray-400">
                                  {typeof value === 'string' ? value.substring(0, 50) + (value.length > 50 ? '...' : '') : JSON.stringify(value)}
                                </span>
                              </div>
                            ))}
                            {Object.keys(entry.data).length > 3 && (
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                +{Object.keys(entry.data).length - 3} more fields
                              </div>
                            )}
                          </div>
                        )}
                        
                        <div className="mt-4">
                          <Link 
                            href={entryUrl}
                            className="inline-flex items-center text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 transition-colors"
                          >
                            Read more
                            <svg className="ml-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </Link>
                        </div>
                      </div>
                      </article>
                    </FadeIn>
                  );
                })}
              </div>
              
              {/* Simple pagination */}
              {entries.last_page > 1 && (
                <FadeIn direction="up" delay={0.05}>
                  <div className="flex justify-center">
                  <nav className="flex items-center space-x-2">
                    {entries.links.map((link, index) => (
                      <Link
                        key={index}
                        href={link.url || '#'}
                        className={`px-3 py-2 text-sm rounded-md ${
                          link.active
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                      />
                    ))}
                  </nav>
                  </div>
                </FadeIn>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
} 