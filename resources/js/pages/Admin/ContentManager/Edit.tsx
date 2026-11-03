import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { RevisionsPanel, type RevisionItem } from '@/components/entries/revisions-panel';
import { WorkflowPanel, type WorkflowData } from '@/components/entries/workflow-panel';
import { Head, router, Link } from '@inertiajs/react';
import { toast } from 'sonner';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { ArrowLeft, Save, Eye, Trash2, Link as LinkIcon, Copy, Edit, Columns, MoreHorizontal, ChevronDown, ChevronUp, Menu, Image } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DatepickerField from './partials/fields/datepicker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ModernToggle } from '@/components/ui/modern-toggle';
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
import { CategoryPicker } from '@/components/CategoryPicker';
import { TagPicker } from '@/components/TagPicker';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  pagebuilder_enabled: boolean;
  is_frontend_enabled?: boolean;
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

/** Types that can hold locale-specific copy when the content type is translatable, even if the field was not toggled in the builder. */
const LOCALE_OVERRIDABLE_FIELD_TYPES = new Set(['text', 'textarea', 'richtext', 'email', 'json']);

function isFieldEligibleForLocaleOverrides(field: FieldData, contentType: ContentTypeData): boolean {
  if (!contentType.is_translatable) {
    return false;
  }
  if (field.api_id === 'slug') {
    return false;
  }
  if (field.api_id === 'featured_image' || field.api_id === 'featuredimage') {
    return false;
  }
  if (field.is_translatable) {
    return true;
  }
  return LOCALE_OVERRIDABLE_FIELD_TYPES.has(field.type);
}

interface TranslationLanguage {
  id: number;
  code: string;
  name: string;
  native_name?: string | null;
  locale?: string | null;
  is_rtl: boolean;
  /** True when this row is the frontend default in Language settings (primary tab). */
  is_frontend_default?: boolean;
}

function buildInitialLocaleTranslations(
  fields: FieldData[],
  translationLanguages: TranslationLanguage[],
  defaultLanguageCode: string,
  entryTranslations: Record<string, Record<string, string>>,
  contentType: ContentTypeData,
): Record<string, Record<string, unknown>> {
  const seed: Record<string, Record<string, unknown>> = {};
  const secondary = translationLanguages.filter((l) => l.code !== defaultLanguageCode);
  for (const lang of secondary) {
    seed[lang.code] = { ...(entryTranslations[lang.code] || {}) };
    for (const field of fields) {
      if (!isFieldEligibleForLocaleOverrides(field, contentType)) {
        continue;
      }
      const raw = seed[lang.code][field.api_id];
      if (raw === undefined) {
        continue;
      }
      if (field.type === 'boolean' && typeof raw === 'string') {
        seed[lang.code][field.api_id] = raw === '1' || raw === 'true';
        continue;
      }
      if (typeof raw === 'string' && ['image', 'gallery', 'relation', 'json'].includes(field.type)) {
        try {
          seed[lang.code][field.api_id] = JSON.parse(raw);
        } catch {
          /* keep string */
        }
      }
    }
  }
  return seed;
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
  featuredimage?: string;
  [key: string]: unknown;
}

function pickEntryFeaturedImageUrl(entry: EntryData): string | null {
  const a = entry.featured_image;
  const b = entry.featuredimage;
  if (typeof a === 'string' && a.trim()) return a;
  if (typeof b === 'string' && b.trim()) return b;
  return null;
}

