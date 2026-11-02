import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Save, Eye, Columns, Link as LinkIcon, Copy, Plus, FileText } from 'lucide-react';
import ContentSidebarLayout from '@/layouts/content-sidebar-layout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import TextField from './partials/fields/textfield';
import BooleanField from './partials/fields/boolean';
import NumberField from './partials/fields/number';
import EmailField from './partials/fields/email';
import DatepickerField from './partials/fields/datepicker';
import PasswordField from './partials/fields/password';
import MediaField from './partials/fields/media';
import EnumerationField from './partials/fields/enumeration';
import JSONField from './partials/fields/json';
import RichTextareaBlocksField from './partials/fields/richtextarea-blocks';
import RichTextareaMarkdownField from './partials/fields/richtextarea-markdown';
import ContentTypeSidebar from './partials/sidebar';
import { CategoryPicker } from '@/components/CategoryPicker';
import { TagPicker } from '@/components/TagPicker';
import { usePermissions } from '@/hooks/usePermissions';

interface Props {
  contentType: any;
  fields: any[];
  entry: any;
  contentTypes: any;
  categories?: any[];
  tags?: any[];
  selectedCategoryIds?: number[];
  selectedTagIds?: number[];
  auth: any;
}

export default function SingleIndex({ contentType, fields, entry, contentTypes, auth, categories, tags, selectedCategoryIds, selectedTagIds }: Props) {
  // Technical details (type kind, schema link) are for people who manage content types.
  const canManageTypes = usePermissions().hasPermission('manage-content-types');
  const [formData, setFormData] = useState<Record<string, any>>({
    ...(entry || {}),
    category_ids: selectedCategoryIds || [],
    tag_ids: selectedTagIds || [],
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<'draft' | 'published'>(entry?.status || 'draft');
  const [isSlugEditing, setIsSlugEditing] = useState(false);
  const [manualSlug, setManualSlug] = useState(entry?.slug || '');

  console.log(formData);
  console.log(entry);
  console.log(contentType);
  console.log(fields);

  // Check if this is a create or update scenario
  const isCreating = !entry;
  const isUpdating = !!entry;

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

  const handleFieldValueChange = (api_id: string, value: any) => {
    setFormData(prev => ({ ...prev, [api_id]: value }));

    // Auto-generate slug from title
    if (api_id === 'title' && typeof value === 'string' && !isSlugEditing) {
      const generatedSlug = generateSlug(value);
      setFormData(prev => ({
        ...prev,
        slug: generatedSlug
      }));
      setManualSlug(generatedSlug);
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

  const handleSubmit = async (e: React.FormEvent, submitStatus?: 'draft' | 'published') => {
    e.preventDefault();
    setSaving(true);

    const submitData = {
      ...formData,
      status: submitStatus || status
    };

    try {
      await router.put(route('admin.content-manager.single.update', contentType.api_id), submitData, {
        preserveScroll: true,
        onSuccess: () => {
          const message = isCreating ? 'Content created successfully!' : 'Content updated successfully!';
          toast.success(message);
          if (submitStatus) {
            setStatus(submitStatus);
          }
        },
        onError: (errors) => {
          const message = isCreating ? 'Failed to create content.' : 'Failed to update content.';
          toast.error(message);
          console.error(errors);
        },
        onFinish: () => setSaving(false),
      });
    } catch (err: any) {
      const message = isCreating ? 'Failed to create content.' : 'Failed to update content.';
      toast.error(err?.message || message);
      setSaving(false);
    }
  };

  const handleSidebarSelect = (ct: any) => {
    if (ct.kind === 'collection') {
      router.get(`/admin/content-manager/collection/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
    } else {
      router.get(`/admin/content-manager/single/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
    }
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Manager', href: route('admin.content-manager.index') },
    { title: contentType.name, href: route('admin.content-manager.single.index', contentType.api_id) },
  ];

  const renderField = (field: any) => {
    const value = formData[field.api_id] || '';
    
    switch (field.type) {
      case 'text':
        // Special handling for title field to include slug inline
        if (field.api_id === 'title') {
          const slugValue = manualSlug || (formData.slug as string) || '';
          
          return (
            <div key={field.id || field.api_id} className="space-y-2">
              <Label htmlFor={field.api_id} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                {field.name}
                {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
              </Label>
              <Input
                id={field.api_id}
                type="text"
                value={value as string || ''}
                onChange={(e) => handleFieldValueChange(field.api_id, e.target.value)}
                placeholder={`Enter ${field.name.toLowerCase()}`}
              />
              
              {/* Inline URL with editable slug — LTR so layout matches under RTL page direction */}
              <div className="space-y-2">
                <div dir="ltr" className="text-left">
                  <div className="flex flex-row items-center gap-2 text-xs">
                    <span className="text-muted-foreground flex shrink-0 items-center gap-1 whitespace-nowrap">
                      <LinkIcon className="h-3 w-3" />
                      Public URL: {window.location.origin}/{contentType.frontend_slug || contentType.api_id}/
                    </span>
                    <div className="relative min-w-0 flex-1">
                      <Input
                        type="text"
                        value={slugValue}
                        onChange={(e) => handleSlugChange(e.target.value)}
                        placeholder="your-slug"
                        className="h-8 text-left text-sm"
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
              </div>
            </div>
          );
        }
        
        // Regular text field
        return <TextField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'boolean':
        return <BooleanField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'number':
        return <NumberField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'decimal':
        return <NumberField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'email':
        return <EmailField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'url':
        return <TextField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'date':
        return <DatepickerField key={field.api_id} value={String(value ?? '')} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} showTimeSelect={false} />;
      case 'datetime':
        return <DatepickerField key={field.api_id} value={String(value ?? '')} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} showTimeSelect />;
      case 'time':
        return <TextField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'password':
        return <PasswordField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'image':
        return <MediaField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} allowMultiple={field.options?.multiple !== false} />;
      case 'media':
        return <MediaField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} allowMultiple={field.options?.multiple !== false} />;
      case 'gallery':
        return <MediaField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} allowMultiple />;
      case 'enumeration':
        return <EnumerationField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} options={field.options?.values || []} multiple={field.options?.multiple} />;
      case 'json':
        return <JSONField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'richtext':
        return <RichTextareaBlocksField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'richtext_blocks':
        return <RichTextareaBlocksField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      case 'richtext_markdown':
        return <RichTextareaMarkdownField key={field.api_id} value={value} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
      default:
        return null;
    }
  };

  return (
    <ContentSidebarLayout
      sidebar={
        <ContentTypeSidebar
          contentTypes={contentTypes}
          selectedType={contentType}
          onSelect={handleSidebarSelect}
          onCreate={() => {}}
        />
      }
      breadcrumbs={breadcrumbs}
      auth={auth}
      noPadding
    >
      <Head title={`${contentType.name} - Content`} />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl lg:text-2xl font-bold">{contentType.name}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {isCreating 
              ? `Fill in the details to create your ${contentType.name.toLowerCase()}`
              : `Manage content for ${contentType.name.toLowerCase()}`
            }
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 items-center justify-between p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">Status:</span>
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
            status === 'published' 
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
          }`}>
            {status === 'published' ? 'Published' : 'Draft'}
          </span>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {status === 'published' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => handleSubmit(e, 'draft')}
              disabled={saving}
            >
              <FileText className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{saving ? 'Saving...' : 'Draft'}</span>
              <span className="sm:hidden">{saving ? '...' : 'Draft'}</span>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => handleSubmit(e, 'draft')}
              disabled={saving}
            >
              <FileText className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save as Draft'}</span>
              <span className="sm:hidden">{saving ? '...' : 'Save Draft'}</span>
            </Button>
          )}

          {status === 'draft' ? (
            <Button
              size="sm"
              onClick={(e) => handleSubmit(e, 'published')}
              disabled={saving}
            >
              <Save className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{saving ? 'Publishing...' : 'Publish'}</span>
              <span className="sm:hidden">{saving ? '...' : 'Publish'}</span>
            </Button>
          ) : (
             <Button
              size="sm"
              onClick={(e) => handleSubmit(e, 'published')}
              disabled={saving}
            >
              <Save className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{saving ? 'Updating...' : 'Update'}</span>
              <span className="sm:hidden">{saving ? '...' : 'Update'}</span>
            </Button>
          )}

          {isUpdating && (
            <Button variant="outline" asChild size="sm">
              <a href={route('admin.content-manager.preview', [contentType.api_id, entry?.slug || entry?.id])} target="_blank" rel="noopener noreferrer">
                <Eye className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Preview</span>
                <span className="sm:hidden">View</span>
              </a>
            </Button>
          )}

          {contentType.pagebuilder_enabled && (
            <Button variant="outline" asChild size="sm">
              <a href={`/admin/pagebuilder/content-manager/${contentType.api_id}/${entry?.id || 'new'}`}>
                <Columns className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Customize</span>
                <span className="sm:hidden">Edit</span>
              </a>
            </Button>
          )}

          {canManageTypes && (
            <Button variant="outline" asChild size="sm">
              <a href={route('admin.content-types.show', contentType.id)} target="_blank" rel="noopener noreferrer">
                <LinkIcon className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">View Content Type</span>
                <span className="sm:hidden">Type</span>
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Content Form & Sidebar Grid */}
      <div className="grid gap-4 lg:gap-6 lg:grid-cols-[1fr_320px] mt-6">
        {/* Main Content Form */}
        <div className="space-y-6 order-1 lg:order-1">
          <div className="border border-muted-foreground/10 bg-white dark:bg-neutral-900 p-3 sm:p-4 lg:p-6 rounded-md shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              {contentType.fields && contentType.fields.length > 0 ? (
                contentType.fields.map(renderField)
              ) : (
                <div className="text-muted-foreground text-sm">No fields defined for this content type.</div>
              )}
            </form>
          </div>
        </div>

        {/* Right Sidebar - Taxonomies & Metadata */}
        <div className="space-y-4 order-2 lg:order-2">
          {/* Categories Card - Modern */}
          {contentType.supports_categories && categories && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Categories</h3>
              </div>
              <div className="p-3 sm:p-4">
                <CategoryPicker
                  categories={categories}
                  selectedIds={formData.category_ids || []}
                  onChange={(ids) => handleFieldValueChange('category_ids', ids)}
                  placeholder="Select categories"
                />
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
                  selectedIds={formData.tag_ids || []}
                  onChange={(ids) => handleFieldValueChange('tag_ids', ids)}
                  placeholder="Select tags"
                />
              </div>
            </div>
          )}

          {/* Metadata Info Card */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Information</h3>
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <div>
                <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">Last Updated</Label>
                <p className="text-xs text-slate-900 dark:text-slate-100 mt-1 font-medium italic">
                  {entry?.updated_at ? new Date(entry.updated_at).toLocaleString() : 'Never'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ContentSidebarLayout>
  );
} 