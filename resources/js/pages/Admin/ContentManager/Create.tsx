import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Head, router } from '@inertiajs/react';
import { toast } from 'sonner';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { ArrowLeft, Save, Plus, Link, Copy, Edit, ChevronDown, ChevronUp, Eye, Columns, Menu } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import MediaPicker from '@/components/MediaPicker';
import RelationPicker from '@/components/RelationPicker';
import FeaturedImage from '@/components/FeaturedImage';
import { Alert, AlertDescription } from '@/components/ui/alert';
import FieldLayoutRenderer from '@/components/ui/field-layout-renderer';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import TextField from './partials/fields/textfield';
import BooleanField from './partials/fields/boolean';
import NumberField from './partials/fields/number';
import EmailField from './partials/fields/email';
import DatepickerField from './partials/fields/datepicker';
import PasswordField from './partials/fields/password';
import MediaField from './partials/fields/media';
import EnumerationField from './partials/fields/enumeration';
import JSONField from './partials/fields/json';
import RichTextareaMarkdownField from './partials/fields/richtextarea-markdown';
import ContentTypeSidebar from './partials/sidebar';
import { CategoryPicker } from '@/components/CategoryPicker';
import { TagPicker } from '@/components/TagPicker';
import { usePermissions } from '@/hooks/usePermissions';

const MdxRichTextEditor = lazy(() => import('@/components/MdxRichTextEditor'));

function MdxEditorFallback() {
  return (
    <div
      className="flex min-h-[320px] items-center justify-center rounded-md border bg-muted/30 text-sm text-muted-foreground"
      aria-busy="true"
    >
      Loading editor…
    </div>
  );
}

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  is_translatable: boolean;
  supports_categories: boolean;
  supports_tags: boolean;
  frontend_slug?: string;
}

interface FieldData {
  id?: string;
  name: string;
  api_id: string;
  type: string;
  options: Record<string, unknown>;
  validations: string[];
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  is_default?: boolean;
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

interface Props {
  contentType: ContentTypeData;
  fields: FieldData[];
  container_settings?: ContainerLayout;
  contentTypes: ContentTypeData[];
  categories?: any[];
  tags?: any[];
  abilities?: { publish: boolean };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

export default function CreateContentManager({ contentType, fields, container_settings, contentTypes, categories, tags, abilities, auth }: Props) {
  // Without publish rights a new entry is saved as a draft (the server enforces it too).
  const canPublish = abilities?.publish ?? true;
  // Technical details (type kind, schema link) are for people who manage content types.
  const canManageTypes = usePermissions().hasPermission('manage-content-types');
  const [formData, setFormData] = useState<Record<string, unknown>>({
    status: 'draft',
    featured_image: null,
    featuredimage: null,
    category_ids: [],
    tag_ids: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlugEditing, setIsSlugEditing] = useState(false);
  const [manualSlug, setManualSlug] = useState('');
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [isInformationOpen, setIsInformationOpen] = useState(false);
  const unsavedChanges = useUnsavedChangesGuard(formData);

  // Debug: Check if data is being passed correctly
  // console.log('Fields:', fields);
  // console.log('Container Settings:', container_settings);

  // Generate slug from title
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

    // Auto-generate slug from title in create mode
    if (apiId === 'title' && typeof value === 'string' && !isSlugEditing) {
      const generatedSlug = generateSlug(value);
      setFormData(prev => ({
        ...prev,
        slug: generatedSlug
      }));
      setManualSlug(generatedSlug);
    }

    // Clear error for this field
    if (errors[apiId]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[apiId];
        return newErrors;
      });
    }
  };

  // Handle manual slug editing
  const handleSlugChange = (value: string) => {
    const slug = generateSlug(value);
    setFormData(prev => ({
      ...prev,
      slug: slug
    }));
    setManualSlug(slug);
  };

