import React, { useState, useEffect } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import { ArrowLeft, Save, Eye, Trash2, Link as LinkIcon, Edit, Columns, MoreHorizontal, ChevronDown, ChevronUp, Menu } from 'lucide-react';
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
import FeaturedImage from '@/components/FeaturedImage';
import FieldLayoutRenderer from '@/components/ui/field-layout-renderer';
import MediaPicker from '@/components/MediaPicker';
import RelationPicker from '@/components/RelationPicker';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  is_translatable: boolean;
  frontend_slug?: string;
  pagebuilder_enabled: boolean;
}

interface FieldData {
  id?: string;
  name: string;
  api_id: string;
  type: string;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  is_default?: boolean;
  options: Record<string, unknown>;
  validations: string[];
  layout?: {
    type: 'single' | 'double' | 'standalone' | '1' | '2' | '3' | '4' | '5' | '6';
    position?: number;
  };
}

interface ContainerColumn {
  fieldId: string | null;
}

interface ContainerRow {
  columns: ContainerColumn[];
}

interface ContainerLayout {
  layout: ContainerRow[];
  entryTitle?: string;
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
  featured_image?: string;
  [key: string]: unknown;
}

interface Props {
  contentType: ContentTypeData;
  fields: FieldData[];
  entry: EntryData;
  container_settings?: ContainerLayout;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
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

export default function EditContentManager({ contentType, fields, entry, container_settings, auth }: Props) {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    ...entry,
    status: entry.status || 'draft',
    featured_image: entry.featured_image || null
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlugEditing, setIsSlugEditing] = useState(false);
  const [manualSlug, setManualSlug] = useState(entry.slug || '');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [isInformationOpen, setIsInformationOpen] = useState(false);