interface Props {
  contentType: ContentTypeData;
  fields: FieldData[];
  entry: EntryData;
  container_settings?: ContainerLayout;
  categories?: any[];
  tags?: any[];
  selectedCategoryIds?: number[];
  selectedTagIds?: number[];
  translationLanguages?: TranslationLanguage[];
  defaultLanguageCode?: string;
  entryTranslations?: Record<string, Record<string, string>>;
  collection_allow_comments?: boolean;
  entry_supports_comments_override?: boolean;
  /** What the current user may do with this entry (checked again on the server). */
  abilities?: { create: boolean; publish: boolean; update: boolean; delete: boolean; forceDelete: boolean };
  /** The editorial workflow, present when entries are stored in the shared tables (3.4.2). */
  workflow?: WorkflowData;
  /** Saves of this entry, present when entries are stored in the shared tables (3.4.3). */
  revisions?: RevisionItem[];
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

function normalizeCommentsOverride(entry: EntryData): 'inherit' | 'show' | 'hide' {
  const r = entry.comments_override;
  if (r === 'show' || r === 'hide') {
    return r;
  }
  return 'inherit';
}

export default function EditContentManager({
  contentType,
  fields,
  entry,
  container_settings,
  categories,
  tags,
  selectedCategoryIds,
  selectedTagIds,
  auth,
  translationLanguages = [],
  defaultLanguageCode = 'en',
  entryTranslations = {},
  collection_allow_comments = true,
  entry_supports_comments_override = false,
  abilities,
  workflow,
  revisions,
}: Props) {
  // Technical details (type kind, schema link) are for people who manage content types.
  const canManageTypes = usePermissions().hasPermission('manage-content-types');
  // Without publish rights the entry keeps its status: one Save button, no Publish/Unpublish.
  const canPublish = abilities?.publish ?? true;
  const canDelete = abilities?.delete ?? true;
  const initialFeaturedUrl = pickEntryFeaturedImageUrl(entry);
  const [formData, setFormData] = useState<Record<string, unknown>>({
    ...entry,
    status: entry.status || 'draft',
    featured_image: initialFeaturedUrl,
    featuredimage: initialFeaturedUrl,
    category_ids: selectedCategoryIds || [],
    tag_ids: selectedTagIds || [],
    comments_override: normalizeCommentsOverride(entry),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSlugEditing, setIsSlugEditing] = useState(false);
  const [manualSlug, setManualSlug] = useState(entry.slug || '');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const [isInformationOpen, setIsInformationOpen] = useState(false);

  const formDataRef = useRef<Record<string, unknown>>(formData);
  const featuredAutoSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    formDataRef.current = formData;
  }, [formData]);

  useEffect(() => {
    return () => {
      if (featuredAutoSaveTimerRef.current !== null) {
        window.clearTimeout(featuredAutoSaveTimerRef.current);
      }
    };
  }, []);

  const secondaryLanguages = useMemo(
    () => translationLanguages.filter((l) => l.code !== defaultLanguageCode),
    [translationLanguages, defaultLanguageCode],
  );

  const primaryLanguageMeta = useMemo(
    () => translationLanguages.find((l) => l.code === defaultLanguageCode),
    [translationLanguages, defaultLanguageCode],
  );

  const primaryTabLabel = useMemo(() => {
    return primaryLanguageMeta?.native_name || primaryLanguageMeta?.name || defaultLanguageCode;
  }, [primaryLanguageMeta, defaultLanguageCode]);

  const seoPreviewUrl = useMemo(() => {
    const segment = String(manualSlug || (formData.slug as string) || entry.slug || entry.id || '')
      .trim()
      .replace(/^\/+/, '')
      .replace(/\/+$/, '');
    const base = `${window.location.origin}/${contentType.frontend_slug || contentType.api_id}`;
    return segment ? `${base}/${segment}` : base;
  }, [manualSlug, formData.slug, entry.slug, entry.id, contentType.frontend_slug, contentType.api_id]);

  const [localeTranslations, setLocaleTranslations] = useState<Record<string, Record<string, unknown>>>(() =>
    buildInitialLocaleTranslations(fields, translationLanguages, defaultLanguageCode, entryTranslations, contentType),
  );

  const unsavedChanges = useUnsavedChangesGuard(useMemo(() => ({ formData, localeTranslations }), [formData, localeTranslations]));