  // Handle featured image change (sync both possible field api_ids)
  const handleFeaturedImageChange = (value: string | null) => {
    setFormData(prev => ({
      ...prev,
      featured_image: value,
      featuredimage: value,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.featured_image;
      delete next.featuredimage;
      return next;
    });
  };

  const handleSubmit = (status: 'draft' | 'published') => {
    setIsSubmitting(true);

    const submitData = {
      ...formData,
      status
    };

    router.post(route('admin.content-manager.collection.store', contentType.api_id), submitData, {
      onError: (errors) => {
        setErrors(errors);
        setIsSubmitting(false);
      },
      onSuccess: () => {
        setIsSubmitting(false);
        unsavedChanges.markSaved();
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
                <p className="text-sm text-red-500">{errors[field.api_id]}</p>
              )}
              
              {/* Inline URL with editable slug — LTR so layout matches under RTL page direction */}
              <div className="space-y-2">
                <div dir="ltr" className="text-left">
                  <div className="flex flex-row items-center gap-2 text-xs">
                    <span className="text-muted-foreground flex shrink-0 items-center gap-1 whitespace-nowrap">
                      <Link className="h-3 w-3" />
                      Public URL: {window.location.origin}/{contentType.frontend_slug || contentType.api_id}/
                    </span>
                    <div className="relative min-w-0 flex-1">
                      <Input
                        type="text"
                        value={slugValue}
                        onChange={(e) => handleSlugChange(e.target.value)}
                        placeholder="your-slug"
                        className={`h-8 text-left text-sm ${slugError ? 'border-red-500' : ''}`}
                        readOnly={!isSlugEditing}
                        onClick={() => !isSlugEditing && setIsSlugEditing(true)}
                      />
                      {!isSlugEditing && (
                        <div
                          className="absolute inset-0 flex items-center rounded-md bg-gray-100 px-3 text-left text-sm text-muted-foreground cursor-pointer dark:bg-gray-800"
                          onClick={() => setIsSlugEditing(true)}
                        >
                          {slugValue || 'Click to edit slug'}
                        </div>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                      title="Copy public URL"
                      onClick={async () => {
                        const segment = String(slugValue ?? '')
                          .trim()
                          .replace(/^\/+/, '')
                          .replace(/\/+$/, '');
                        const base = `${window.location.origin}/${contentType.frontend_slug || contentType.api_id}`;
                        const url = segment ? `${base}/${segment}` : base;
                        try {
                          await navigator.clipboard.writeText(url);
                          toast.success('URL copied to clipboard');
                        } catch {
                          toast.error('Could not copy URL');
                        }
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span className="sr-only">Copy public URL</span>
                    </Button>
                  </div>
                </div>
                {slugError && (
                  <p className="text-sm text-red-500">{errors.slug}</p>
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
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'slug':
        // Skip rendering slug field separately since it's now inline with title
        return null;

      case 'excerpt':
      case 'textarea':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Textarea
              id={field.api_id}
              value={(value as string) || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              className={hasError ? 'border-red-500' : ''}
              rows={field.type === 'excerpt' ? 3 : 6}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'richtext':
        return (
          <Suspense key={field.id || field.api_id} fallback={<MdxEditorFallback />}>
            <MdxRichTextEditor
              value={value as string || ''}
              onChange={(newValue) => handleFieldChange(field.api_id, newValue)}
              label={formatFieldName(field.name)}
              required={field.is_required}
              error={hasError ? errors[field.api_id] : undefined}
              placeholder={`Enter ${field.name.toLowerCase()}`}
            />
          </Suspense>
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
              <ModernToggle
                id={field.api_id}
                checked={Boolean(value)}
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
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <DatepickerField
              id={field.api_id}
              inline
              value={String(value || '')}
              onChange={(v) => handleFieldChange(field.api_id, v)}
              error={hasError ? (errors[field.api_id] as string) : undefined}
              showTimeSelect={false}
            />
          </div>
        );

      case 'datetime':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <DatepickerField
              id={field.api_id}
              inline
              value={String(value || '')}
              onChange={(v) => handleFieldChange(field.api_id, v)}
              error={hasError ? (errors[field.api_id] as string) : undefined}
              showTimeSelect
            />
          </div>
        );

      case 'time':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="time"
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

      case 'url':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="url"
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

      case 'select':
      case 'enumeration': {
        const options = field.options as { values?: string[] } || {};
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

  // Handle Enter key to save as draft (except in textarea)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && tag !== 'TEXTAREA' && tag !== 'INPUT') {
        e.preventDefault();
        handleSubmit('draft');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [formData]);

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
        {/* Always render title field first */}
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
    { title: `Create ${contentType.singular_name}`, href: route('admin.content-manager.collection.create', contentType.api_id) },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      {unsavedChanges.dialog}
      <Head title={`Create ${contentType.singular_name}`} />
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
                
                {canPublish && (
                  <Button
                    size="sm"
                    onClick={() => handleSubmit('published')}
                    disabled={isSubmitting}
                    className="flex-1 h-8 text-xs font-medium transition-all duration-200"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    <span className="hidden sm:inline">Publish</span>
                    <span className="sm:hidden">Publish</span>
                  </Button>
                )}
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
                    {contentType.name}{canManageTypes && ` (${contentType.kind})`}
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
                      {canPublish && <SelectItem value="published">Published</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700"></div>

                <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <div>
                    <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Created by</Label>
                    <p className="text-xs text-slate-900 dark:text-slate-100 mt-1 font-medium">
                      {auth.user.name}
                    </p>
                  </div>
                  <div className="w-6 h-6 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium text-purple-700 dark:text-purple-300">
                      {auth.user.name.charAt(0).toUpperCase()}
                    </span>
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

            {/* Categories Card - Modern */}
            {contentType.supports_categories && categories && (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Categories</h3>
                </div>
                <div className="p-3 sm:p-4">
                  <CategoryPicker
                    categories={categories}
                    selectedIds={formData.category_ids as number[] || []}
                    onChange={(ids) => handleFieldChange('category_ids', ids)}
                    placeholder="Select categories"
                  />
                  {errors.category_ids && (
                    <p className="text-xs text-red-500 mt-1">{errors.category_ids}</p>
                  )}
                </div>
              </div>
            )}

            {/* Tags Card - Modern */}
            {contentType.supports_tags && tags && (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Tags</h3>
                </div>
                <div className="p-3 sm:p-4">
                  <TagPicker
                    tags={tags}
                    selectedIds={formData.tag_ids as number[] || []}
                    onChange={(ids) => handleFieldChange('tag_ids', ids)}
                    placeholder="Select tags"
                  />
                  {errors.tag_ids && (
                    <p className="text-xs text-red-500 mt-1">{errors.tag_ids}</p>
                  )}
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
                  value={(formData.featured_image ?? formData.featuredimage) as string | null}
                  onChange={handleFeaturedImageChange}
                  error={errors.featured_image || errors.featuredimage}
                />
              </div>
            </div>
          </div>

          {/* Main Content - Modern */}
          <div className="space-y-4 order-1 lg:order-2">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">Create {contentType.singular_name}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Fill in the details for your {contentType.singular_name.toLowerCase()}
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
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