  // Generate slug from title (for reference only, not auto-update in edit mode)
  const generateSlug = (title: string): string => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
      .trim()
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  };

  // Helper function to format field names
  const formatFieldName = (name: string): string => {
    return name
      .replace(/_/g, ' ') // Replace underscores with spaces
      .replace(/\b\w/g, l => l.toUpperCase()) // Capitalize first letter of each word
      .trim();
  };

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

  // Handle featured image change
  const handleFeaturedImageChange = (value: string | null) => {
    setFormData(prev => ({
      ...prev,
      featured_image: value
    }));
  };

  // Handle manual slug editing in edit mode
  const handleSlugChange = (value: string) => {
    const slug = generateSlug(value);
    setFormData(prev => ({
      ...prev,
      slug: slug
    }));
    setManualSlug(slug);
  };

  const handleSubmit = (status: 'draft' | 'published') => {
    setIsSubmitting(true);

    const submitData = {
      ...formData,
      status,
      _method: 'PUT'
    };

    router.post(route('admin.content-manager.collection.update', [contentType.api_id, entry.id]), submitData, {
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
    router.delete(route('admin.content-manager.collection.destroy', [contentType.api_id, entry.id]), {
      onSuccess: () => {
        router.visit(route('admin.content-manager.collection.index', contentType.api_id));
      }
    });
  };

  const renderField = (field: FieldData, index: number): React.ReactNode => {
    const value = formData[field.api_id];
    const hasError = !!errors[field.api_id];

    switch (field.type) {
      case 'text':
        // Special handling for title field to include slug inline
        if (field.api_id === 'title') {
          const slugValue = manualSlug || (formData.slug as string) || '';
          const slugError = !!errors.slug;
          
          return (
            <div key={field.id || field.api_id} className="space-y-2">
              <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                {formatFieldName(field.name)}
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
                <p className="text-sm text-red-500">{typeof errors[field.api_id] === 'string' ? errors[field.api_id] : ''}</p>
              )}
              
              {/* Inline URL with editable slug */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <LinkIcon className="h-3 w-3" />
                    Public URL: {window.location.origin}/{contentType.frontend_slug || contentType.api_id}/
                  </span>
                  <div className="relative flex-1">
                    <Input
                      type="text"
                      value={typeof slugValue === 'string' ? slugValue : ''}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="your-slug"
                      className={`h-8 text-sm ${slugError ? 'border-red-500' : ''}`}
                      readOnly={!isSlugEditing}
                      onClick={() => !isSlugEditing && setIsSlugEditing(true)}
                    />
                    {!isSlugEditing && (
                      <div className="absolute inset-0 bg-gray-100 dark:bg-gray-800 rounded-md flex items-center px-3 text-sm text-muted-foreground cursor-pointer" onClick={() => setIsSlugEditing(true)}>
                        {slugValue || 'Click to edit slug'}
                      </div>
                    )}
                  </div>
                </div>
                {slugError && (
                  <p className="text-sm text-red-500">{typeof errors.slug === 'string' ? errors.slug : ''}</p>
                )}
              </div>
            </div>
          );
        }
        
        // Regular text field
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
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
              <p className="text-sm text-red-500">{typeof errors[field.api_id] === 'string' ? errors[field.api_id] : ''}</p>
            )}
          </div>
        );

      case 'slug':
        // Skip rendering slug field separately since it's now inline with title
        return null;

      case 'textarea':
      case 'richtext':
        return (
          <RichTextEditor
            key={field.id || field.api_id}
            value={value as string || ''}
            onChange={(newValue) => handleFieldChange(field.api_id, newValue)}
            label={formatFieldName(field.name)}
            required={field.is_required}
            error={hasError ? (errors[field.api_id] as string) : undefined}
            placeholder={`Enter ${field.name.toLowerCase()}`}
          />
        );

      case 'number':
      case 'integer':
      case 'decimal':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="number"
              value={String(value || '')}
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
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <div className="flex items-center space-x-2">
              <Switch
                id={field.api_id}
                checked={Boolean(value)}
                onCheckedChange={(checked) => handleFieldChange(field.api_id, checked)}
              />
              <Label htmlFor={field.api_id} className="text-sm text-muted-foreground">
                {Boolean(value) ? 'Enabled' : 'Disabled'}
              </Label>
            </div>
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'date':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="date"
              value={String(value || '')}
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
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="datetime-local"
              value={String(value || '')}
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
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="email"
              value={String(value || '')}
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
        const options = (field.options as { values?: string[] }) || { values: [] };
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Select
              value={String(value || '')}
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
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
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
              placeholder="Enter JSON data..."
              className={hasError ? 'border-red-500' : ''}
              rows={6}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'image':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <MediaPicker
              value={value as any || null}
              onChange={(mediaItem) => handleFieldChange(field.api_id, mediaItem)}
              error={hasError ? errors[field.api_id] : undefined}
              label={`Select ${field.name.toLowerCase()}`}
            />
          </div>
        );

      case 'gallery':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <MediaPicker
              value={value as any || null}
              onChange={(mediaItems) => handleFieldChange(field.api_id, mediaItems)}
              multiple
              error={hasError ? errors[field.api_id] : undefined}
              label={`Select ${field.name.toLowerCase()}`}
            />
          </div>
        );

      case 'relation':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <RelationPicker
              value={value as any || null}
              onChange={(selected) => handleFieldChange(field.api_id, selected)}
              targetContentType={field.options?.content_type as string}
              displayField="title"
              multiple={field.options?.multiple as boolean}
              error={hasError ? errors[field.api_id] : undefined}
              label={`Select ${field.name.toLowerCase()}`}
            />
          </div>
        );

      default:
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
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

  // Group fields to show title first, then container layout for other fields
  const renderFields = () => {
    // Get the entry title field from container_settings
    const entryTitleFieldId = container_settings?.entryTitle || 'title';
    const titleField = fields.find(f => f.api_id === entryTitleFieldId);
    
    // Get all field IDs that are assigned to container_settings layout
    const getContainerFieldIds = () => {
      const fieldIds = new Set<string>();
      if (container_settings?.layout) {
        container_settings.layout.forEach(row => {
          row.columns.forEach(column => {
            if (column.fieldId) {
              fieldIds.add(column.fieldId);
            }
          });
        });
      }
      return fieldIds;
    };

    const containerFieldIds = getContainerFieldIds();

    // Always render title field separately at the top
    const shouldRenderTitleSeparately = titleField && !containerFieldIds.has(titleField.api_id);
    
    // Filter fields to exclude title field and featured image fields (but keep other default fields like description)
    const fieldsForRenderer = fields.filter(f => {
      const isFeaturedImage = f.api_id === 'featured_image' || f.api_id === 'featuredimage';
      return f.api_id !== entryTitleFieldId && !isFeaturedImage;
    });

    return (
      <>
        {/* Always render title field first (includes inline slug) */}
        {titleField && renderField(titleField, 0)}
        
        {/* Render remaining fields using container layout */}
        <FieldLayoutRenderer
          fields={fieldsForRenderer}
          renderField={renderField}
          container_settings={container_settings}
        />
      </>
    );
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
    { title: contentType.name, href: route('admin.content-manager.collection.index', contentType.api_id) },
    { title: `Edit ${contentType.singular_name}`, href: route('admin.content-manager.collection.edit', [contentType.api_id, entry.id]) },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={`Edit ${contentType.singular_name}`} />
      <div className="space-y-4">
        <div className="grid gap-4 lg:gap-6 lg:grid-cols-[320px_1fr]">
          {/* Sidebar - Modern Design */}
          <div className="space-y-4 order-2 lg:order-1">
            {/* Back Button - Modern */}
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start h-10 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              onClick={() => router.visit(route('admin.content-manager.collection.index', contentType.api_id))}
            >
              <ArrowLeft className="h-4 w-4 mr-3" />
              <span className="hidden sm:inline">Back to {contentType.plural_name}</span>
              <span className="sm:hidden">Back</span>
            </Button>

            {/* Quick Actions - Modern Card */}
            <div className="bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-xl p-3 sm:p-4 border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full shadow-sm"></div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Quick Actions</Label>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSubmit('draft')}
                  disabled={isSubmitting}
                  className="flex-1 h-8 text-xs font-medium bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200"
                >
                  <Save className="h-3 w-3 mr-1" />
                  <span className="hidden sm:inline">Draft</span>
                  <span className="sm:hidden">Save</span>
                </Button>
                
                <Button
                  size="sm"
                  onClick={() => handleSubmit('published')}
                  disabled={isSubmitting}
                  className="flex-1 h-8 text-xs font-medium transition-all duration-200"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  <span className="hidden sm:inline">Publish</span>
                  <span className="sm:hidden">Publish</span>
                </Button>
              </div>
            </div>

            {/* Information Card - Modern */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Information</h3>
              </div>
              <div className="p-3 sm:p-4 space-y-3">
                <div>
                  <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Content Type</Label>
                  <p className="text-xs text-slate-900 dark:text-slate-100 mt-1 font-medium">
                    {contentType.name} ({contentType.kind})
                  </p>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700"></div>

                <div>
                  <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Status</Label>
                  <Select
                    value={formData.status as string}
                    onValueChange={(value) => handleFieldChange('status', value)}
                  >
                    <SelectTrigger className="mt-1 h-7 text-xs border-slate-200 dark:border-slate-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700"></div>

                <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <div>
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Created by</Label>
                    <p className="text-xs text-slate-900 dark:text-slate-100 mt-1 font-medium">
                      {entry.created_by_name || auth.user.name}
                    </p>
                  </div>
                  <div className="w-6 h-6 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                      {(entry.created_by_name || auth.user.name).charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700"></div>

                <div className="space-y-2">
                  <div>
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Created</Label>
                    <p className="text-xs text-slate-900 dark:text-slate-100 mt-1 font-medium">
                      {formatDate(entry.created_at)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Last Updated</Label>
                    <p className="text-xs text-slate-900 dark:text-slate-100 mt-1 font-medium">
                      {formatDate(entry.updated_at)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Internationalization Card - Modern */}
            {contentType.is_translatable && (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Internationalization</h3>
                </div>
                <div className="p-3 sm:p-4">
                  <div className="flex items-start gap-2">
                    <div className="w-5 h-5 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-xs font-medium text-blue-700 dark:text-blue-300">🌐</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Multilingual Support</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        This content type supports multiple languages. You can create translations after saving.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Featured Image - Modern */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Featured Image</h3>
              </div>
              <div className="p-3 sm:p-4">
                <FeaturedImage 
                  value={formData.featured_image as string | null}
                  onChange={handleFeaturedImageChange}
                  error={errors.featured_image}
                />
              </div>
            </div>

            {/* Delete Action - Modern */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Danger Zone</h3>
              </div>
              <div className="p-3 sm:p-4">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                  className="w-full h-8 text-xs font-medium"
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Delete Entry
                </Button>
              </div>
            </div>
          </div>

          {/* Main Content - Modern */}
          <div className="space-y-4 order-1 lg:order-2">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">Edit {contentType.singular_name}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Update the details for your {contentType.singular_name.toLowerCase()}
                </p>
              </div>
              <div className="p-3 sm:p-4">
                {fields.length === 0 ? (
                  <Alert className="border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <AlertDescription>
                      No fields have been defined for this content type yet.
                      Add fields in the Content-Type Builder to start creating content.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-4">
                    {renderFields()}
                  </div>
                )}
              </div>
            </div>

            {/* SEO Section */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit(formData.status as 'draft' | 'published');
              }}
            >
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                    SEO Preview & Edit
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Optimize your content for search engines
                  </p>
                </div>
                <div className="p-3 sm:p-4">
                  <div className="border rounded-lg bg-white dark:bg-neutral-900 p-3 sm:p-4 shadow-sm max-w-2xl">
                    {/* Editable URL preview */}
                    <div className="text-xs text-blue-700 truncate mb-2 font-medium">
                      {`${window.location.origin}/${formData.slug || entry.slug || entry.id}`}
                    </div>
                    {/* Editable Meta Title */}
                    <Input
                      id="meta_title"
                      type="text"
                      value={formData.meta_title as string || ''}
                      onChange={e => handleFieldChange('meta_title', e.target.value)}
                      placeholder="Meta Title"
                      className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white truncate mb-2 border-0 p-0 bg-transparent focus:ring-0 focus:border-0"
                    />
                    {errors.meta_title && <p className="text-xs text-red-500 mb-2">{errors.meta_title}</p>}
                    {/* Editable Meta Description */}
                    <Textarea
                      id="meta_description"
                      value={formData.meta_description as string || ''}
                      onChange={e => handleFieldChange('meta_description', e.target.value)}
                      placeholder="Meta Description"
                      rows={2}
                      className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 mb-2 border-0 p-0 bg-transparent focus:ring-0 focus:border-0 resize-none"
                    />
                    {errors.meta_description && <p className="text-xs text-red-500 mb-2">{errors.meta_description}</p>}
                    {/* Editable Meta Keywords */}
                    <Input
                      id="meta_keywords"
                      type="text"
                      value={formData.meta_keywords as string || ''}
                      onChange={e => handleFieldChange('meta_keywords', e.target.value)}
                      placeholder="Meta Keywords (comma separated)"
                      className="text-xs text-gray-500 border-0 p-0 bg-transparent focus:ring-0 focus:border-0"
                    />
                    {errors.meta_keywords && <p className="text-xs text-red-500">{errors.meta_keywords}</p>}
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Mobile Floating Action Button */}
        <div className="lg:hidden fixed bottom-6 right-6 z-50">
          <div className="flex flex-col gap-3">
            <Button
              size="lg"
              onClick={() => handleSubmit('published')}
              disabled={isSubmitting}
              className="h-14 w-14 rounded-full shadow-lg bg-purple-600 hover:bg-purple-700"
            >
              <Eye className="h-6 w-6" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => handleSubmit('draft')}
              disabled={isSubmitting}
              className="h-14 w-14 rounded-full shadow-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
            >
              <Save className="h-6 w-6" />
            </Button>
            {contentType.pagebuilder_enabled && (
              <Button
                variant="outline"
                size="lg"
                asChild
                className="h-14 w-14 rounded-full shadow-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
              >
                <Link href={`/admin/pagebuilder/content-manager/${contentType.api_id}/${entry.id}`}>
                  <Columns className="h-6 w-6" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Action Sheet */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSubmit('draft')}
              disabled={isSubmitting}
              className="flex-1 h-11 font-medium"
            >
              <Save className="h-4 w-4 mr-2" />
              Save Draft
            </Button>
            <Button
              size="sm"
              onClick={() => handleSubmit('published')}
              disabled={isSubmitting}
              className="flex-1 h-11 font-medium"
            >
              <Eye className="h-4 w-4 mr-2" />
              Publish
            </Button>
            {contentType.pagebuilder_enabled && (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="flex-1 h-11 font-medium"
              >
                <Link href={`/admin/pagebuilder/content-manager/${contentType.api_id}/${entry.id}`}>
                  <Columns className="h-4 w-4 mr-2" />
                  Customize
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Delete Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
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
    </AppLayout>
  );
}
