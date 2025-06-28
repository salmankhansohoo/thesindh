import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Save, Eye, Trash2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import RichTextEditor from '@/components/RichTextEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  is_translatable: boolean;
}

interface FieldData {
  id: number;
  name: string;
  api_id: string;
  type: string;
  options?: Record<string, unknown>;
  validations?: Record<string, unknown>;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  validation_rules?: string[];
}

interface EntryData {
  id: number;
  status: string;
  created_at: string;
  updated_at: string;
  published_at?: string;
  created_by?: string;
  updated_by?: string;
  published_by?: string;
  seo_settings?: string;
  created_by_name?: string;
  updated_by_name?: string;
  published_by_name?: string;
  [key: string]: unknown;
}

interface Props {
  contentType: ContentTypeData;
  fields: FieldData[];
  entry: EntryData;
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
}

function SeoMetaPreview({ title, description, url }: { title: string; description: string; url: string }) {
  return (
    <div className="border rounded bg-white dark:bg-neutral-900 p-4 max-w-xl shadow-sm">
      <div className="text-sm text-blue-700 truncate">{url}</div>
      <div className="text-lg font-semibold text-gray-900 dark:text-white truncate">{title || 'Meta Title Preview'}</div>
      <div className="text-sm text-gray-700 dark:text-gray-300 mt-1 line-clamp-2">{description || 'Meta description preview will appear here.'}</div>
    </div>
  );
}

