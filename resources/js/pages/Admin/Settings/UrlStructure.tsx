import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Settings', href: '/admin/settings' },
    { title: 'URL Structure', href: '/admin/settings/url-structure' },
];

interface UrlPattern {
  label: string;
  pattern: string;
  example: string;
}

interface AvailablePatterns {
  posts: Record<string, UrlPattern>;
  pages: Record<string, UrlPattern>;
}

interface CurrentSettings {
  url_structure_type: string;
  post_url_structure: string;
  page_url_structure: string;
  date_format_for_urls: string;
  custom_url_patterns: Record<string, any>;
}

interface Props {
  currentSettings: CurrentSettings;
  availablePatterns: AvailablePatterns;
}

export default function UrlStructureSettings({ currentSettings, availablePatterns }: Props) {
  const { data, setData, patch, processing, errors, reset } = useForm({
    url_structure_type: currentSettings.url_structure_type,
    post_url_structure: currentSettings.post_url_structure,
    page_url_structure: currentSettings.page_url_structure,
    date_format_for_urls: currentSettings.date_format_for_urls,
    custom_patterns: currentSettings.custom_url_patterns || {},
  });

  const [activeTab, setActiveTab] = useState<'posts' | 'pages'>('posts');
  const [selectedPostPattern, setSelectedPostPattern] = useState(
    Object.keys(availablePatterns.posts).find(
      key => availablePatterns.posts[key].pattern === data.post_url_structure
    ) || 'custom'
  );
  const [selectedPagePattern, setSelectedPagePattern] = useState(
    Object.keys(availablePatterns.pages).find(
      key => availablePatterns.pages[key].pattern === data.page_url_structure
    ) || 'custom'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    patch(route('admin.settings.url-structure.update'));
  };

  const handlePostPatternChange = (patternKey: string) => {
    setSelectedPostPattern(patternKey);
    if (patternKey !== 'custom' && availablePatterns.posts[patternKey]) {
      setData('post_url_structure', availablePatterns.posts[patternKey].pattern);
    }
  };

  const handlePagePatternChange = (patternKey: string) => {
    setSelectedPagePattern(patternKey);
    if (patternKey !== 'custom' && availablePatterns.pages[patternKey]) {
      setData('page_url_structure', availablePatterns.pages[patternKey].pattern);
    }
  };

  const generatePreviewUrl = (type: 'post' | 'page', pattern?: string) => {
    const sampleData = {
      post: {
        title: 'My Awesome Post',
        slug: 'my-awesome-post',
        id: '123',
        year: '2025',
        month: '06',
        day: '21',
        category: 'technology',
      },
      page: {
        title: 'About Us',
        slug: 'about-us',
        id: '456',
        parent: 'company',
      }
    };

    // If pattern is missing or invalid, return a sensible default preview
    if (!pattern || typeof pattern !== 'string') {
      const fallback = type === 'post' ? sampleData.post.slug : sampleData.page.slug;
      return `/${fallback}`;
    }

    let preview = pattern;
    const replacements = sampleData[type] || {};

    // Use split/join to safely replace all occurrences and avoid calling replace on undefined
    Object.entries(replacements).forEach(([key, value]) => {
      preview = String(preview).split(`{${key}}`).join(String(value));
    });

    return preview.startsWith('/') ? preview : `/${preview}`;
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="URL Structure Settings" />

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">URL Structure Settings</h1>
          <p className="text-muted-foreground">
            Configure how URLs are generated for your content. Changes will apply to new content and
            can optionally be applied to existing content.
          </p>
        </div>

        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            URL structure changes affect SEO. Consider setting up redirects for existing content
            when changing URL patterns.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Global Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Global URL Settings</CardTitle>
              <CardDescription>
                These settings affect how URLs are generated across your site.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="url_structure_type">Default URL Structure Type</Label>
                <Select
                  value={data.url_structure_type}
                  onValueChange={(value) => setData('url_structure_type', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="slug">Post name (SEO-friendly)</SelectItem>
                    <SelectItem value="id">Numeric ID</SelectItem>
                    <SelectItem value="date_slug">Date and name</SelectItem>
                    <SelectItem value="date_id">Date and ID</SelectItem>
                    <SelectItem value="month_slug">Month and name</SelectItem>
                    <SelectItem value="category_slug">Category and name</SelectItem>
                    <SelectItem value="custom">Custom structure</SelectItem>
                  </SelectContent>
                </Select>
                {errors.url_structure_type && (
                  <p className="text-sm text-red-600">{errors.url_structure_type}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="date_format_for_urls">Date Format for URLs</Label>
                <Select
                  value={data.date_format_for_urls}
                  onValueChange={(value) => setData('date_format_for_urls', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Y/m/d">Year/Month/Day (2025/06/21)</SelectItem>
                    <SelectItem value="Y/m">Year/Month (2025/06)</SelectItem>
                    <SelectItem value="Y">Year only (2025)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Content Type Specific Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Content Type URL Patterns</CardTitle>
              <CardDescription>
                Configure URL patterns for different content types.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Tab Navigation */}
              <div className="flex space-x-4 mb-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('posts')}
                  className={`px-4 py-2 rounded-md font-medium ${
                    activeTab === 'posts'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  Blog Posts
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pages')}
                  className={`px-4 py-2 rounded-md font-medium ${
                    activeTab === 'pages'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  Pages
                </button>
              </div>

              {/* Posts Tab */}
              {activeTab === 'posts' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Post URL Pattern</Label>
                    <RadioGroup
                      value={selectedPostPattern}
                      onValueChange={handlePostPatternChange}
                      className="space-y-3"
                    >
                      {Object.entries(availablePatterns.posts).map(([key, pattern]) => (
                        <div key={key} className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value={key} id={`post-${key}`} />
                            <Label htmlFor={`post-${key}`} className="font-medium">
                              {pattern.label}
                            </Label>
                          </div>
                          <div className="ml-6 space-y-1">
                            <code className="text-sm bg-muted px-2 py-1 rounded">
                              {pattern.pattern}
                            </code>
                            <p className="text-sm text-muted-foreground">
                              Example: <span className="font-mono">{pattern.example}</span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>

                  {selectedPostPattern === 'custom' && (
                    <div className="space-y-2">
                      <Label htmlFor="post_url_structure">Custom Post URL Pattern</Label>
                      <Input
                        id="post_url_structure"
                        value={data.post_url_structure}
                        onChange={(e) => setData('post_url_structure', e.target.value)}
                        placeholder="/blog/{slug}"
                      />
                      <p className="text-sm text-muted-foreground">
                        Available placeholders: {'{slug}'}, {'{id}'}, {'{year}'}, {'{month}'}, {'{day}'}, {'{category}'}
                      </p>
                      {errors.post_url_structure && (
                        <p className="text-sm text-red-600">{errors.post_url_structure}</p>
                      )}
                    </div>
                  )}

                  <div className="bg-muted p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Preview</h4>
                    <p className="text-sm">
                      <strong>Current pattern:</strong> <code>{data.post_url_structure}</code>
                    </p>
                    <p className="text-sm">
                      <strong>Sample URL:</strong> <code>{generatePreviewUrl('post', data.post_url_structure)}</code>
                    </p>
                  </div>
                </div>
              )}

              {/* Pages Tab */}
              {activeTab === 'pages' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Page URL Pattern</Label>
                    <RadioGroup
                      value={selectedPagePattern}
                      onValueChange={handlePagePatternChange}
                      className="space-y-3"
                    >
                      {Object.entries(availablePatterns.pages).map(([key, pattern]) => (
                        <div key={key} className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value={key} id={`page-${key}`} />
                            <Label htmlFor={`page-${key}`} className="font-medium">
                              {pattern.label}
                            </Label>
                          </div>
                          <div className="ml-6 space-y-1">
                            <code className="text-sm bg-muted px-2 py-1 rounded">
                              {pattern.pattern}
                            </code>
                            <p className="text-sm text-muted-foreground">
                              Example: <span className="font-mono">{pattern.example}</span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>

                  {selectedPagePattern === 'custom' && (
                    <div className="space-y-2">
                      <Label htmlFor="page_url_structure">Custom Page URL Pattern</Label>
                      <Input
                        id="page_url_structure"
                        value={data.page_url_structure}
                        onChange={(e) => setData('page_url_structure', e.target.value)}
                        placeholder="/{slug}"
                      />
                      <p className="text-sm text-muted-foreground">
                        Available placeholders: {'{slug}'}, {'{id}'}, {'{parent}'}
                      </p>
                      {errors.page_url_structure && (
                        <p className="text-sm text-red-600">{errors.page_url_structure}</p>
                      )}
                    </div>
                  )}

                  <div className="bg-muted p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Preview</h4>
                    <p className="text-sm">
                      <strong>Current pattern:</strong> <code>{data.page_url_structure}</code>
                    </p>
                    <p className="text-sm">
                      <strong>Sample URL:</strong> <code>{generatePreviewUrl('page', data.page_url_structure)}</code>
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => reset()}
              disabled={processing}
            >
              Reset to Defaults
            </Button>
            <div className="space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => window.history.back()}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                {processing ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </div>
        </form>

        {/* Help Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              URL Structure Guidelines
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Available Placeholders:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Content placeholders:</strong>
                  <ul className="list-disc list-inside ml-4 space-y-1">
                    <li><code>{'{slug}'}</code> - URL-friendly version of title</li>
                    <li><code>{'{id}'}</code> - Numeric ID</li>
                    <li><code>{'{title}'}</code> - Original title</li>
                  </ul>
                </div>
                <div>
                  <strong>Date placeholders:</strong>
                  <ul className="list-disc list-inside ml-4 space-y-1">
                    <li><code>{'{year}'}</code> - 4-digit year (2025)</li>
                    <li><code>{'{month}'}</code> - 2-digit month (06)</li>
                    <li><code>{'{day}'}</code> - 2-digit day (21)</li>
                    <li><code>{'{monthname}'}</code> - Month name (June)</li>
                  </ul>
                </div>
              </div>
            </div>
            <Separator />
            <div>
              <h4 className="font-medium mb-2">Best Practices:</h4>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>Use slug-based URLs for better SEO</li>
                <li>Keep URLs short and descriptive</li>
                <li>Avoid special characters and spaces</li>
                <li>Consider your site's information architecture</li>
                <li>Set up redirects when changing existing URL structures</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