  useEffect(() => {
    setLocaleTranslations(
      buildInitialLocaleTranslations(fields, translationLanguages, defaultLanguageCode, entryTranslations, contentType),
    );
    // Re-sync when server entry changes (e.g. after save); avoid depending on `fields` reference churn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id, entry.updated_at, contentType.api_id, contentType.is_translatable, defaultLanguageCode, translationLanguages, entryTranslations]);

  const handleTranslationFieldChange = (langCode: string, apiId: string, value: unknown) => {
    setLocaleTranslations((prev) => ({
      ...prev,
      [langCode]: {
        ...(prev[langCode] || {}),
        [apiId]: value,
      },
    }));
  };

  const serializeLocaleTranslationsForSubmit = useCallback((): Record<string, Record<string, unknown>> => {
    const out: Record<string, Record<string, unknown>> = {};
    for (const lang of secondaryLanguages) {
      const slice = localeTranslations[lang.code] || {};
      out[lang.code] = {};
      for (const field of fields) {
        if (!isFieldEligibleForLocaleOverrides(field, contentType)) {
          continue;
        }
        if (!Object.prototype.hasOwnProperty.call(slice, field.api_id)) {
          continue;
        }
        const v = slice[field.api_id];
        if (v === undefined || v === null) {
          continue;
        }
        out[lang.code][field.api_id] = v;
      }
    }
    return out;
  }, [secondaryLanguages, localeTranslations, fields, contentType]);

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

  /** Persist current form (including featured image) via the same update route as “Update”. */
  const persistEntryFromRef = useCallback(() => {
    const data = formDataRef.current;
    const status = (data.status as string) || entry.status || 'draft';
    const submitData = {
      ...data,
      status,
      _method: 'PUT' as const,
      ...(contentType.is_translatable ? { locale_translations: serializeLocaleTranslationsForSubmit() } : {}),
    };

    router.post(route('admin.content-manager.collection.update', [contentType.api_id, entry.id]), submitData as never, {
      preserveScroll: true,
      onError: (errs) => {
        setErrors(errs);
        toast.error('Could not save your changes. Fix any errors above and try again.');
      },
      onSuccess: () => {
        const raw = formDataRef.current.featured_image ?? formDataRef.current.featuredimage;
        const hasImage = typeof raw === 'string' && raw.trim() !== '';
        toast.success(hasImage ? 'Featured image updated.' : 'Featured image removed.');
      },
    });
  }, [
    contentType.api_id,
    contentType.is_translatable,
    entry.id,
    entry.status,
    serializeLocaleTranslationsForSubmit,
  ]);

  // Handle featured image change (sync both possible column / field api_ids) + auto-save on edit screen
  const handleFeaturedImageChange = (value: string | null) => {
    setFormData((prev) => {
      const next = { ...prev, featured_image: value, featuredimage: value };
      formDataRef.current = next;
      return next;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.featured_image;
      delete next.featuredimage;
      return next;
    });

    if (featuredAutoSaveTimerRef.current !== null) {
      window.clearTimeout(featuredAutoSaveTimerRef.current);
    }
    featuredAutoSaveTimerRef.current = window.setTimeout(() => {
      featuredAutoSaveTimerRef.current = null;
      persistEntryFromRef();
    }, 400);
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

  const handleSubmit = (requestedStatus: 'draft' | 'published') => {
    const status = canPublish ? requestedStatus : (entry.status as 'draft' | 'published');
    setIsSubmitting(true);

    const submitData = {
      ...formData,
      status,
      _method: 'PUT',
      ...(contentType.is_translatable ? { locale_translations: serializeLocaleTranslationsForSubmit() } : {}),
    };

    router.post(route('admin.content-manager.collection.update', [contentType.api_id, entry.id]), submitData as never, {
      preserveScroll: true,
      onError: (errors) => {
        setErrors(errors);
        setIsSubmitting(false);
        toast.error('Failed to save. Please check the form for errors.');
      },
      onSuccess: () => {
        setIsSubmitting(false);
        unsavedChanges.markSaved();

        const isPublishing = status === 'published' && entry.status !== 'published';
        const isUpdating = status === 'published' && entry.status === 'published';

        let message = 'Saved successfully!';
        if (isPublishing) message = 'Published successfully!';
        if (isUpdating) message = 'Updated successfully!';
        if (status === 'draft') message = canPublish ? 'Draft saved successfully!' : 'Draft saved. An editor will review and publish it.';

        toast.success(message);
      },
    });
  };

  const handleDelete = () => {
    router.delete(route('admin.content-manager.collection.destroy', [contentType.api_id, entry.id]), {
      onSuccess: () => {
        unsavedChanges.markSaved();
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
                        value={typeof slugValue === 'string' ? slugValue : ''}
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
                          {typeof slugValue === 'string' && slugValue ? slugValue : 'Click to edit slug'}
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
              <p className="text-sm text-red-500">{typeof errors[field.api_id] === 'string' ? errors[field.api_id] : ''}</p>
            )}
          </div>
        );

      case 'richtext':
        return (
          <Suspense key={field.id || field.api_id} fallback={<MdxEditorFallback />}>
            <MdxRichTextEditor
              value={value as string || ''}
              onChange={(newValue: string) => handleFieldChange(field.api_id, newValue)}
              label={formatFieldName(field.name)}
              required={field.is_required}
              error={hasError ? (errors[field.api_id] as string) : undefined}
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

  const renderTranslationField = (field: FieldData, langCode: string): React.ReactNode => {
    if (field.api_id === 'slug') {
      return null;
    }
    const value = localeTranslations[langCode]?.[field.api_id];
    const onCh = (v: unknown) => handleTranslationFieldChange(langCode, field.api_id, v);

    switch (field.type) {
      case 'text':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              <Badge variant="outline" className="text-xs font-normal">
                Translation
              </Badge>
            </Label>
            <Input
              id={`${langCode}-${field.api_id}`}
              type="text"
              value={(value as string) || ''}
              onChange={(e) => onCh(e.target.value)}
              placeholder={`${field.name} (${langCode})`}
              dir="auto"
            />
          </div>
        );

      case 'excerpt':
      case 'textarea':
        return (
          <div key={`${langCode}-${field.id || field.api_id}`} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              <Badge variant="outline" className="text-xs font-normal">
                Translation
              </Badge>
            </Label>
            <Textarea
              id={`${langCode}-${field.api_id}`}
              value={(value as string) || ''}
              onChange={(e) => onCh(e.target.value)}
              placeholder={`${field.name} (${langCode})`}
              dir="auto"
              rows={field.type === 'excerpt' ? 3 : 6}
            />
          </div>
        );

      case 'richtext':
        return (
          <Suspense key={`${langCode}-${field.id || field.api_id}`} fallback={<MdxEditorFallback />}>
            <MdxRichTextEditor
              value={(value as string) || ''}
              onChange={(newValue: string) => onCh(newValue)}
              label={formatFieldName(field.name)}
              required={false}
              placeholder={`${field.name} (${langCode})`}
            />
          </Suspense>
        );

      case 'number':
      case 'integer':
      case 'decimal':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
            </Label>
            <Input
              id={`${langCode}-${field.api_id}`}
              type="number"
              value={value === undefined || value === '' ? '' : String(value)}
              onChange={(e) => onCh(e.target.value === '' ? '' : Number(e.target.value))}
              step={field.type === 'decimal' ? '0.01' : '1'}
            />
          </div>
        );

      case 'boolean':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
            </Label>
            <div className="flex items-center space-x-2">
              <ModernToggle id={`${langCode}-${field.api_id}`} checked={Boolean(value)} onCheckedChange={(checked) => onCh(checked)} />
            </div>
          </div>
        );

      case 'date':
        return (
          <div key={`${langCode}-${field.id || field.api_id}`} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              <Badge variant="outline" className="text-xs font-normal">
                Translation
              </Badge>
            </Label>
            <DatepickerField
              id={`${langCode}-${field.api_id}`}
              inline
              value={String(value ?? '')}
              onChange={(v) => onCh(v)}
              showTimeSelect={false}
            />
          </div>
        );

      case 'datetime':
        return (
          <div key={`${langCode}-${field.id || field.api_id}`} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              <Badge variant="outline" className="text-xs font-normal">
                Translation
              </Badge>
            </Label>
            <DatepickerField
              id={`${langCode}-${field.api_id}`}
              inline
              value={String(value ?? '')}
              onChange={(v) => onCh(v)}
              showTimeSelect
            />
          </div>
        );

      case 'email':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`}>{formatFieldName(field.name)}</Label>
            <Input
              id={`${langCode}-${field.api_id}`}
              type="email"
              value={String(value ?? '')}
              onChange={(e) => onCh(e.target.value)}
            />
          </div>
        );

      case 'enumeration': {
        const options = (field.options as { values?: string[] }) || { values: [] };
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label>{formatFieldName(field.name)}</Label>
            <Select value={String(value ?? '')} onValueChange={(v) => onCh(v)}>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${field.name}`} />
              </SelectTrigger>
              <SelectContent>
                {options.values?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      }

      case 'json':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`}>{formatFieldName(field.name)}</Label>
            <Textarea
              id={`${langCode}-${field.api_id}`}
              value={typeof value === 'string' ? value : JSON.stringify(value || {}, null, 2)}
              onChange={(e) => {
                try {
                  onCh(JSON.parse(e.target.value));
                } catch {
                  onCh(e.target.value);
                }
              }}
              rows={6}
            />
          </div>
        );

      case 'image':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label>{formatFieldName(field.name)}</Label>
            <MediaPicker
              value={value as never}
              onChange={(mediaItem) => onCh(mediaItem)}
              label={`Select ${field.name} (${langCode})`}
            />
          </div>
        );

      case 'gallery':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label>{formatFieldName(field.name)}</Label>
            <MediaPicker
              value={value as never}
              onChange={(mediaItems) => onCh(mediaItems)}
              multiple
              label={`Select ${field.name} (${langCode})`}
            />
          </div>
        );

      case 'relation':
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label>{formatFieldName(field.name)}</Label>
            <RelationPicker
              value={value as never}
              onChange={(selected) => onCh(selected)}
              targetContentType={field.options?.content_type as string}
              displayField="title"
              multiple={field.options?.multiple as boolean}
              label={`Select ${field.name} (${langCode})`}
            />
          </div>
        );

      default:
        return (
          <div key={field.id || field.api_id} className="space-y-2">
            <Label htmlFor={`${langCode}-${field.api_id}`} className="flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {formatFieldName(field.name)}
              <Badge variant="outline" className="text-xs">
                {field.type}
              </Badge>
            </Label>
            <Input
              id={`${langCode}-${field.api_id}`}
              type="text"
              value={(value as string) || ''}
              onChange={(e) => onCh(e.target.value)}
            />
          </div>
        );
    }
  };

  const renderTranslationLocaleFields = (lang: TranslationLanguage) => {
    const list = fields.filter((f) => isFieldEligibleForLocaleOverrides(f, contentType));
    if (list.length === 0) {
      return (
        <Alert className="border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
          <AlertDescription>
            No fields can be overridden for this locale. Text, rich text, and similar fields are included automatically when the content
            type has translations enabled; media and relations must be marked translatable in the content type builder.
          </AlertDescription>
        </Alert>
      );
    }
    return (
      <div className="space-y-4" dir={lang.is_rtl ? 'rtl' : 'ltr'}>
        <p className="text-xs text-muted-foreground">
          Overrides for <span className="font-medium text-foreground">{lang.native_name || lang.name}</span> ({lang.locale || lang.code}). The
          frontend default locale is edited on the primary tab and stored on the main row; save once to persist every tab.
        </p>
        {list.map((f) => renderTranslationField(f, lang.code))}
      </div>
    );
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

  const showTranslationTabs = contentType.is_translatable && secondaryLanguages.length > 0;

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
    { title: contentType.name, href: route('admin.content-manager.collection.index', contentType.api_id) },
    { title: `Edit ${contentType.singular_name}`, href: route('admin.content-manager.collection.edit', [contentType.api_id, entry.id]) },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      {unsavedChanges.dialog}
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
                {canPublish ? (
                  <>
                    {entry.status === 'published' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSubmit('draft')}
                        disabled={isSubmitting}
                        className="flex-1 h-8 text-xs font-medium bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200"
                      >
                        <Save className="h-3 w-3 mr-1" />
                        <span className="hidden sm:inline">Draft</span>
                        <span className="sm:hidden">Draft</span>
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSubmit('draft')}
                        disabled={isSubmitting}
                        className="flex-1 h-8 text-xs font-medium bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200"
                      >
                        <Save className="h-3 w-3 mr-1" />
                        <span className="hidden sm:inline">Save Draft</span>
                        <span className="sm:hidden">Save</span>
                      </Button>
                    )}
                    
                    {entry.status === 'draft' ? (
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
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleSubmit('published')}
                        disabled={isSubmitting}
                        className="flex-1 h-8 text-xs font-medium transition-all duration-200"
                      >
                        <Save className="h-3 w-3 mr-1" />
                        <span className="hidden sm:inline">Update</span>
                        <span className="sm:hidden">Update</span>
                      </Button>
                    )}
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleSubmit(entry.status as 'draft' | 'published')}
                    disabled={isSubmitting}
                    className="flex-1 h-8 text-xs font-medium transition-all duration-200"
                  >
                    <Save className="h-3 w-3 mr-1" />
                    Save
                  </Button>
                )}
              </div>
              {!canPublish && entry.status === 'draft' && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">An editor will review and publish this entry.</p>
              )}
            </div>

            {workflow && (
              <WorkflowPanel workflow={workflow} url={route('admin.content-manager.collection.transition', [contentType.api_id, entry.id])} />
            )}
            {revisions && (
              <RevisionsPanel revisions={revisions} apiId={contentType.api_id} entryId={Number(entry.id)} canRestore={abilities?.update ?? false} />
            )}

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
                    disabled={!canPublish}
                  >
                    <SelectTrigger className="mt-1 h-7 text-xs border-slate-200 dark:border-slate-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700"></div>

                <div>
                  <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                    Published At
                  </Label>
                  <p className="text-[0.65rem] text-muted-foreground mt-0.5 mb-1.5 leading-snug">
                    Kept when the entry is unpublished and republished. Change it to back-date, or pick a future time to schedule.
                  </p>
                  <input
                    type="datetime-local"
                    className="mt-1 h-7 w-full rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    value={
                      formData.published_at
                        ? String(formData.published_at).slice(0, 16).replace(' ', 'T')
                        : ''
                    }
                    onChange={(e) => handleFieldChange('published_at', e.target.value || null)}
                    disabled={!canPublish}
                  />
                </div>

                {contentType.is_frontend_enabled && entry_supports_comments_override ? (
                  <>
                    <div className="h-px bg-slate-200 dark:bg-slate-700"></div>
                    <div>
                      <Label className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                        Chat / comments widget
                      </Label>
                      <p className="text-[0.65rem] text-muted-foreground mt-1 mb-2 leading-snug">
                        Collection default is{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-300">{collection_allow_comments ? 'shown' : 'hidden'}</span>.
                        Override for this page only.
                      </p>
                      <Select
                        value={(formData.comments_override as string) || 'inherit'}
                        onValueChange={(value) => handleFieldChange('comments_override', value)}
                      >
                        <SelectTrigger className="mt-1 h-7 text-xs border-slate-200 dark:border-slate-600">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="inherit">Use collection default</SelectItem>
                          <SelectItem value="show">Show widget</SelectItem>
                          <SelectItem value="hide">Hide widget</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : null}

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
                        Tabs follow <span className="font-medium text-foreground">Frontend active</span> languages. The primary tab is your{' '}
                        <span className="font-medium text-foreground">Frontend default</span> (see Language settings); that locale is stored on
                        the content row. Other frontend locales use translation overrides.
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
                <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">
                  <Image className="h-4 w-4 shrink-0 text-blue-500" aria-hidden />
                  <span>Featured Image</span>
                </h3>
              </div>
              <div className="p-3 sm:p-4">
                <FeaturedImage
                  value={(formData.featured_image ?? formData.featuredimage) as string | null}
                  onChange={handleFeaturedImageChange}
                  error={errors.featured_image || errors.featuredimage}
                  quietLibrarySelect
                />
              </div>
            </div>

            {/* Delete Action - Modern */}
            {canDelete && (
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
            )}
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
                ) : showTranslationTabs ? (
                  <Tabs defaultValue="primary" className="w-full">
                    <TabsList className="mb-4 flex h-auto flex-wrap items-center justify-start gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                      <TabsTrigger
                        value="primary"
                        className="rounded-md px-3 py-2 text-xs font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-slate-900"
                      >
                        <span className="inline-flex flex-wrap items-center gap-1">
                          {primaryTabLabel}
                          <span className="text-muted-foreground">({primaryLanguageMeta?.locale || defaultLanguageCode})</span>
                          <Badge
                            variant="secondary"
                            className="h-5 rounded-md border-amber-200/80 bg-amber-100 px-1.5 text-[10px] font-medium text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100"
                          >
                            Default
                          </Badge>
                        </span>
                      </TabsTrigger>
                      {secondaryLanguages.map((lang) => (
                        <TabsTrigger
                          key={lang.code}
                          value={lang.code}
                          className="rounded-md px-3 py-2 text-xs font-medium data-[state=active]:bg-white data-[state=active]:shadow-sm dark:data-[state=active]:bg-slate-900"
                        >
                          <span className="inline-flex flex-wrap items-center gap-1">
                            {lang.native_name || lang.name}
                            <span className="text-muted-foreground">({lang.locale || lang.code})</span>
                          </span>
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    <TabsContent value="primary" className="mt-0 space-y-4 focus-visible:outline-none">
                      <div
                        className="space-y-4"
                        dir={primaryLanguageMeta?.is_rtl ? 'rtl' : 'ltr'}
                      >
                        {renderFields()}
                      </div>
                    </TabsContent>
                    {secondaryLanguages.map((lang) => (
                      <TabsContent key={lang.code} value={lang.code} className="mt-0 focus-visible:outline-none">
                        {renderTranslationLocaleFields(lang)}
                      </TabsContent>
                    ))}
                  </Tabs>
                ) : (
                  <div className="space-y-4">
                    {contentType.is_translatable && secondaryLanguages.length === 0 && (
                      <Alert className="border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/30">
                        <AlertDescription className="text-xs text-amber-900 dark:text-amber-100/90">
                          Enable at least two languages as <span className="font-medium">Frontend active</span> in Language settings to unlock
                          tabs. Mark one as <span className="font-medium">Frontend default</span> for the primary editor tab.
                        </AlertDescription>
                      </Alert>
                    )}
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
                    {/* Editable URL preview — LTR regardless of page RTL */}
                    <div dir="ltr" className="mb-2 flex items-center gap-1 text-left">
                      <div className="min-w-0 flex-1 truncate text-xs font-medium text-blue-700">
                        {seoPreviewUrl}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0 text-blue-700 hover:text-blue-800"
                        title="Copy public URL"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(seoPreviewUrl);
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
            {canPublish && (
              <Button
                size="lg"
                onClick={() => handleSubmit('published')}
                disabled={isSubmitting}
                className="h-14 w-14 rounded-full shadow-lg bg-purple-600 hover:bg-purple-700"
              >
                <Eye className="h-6 w-6" />
              </Button>
            )}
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
            {canPublish ? (
              <>
                {entry.status === 'published' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSubmit('draft')}
                    disabled={isSubmitting}
                    className="flex-1 h-11 font-medium"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Draft
                  </Button>
                ) : (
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
                )}
                
                {entry.status === 'draft' ? (
                  <Button
                    size="sm"
                    onClick={() => handleSubmit('published')}
                    disabled={isSubmitting}
                    className="flex-1 h-11 font-medium"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Publish
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleSubmit('published')}
                    disabled={isSubmitting}
                    className="flex-1 h-11 font-medium"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Update
                  </Button>
                )}
              </>
            ) : (
              <Button
                size="sm"
                onClick={() => handleSubmit(entry.status as 'draft' | 'published')}
                disabled={isSubmitting}
                className="flex-1 h-11 font-medium"
              >
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            )}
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