export default function EditDynamicContent({ contentType, fields, entry, auth }: Props) {
  const [formData, setFormData] = useState<Record<string, unknown>>(() => {
    const data: Record<string, unknown> = {
      status: entry.status || 'draft'
    };

    // Initialize form data with entry values
    fields.forEach(field => {
      data[field.api_id] = entry[field.api_id] || '';
    });

    // --- SEO fields initialization ---
    type SeoSettings = { meta_title?: string; meta_description?: string; meta_keywords?: string };
    let seo: SeoSettings = {};
    if (entry.seo_settings) {
      if (typeof entry.seo_settings === 'string') {
        try {
          seo = JSON.parse(entry.seo_settings) as SeoSettings;
        } catch {
          seo = {};
        }
      } else if (typeof entry.seo_settings === 'object') {
        seo = entry.seo_settings as SeoSettings;
      }
    }
    data.meta_title = seo.meta_title || '';
    data.meta_description = seo.meta_description || '';
    data.meta_keywords = seo.meta_keywords || '';
    // --- End SEO fields initialization ---

    return data;
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleFieldChange = (apiId: string, value: unknown) => {
    setFormData(prev => ({
      ...prev,
      [apiId]: value
    }));

    // Clear error for this field
    if (errors[apiId]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[apiId];
        return newErrors;
      });
    }
  };

  const handleSubmit = (status: 'draft' | 'published') => {
    setIsSubmitting(true);

    const submitData = {
      ...formData,
      status,
      _method: 'PUT'
    };

    router.post(route('admin.dynamic-content.update', [contentType.api_id, entry.id]), submitData, {
      onError: (errors) => {
        setErrors(errors);
        setIsSubmitting(false);
      },
      onSuccess: () => {
        setIsSubmitting(false);
      }
    });
  };

  const handleDelete = () => {
    router.delete(route('admin.dynamic-content.destroy', [contentType.api_id, entry.id]), {
      onSuccess: () => {
        router.visit(route('admin.dynamic-content.index', contentType.api_id));
      }
    });
  };

  const renderField = (field: FieldData) => {
    const value = formData[field.api_id];
    const hasError = !!errors[field.api_id];

    switch (field.type) {
      case 'text':
      case 'slug':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="text"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'textarea':
      case 'richtext':
        return (
          <RichTextEditor
            key={field.id}
            value={value as string || ''}
            onChange={(newValue) => handleFieldChange(field.api_id, newValue)}
            label={field.name}
            required={field.is_required}
            error={hasError ? errors[field.api_id] : undefined}
            placeholder={`Enter ${field.name.toLowerCase()}`}
          />
        );

      case 'number':
      case 'integer':
      case 'decimal':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="number"
              value={value as number || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value ? Number(e.target.value) : '')}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              className={hasError ? 'border-red-500' : ''}
              step={field.type === 'decimal' ? '0.01' : '1'}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'boolean':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <div className="flex items-center space-x-2">
              <Switch
                id={field.api_id}
                checked={value as boolean || false}
                onCheckedChange={(checked) => handleFieldChange(field.api_id, checked)}
              />
              <Label htmlFor={field.api_id} className="text-sm text-muted-foreground">
                {value ? 'Enabled' : 'Disabled'}
              </Label>
            </div>
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'date':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="date"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'datetime':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="datetime-local"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'email':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="email"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'enumeration': {
        const options = field.options as { values?: string[] } || {};
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Select
              value={value as string || ''}
              onValueChange={(selectedValue) => handleFieldChange(field.api_id, selectedValue)}
            >
              <SelectTrigger className={hasError ? 'border-red-500' : ''}>
                <SelectValue placeholder={`Select ${field.name.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {options.values?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );
      }

      case 'json':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Textarea
              id={field.api_id}
              value={typeof value === 'string' ? value : JSON.stringify(value || {}, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  handleFieldChange(field.api_id, parsed);
                } catch {
                  handleFieldChange(field.api_id, e.target.value);
                }
              }}
              placeholder='{"key": "value"}'
              className={hasError ? 'border-red-500' : ''}
              rows={6}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      default:
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
              <Badge variant="outline" className="text-xs">{field.type}</Badge>
            </Label>
            <Input
              id={field.api_id}
              type="text"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <AppLayout>
      <Head title={`Edit ${contentType.singular_name}`} />

      <div className="space-y-6">
        {/* Content */}
        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
          {/* Sidebar - fixed width on desktop */}
          <div className="space-y-6">
            {/* Back to button at the top of the sidebar */}
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => router.visit(route('admin.dynamic-content.index', contentType.api_id))}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to {contentType.plural_name}
            </Button>
            {/* Actions section above Information card */}
            <div className="bg-muted/50 rounded-lg p-3 mb-2 flex flex-col gap-2 border border-muted-foreground/10">
              <Label className="text-xs font-semibold uppercase tracking-wider mb-1 text-muted-foreground">Actions</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSubmit('draft')}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  <Save className="h-4 w-4 mr-1" />
                  Draft
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleSubmit('published')}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Publish
                </Button>
                <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-100">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Entry</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete this {contentType.singular_name.toLowerCase()}?
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <Label className="text-xs font-medium">Content Type</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {contentType.name} ({contentType.kind})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Label className="text-xs font-medium mb-0">ID</Label>
                  <span className="text-xs text-muted-foreground">#{entry.id}</span>
                </div>

                <Separator />

                <div>
                  <Label className="text-xs font-medium">Status</Label>
                  <Select
                    value={formData.status as string}
                    onValueChange={(value) => handleFieldChange('status', value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div>
                  <Label className="text-xs font-medium">Created</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(entry.created_at)}
                    {(entry.created_by_name || entry.created_by) && (
                      <span className="block">by {entry.created_by_name || entry.created_by}</span>
                    )}
                  </p>
                </div>

                <div>
                  <Label className="text-xs font-medium">Last Updated</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(entry.updated_at)}
                    {(entry.updated_by_name || entry.updated_by) && (
                      <span className="block">by {entry.updated_by_name || entry.updated_by}</span>
                    )}
                  </p>
                </div>

                {entry.published_at && (
                  <div>
                    <Label className="text-xs font-medium">Published</Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(entry.published_at)}
                      {(entry.published_by_name || entry.published_by) && (
                        <span className="block">by {entry.published_by_name || entry.published_by}</span>
                      )}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {contentType.is_translatable && (
              <Card>
                <CardHeader>
                  <CardTitle>Internationalization</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    This content type supports multiple languages. You can manage translations for this entry.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Main Content - flexible width */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Edit {contentType.singular_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {fields.length === 0 ? (
                  <Alert>
                    <AlertDescription>
                      No fields have been defined for this content type yet.
                      Add fields in the Content-Type Builder to start creating content.
                    </AlertDescription>
                  </Alert>
                ) : (
                  fields.map(renderField)
                )}
              </CardContent>
            </Card>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit(formData.status as 'draft' | 'published');
              }}
            >
              <div className="space-y-6">
                {/* SEO Section: Merged live preview and editable fields in one card */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle>SEO Preview & Edit</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="border rounded bg-white dark:bg-neutral-900 p-4 max-w-xl shadow-sm">
                      {/* Editable URL preview */}
                      <div className="text-sm text-blue-700 truncate mb-2">
                        {`${window.location.origin}/${formData.slug || entry.slug || entry.id}`}
                      </div>
                      {/* Editable Meta Title */}
                      <Input
                        id="meta_title"
                        type="text"
                        value={formData.meta_title as string || ''}
                        onChange={e => handleFieldChange('meta_title', e.target.value)}
                        placeholder="Meta Title"
                        className="text-lg font-semibold text-gray-900 dark:text-white truncate mb-2"
                      />
                      {errors.meta_title && <p className="text-sm text-red-500">{errors.meta_title}</p>}
                      {/* Editable Meta Description */}
                      <Textarea
                        id="meta_description"
                        value={formData.meta_description as string || ''}
                        onChange={e => handleFieldChange('meta_description', e.target.value)}
                        placeholder="Meta Description"
                        rows={2}
                        className="text-sm text-gray-700 dark:text-gray-300 mt-1 mb-2 line-clamp-2"
                      />
                      {errors.meta_description && <p className="text-sm text-red-500">{errors.meta_description}</p>}
                      {/* Editable Meta Keywords */}
                      <Input
                        id="meta_keywords"
                        type="text"
                        value={formData.meta_keywords as string || ''}
                        onChange={e => handleFieldChange('meta_keywords', e.target.value)}
                        placeholder="Meta Keywords (comma separated)"
                        className="text-xs text-gray-500 mt-1"
                      />
                      {errors.meta_keywords && <p className="text-sm text-red-500">{errors.meta_keywords}</p>}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
