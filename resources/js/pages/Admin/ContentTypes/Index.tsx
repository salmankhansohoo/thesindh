import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { Head, router, Link, usePage } from '@inertiajs/react';
import ContentSidebarLayout from '@/layouts/content-sidebar-layout';
import TabbedTable from '@/components/TabbedTable.js';
import { Database, FileText, Edit, Eye, Trash2, Plus, Check, Minus, Ellipsis, ArrowUp, ArrowDown, RotateCcw, Copy, FileCheck, Table, Sidebar, Menu } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/lib/CountUp';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { motion, AnimatePresence } from 'framer-motion';
import ContentTypeSidebar from './partials/sidebar';
import ContentTypeBasicForm from './ContentTypeBasicForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import Modal from '@/components/model';
import RenderContentTypeDetails from './partials/renderContentTypeDetails';
import { safeRoute } from '@/lib/safe-route';
import { toast } from "sonner";

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  if (value == null) return fallback;
  return Boolean(value);
}

function readContentTypeToggles(source: Record<string, unknown>) {
  return {
    is_translatable: asBoolean(source.is_translatable),
    is_published: asBoolean(source.is_published),
    supports_categories: asBoolean(source.supports_categories),
    supports_tags: asBoolean(source.supports_tags),
  };
}

interface PaginatedContentTypes {
  data: any[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: any[];
}

interface Props {
  contentTypes: any[];
  filters: {
    search: string;
    tab: string;
    per_page: number;
  };
  tabCounts: {
    all: number;
    published: number;
    draft: number;
    trash: number;
    in_content_manager: number;
    outside_content_manager: number;
  };
  selectedApiId?: string;
  auth: any;
  flash?: {
    success?: string;
    error?: string;
  };
}

interface SidebarProps {
  contentTypes: any[];
  selectedType: any;
  onSelect: (ct: any) => void;
  onCreate: (kind: 'collection' | 'single') => void;
  onSave: () => void;
  unsaved: boolean;
  saving: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDiscard: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export default function ContentTypesIndex({
  contentTypes,
  // filters,
  // tabCounts,
  selectedApiId,
  auth,
  flash,
}: Props) {
  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
  ];

  // Split content types into collections and singles
  // const collectionTypes = useMemo(() =>
  //   contentTypes.filter((ct: any) => ct.kind === 'collection'),
  //   [contentTypes]
  // );
  // const singleTypes = useMemo(() =>
  //   contentTypes.filter((ct: any) => ct.kind === 'single'),
  //   [contentTypes]
  // );

  // State for selected content type
  const [selectedType, setSelectedType] = useState<any | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState<'collection' | 'single'>('collection');
  const [form, setForm] = useState({
    name: '',
    api_id: '',
    singular_name: '',
    plural_name: '',
    kind: 'collection',
    description: '',
    is_translatable: false,
    is_published: false,
    supports_categories: false,
    supports_tags: false,
    icon: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingType, setDeletingType] = useState<any | null>(null);
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateSource, setDuplicateSource] = useState<any | null>(null);
  const [duplicateForm, setDuplicateForm] = useState({
    name: '',
    api_id: '',
    singular_name: '',
    plural_name: '',
    kind: 'collection' as 'collection' | 'single',
    description: '',
    is_translatable: false,
    is_published: false,
    supports_categories: false,
    supports_tags: false,
    icon: '',
  });
  const [duplicateFormErrors, setDuplicateFormErrors] = useState<Record<string, string>>({});
  const [duplicateProcessing, setDuplicateProcessing] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importForm, setImportForm] = useState({
    name: '',
    api_id: '',
    singular_name: '',
    plural_name: '',
    kind: 'collection' as 'collection' | 'single',
    description: '',
    is_translatable: false,
    is_published: false,
    supports_categories: false,
    supports_tags: false,
    icon: '',
  });
  const [importFormErrors, setImportFormErrors] = useState<Record<string, string>>({});
  const [importFileError, setImportFileError] = useState<string | null>(null);
  const [importProcessing, setImportProcessing] = useState(false);
  const importFileRef = React.useRef<HTMLInputElement>(null);
  const [requestOpenEdit, setRequestOpenEdit] = useState(false);
  const handleRequestOpenEditHandled = useCallback(() => {
    setRequestOpenEdit(false);
  }, []);

  // State for field editing modal
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [editingFieldIndex, setEditingFieldIndex] = useState<number | null>(null);

  const { url, props } = usePage();

  // 1. Add state in Index.tsx:
  const [fields, setFields] = useState<any[]>(selectedType?.fields ? [...selectedType.fields] : []);
  const [history, setHistory] = useState<any[][]>([]);
  const [future, setFuture] = useState<any[][]>([]);
  const [unsaved, setUnsaved] = useState(false);

  const storageKey = selectedType ? `contentTypeFieldsHistory:${selectedType.api_id}` : null;

  // Utility to deep clone fields
  const deepCloneFields = (f: any[]) => JSON.parse(JSON.stringify(f));

  // Save to localStorage
  const saveToLocal = (fields: any[], history: any[][], future: any[][]) => {
    if (!storageKey) return;
    localStorage.setItem(storageKey, JSON.stringify({ fields, history, future }));
  };
  // Load from localStorage
  const loadFromLocal = () => {
    if (!storageKey) return null;
    const data = localStorage.getItem(storageKey);
    if (data) return JSON.parse(data);
    return null;
  };
  // Remove from localStorage
  const removeFromLocal = () => {
    if (!storageKey) return;
    localStorage.removeItem(storageKey);
  };

  // On content type change, load from localStorage or use server fields
  useEffect(() => {
    if (!selectedType) return;
    const local = loadFromLocal();
    if (local && Array.isArray(local.fields)) {
      setFields(local.fields);
      setHistory(local.history || []);
      setFuture(local.future || []);
      setUnsaved(true);
    } else {
      setFields(selectedType.fields ? [...selectedType.fields] : []);
      setHistory([]);
      setFuture([]);
      setUnsaved(false);
    }
    // eslint-disable-next-line
  }, [selectedType?.id]);

  // Track changes to fields for undo/redo
  const handleFieldsChange = useCallback((newFields: any[]) => {
    setHistory((prev) => [...prev, deepCloneFields(fields)]);
    setFields(newFields);
    setFuture([]);
    setUnsaved(true);
    saveToLocal(newFields, [...history, deepCloneFields(fields)], []);
    // eslint-disable-next-line
  }, [fields, history, storageKey]);

  // Undo
  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const prevFields = history[history.length - 1];
    setFuture((f) => [deepCloneFields(fields), ...f]);
    setFields(prevFields);
    setHistory((h) => h.slice(0, -1));
    setUnsaved(true);
    saveToLocal(prevFields, history.slice(0, -1), [deepCloneFields(fields), ...future]);
    // eslint-disable-next-line
  }, [fields, history, future, storageKey]);

  // Redo
  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const nextFields = future[0];
    setHistory((h) => [...h, deepCloneFields(fields)]);
    setFields(nextFields);
    setFuture((f) => f.slice(1));
    setUnsaved(true);
    saveToLocal(nextFields, [...history, deepCloneFields(fields)], future.slice(1));
    // eslint-disable-next-line
  }, [fields, history, future, storageKey]);

  // Discard all
  const handleDiscard = useCallback(() => {
    setFields(selectedType?.fields ? [...selectedType.fields] : []);
    setHistory([]);
    setFuture([]);
    setUnsaved(false);
    removeFromLocal();
    toast.success('All changes discarded.');
    // eslint-disable-next-line
  }, [selectedType, storageKey]);

  const canUndo = history.length > 0;
  const canRedo = future.length > 0;

  // Handle flash messages
  useEffect(() => {
    if (flash?.success) {
      toast.success(flash.success);
    }
    if (flash?.error) {
      toast.error(flash.error);
    }
  }, [flash]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle shortcuts when not in input fields, textareas, or contenteditable elements
      const target = e.target as HTMLElement;
      const isInputField = target.tagName === 'INPUT' || 
                          target.tagName === 'TEXTAREA' || 
                          target.tagName === 'SELECT' ||
                          target.contentEditable === 'true';
      
      if (isInputField) return;

      // Debug: Log all key events to see what's happening
      console.log('Key event:', {
        key: e.key,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        target: target.tagName
      });

      // Undo: Ctrl+Z
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        console.log('Undo triggered');
        if (canUndo) {
          handleUndo();
          toast.success('Undone');
        }
      }
      
      // Redo: Ctrl+Y
      if (e.ctrlKey && e.key === 'y' && !e.shiftKey) {
        e.preventDefault();
        console.log('Redo triggered');
        if (canRedo) {
          handleRedo();
          toast.success('Redone');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, canUndo, canRedo]);

  // Add state for saving, error, and success
  const [saving, setSaving] = React.useState(false);

  // Handler for plus button
  const handleCreate = (kind: 'collection' | 'single') => {
    setModalKind(kind);
    setForm({
      name: '',
      api_id: '',
      singular_name: '',
      plural_name: '',
      kind,
      description: '',
      is_translatable: false,
      is_published: false,
      supports_categories: false,
      supports_tags: false,
      icon: '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  // Handle form field changes
  const handleFormChange = (data: Partial<typeof form>) => {
    setForm(prev => ({ ...prev, ...data }));
  };

  // Handle form submit
  const handleFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setProcessing(true);
    setFormErrors({});
    router.post(route('admin.content-types.store'), form, {
      onSuccess: () => {
        setProcessing(false);
        setModalOpen(false);
        setForm({
          name: '',
          api_id: '',
          singular_name: '',
          plural_name: '',
          kind: modalKind,
          description: '',
          is_translatable: false,
          is_published: false,
          icon: '',
        });
      },
      onError: (errors) => {
        setProcessing(false);
        setFormErrors(errors);
        if (typeof errors === 'object' && errors !== null) {
          const errorMessages = Object.values(errors).flat();
          if (errorMessages.length > 0) {
            toast.error(errorMessages[0]);
          } else {
            toast.error('Failed to create content type. Please check the form for errors.');
          }
        } else {
          toast.error('Failed to create content type. Please check the form for errors.');
        }
      },
    });
  };

  // Delete handler
  const handleDelete = (ct: any) => {
    setDeletingType(ct);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!deletingType) return;
    setProcessing(true);
    router.delete(route('admin.content-types.destroy', deletingType.id), {
      onSuccess: () => {
        setProcessing(false);
        setDeleteDialogOpen(false);
        setSelectedType(null);
        setDeletingType(null);
      },
      onError: (errors) => {
        setProcessing(false);
        setDeleteDialogOpen(false);
        setDeletingType(null);
        if (typeof errors === 'object' && errors !== null) {
          const errorMessages = Object.values(errors).flat();
          if (errorMessages.length > 0) {
            toast.error(errorMessages[0]);
          } else {
            toast.error('Failed to delete content type.');
          }
        } else {
          toast.error('Failed to delete content type.');
        }
      },
    });
  };

  // Enhanced onSelect handler
  const handleSidebarSelect = (ct: any) => {
    setSelectedType(ct);
    router.get(`/admin/content-types/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
  };

  const handleSidebarEdit = (ct: any) => {
    const openEditModal = () => {
      window.requestAnimationFrame(() => setRequestOpenEdit(true));
    };

    if (selectedType?.id === ct.id) {
      openEditModal();
      return;
    }

    setSelectedType(ct);
    router.get(`/admin/content-types/api::${ct.api_id}`, {}, {
      replace: true,
      preserveScroll: true,
      onFinish: openEditModal,
    });
  };

  const handleSidebarConfigure = (ct: any) => {
    router.get(route('admin.content-types.configurations.edit', { api_id: ct.api_id }));
  };

  const handleDuplicateOpen = (ct: any) => {
    const source = contentTypes.find((item: any) => item.id === ct.id)
      ?? (selectedType?.id === ct.id ? selectedType : ct);

    setDuplicateSource(source);
    setDuplicateForm({
      name: '',
      api_id: '',
      singular_name: '',
      plural_name: '',
      kind: source.kind ?? 'collection',
      description: source.description ?? '',
      icon: source.icon ?? '',
      ...readContentTypeToggles(source),
    });
    setDuplicateFormErrors({});
    setDuplicateModalOpen(true);
  };

  const handleDuplicateFormChange = (data: Partial<typeof duplicateForm>) => {
    setDuplicateForm(prev => ({ ...prev, ...data }));
  };

  const handleDuplicateSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!duplicateSource) return;
    setDuplicateProcessing(true);
    setDuplicateFormErrors({});
    router.post(safeRoute('admin.content-types.duplicate', duplicateSource.id), duplicateForm, {
      onSuccess: () => {
        setDuplicateProcessing(false);
        setDuplicateModalOpen(false);
        setDuplicateSource(null);
      },
      onError: (errors) => {
        setDuplicateProcessing(false);
        setDuplicateFormErrors(errors as Record<string, string>);
        const errorMessages = Object.values(errors).flat();
        toast.error((errorMessages[0] as string) || 'Failed to duplicate content type.');
      },
    });
  };

  const handleImportOpen = () => {
    setImportFile(null);
    setImportForm({
      name: '',
      api_id: '',
      singular_name: '',
      plural_name: '',
      kind: 'collection',
      description: '',
      is_translatable: false,
      is_published: false,
      supports_categories: false,
      supports_tags: false,
      icon: '',
    });
    setImportFormErrors({});
    setImportFileError(null);
    if (importFileRef.current) {
      importFileRef.current.value = '';
    }
    setImportModalOpen(true);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    setImportFileError(null);

    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const ct = payload?.content_type;

      if (!ct || !Array.isArray(ct.fields)) {
        setImportFileError('Invalid export file: missing content_type or fields.');
        return;
      }

      setImportForm({
        name: ct.name ?? '',
        api_id: ct.api_id ?? '',
        singular_name: ct.singular_name ?? ct.name ?? '',
        plural_name: ct.plural_name ?? `${ct.name ?? ''}s`,
        kind: ct.kind === 'single' ? 'single' : 'collection',
        description: ct.description ?? '',
        icon: ct.icon ?? '',
        ...readContentTypeToggles(ct),
      });
    } catch {
      setImportFileError('The uploaded file is not valid JSON.');
    }
  };

  const handleImportFormChange = (data: Partial<typeof importForm>) => {
    setImportForm(prev => ({ ...prev, ...data }));
  };

  const handleImportSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!importFile) {
      setImportFileError('Please choose a JSON export file.');
      return;
    }

    setImportProcessing(true);
    setImportFormErrors({});
    setImportFileError(null);

    const formData = new FormData();
    formData.append('file', importFile);
    formData.append('name', importForm.name);
    formData.append('api_id', importForm.api_id);
    formData.append('singular_name', importForm.singular_name);
    formData.append('plural_name', importForm.plural_name);
    formData.append('is_translatable', importForm.is_translatable ? '1' : '0');
    formData.append('is_published', importForm.is_published ? '1' : '0');
    formData.append('supports_categories', importForm.supports_categories ? '1' : '0');
    formData.append('supports_tags', importForm.supports_tags ? '1' : '0');

    router.post(safeRoute('admin.content-types.import'), formData, {
      forceFormData: true,
      onSuccess: () => {
        setImportProcessing(false);
        setImportModalOpen(false);
        setImportFile(null);
      },
      onError: (errors) => {
        setImportProcessing(false);
        setImportFormErrors(errors as Record<string, string>);
        const errorMessages = Object.values(errors).flat();
        toast.error((errorMessages[0] as string) || 'Failed to import content type.');
      },
    });
  };

  const handleExport = async (ct: any) => {
    try {
      const response = await fetch(safeRoute('admin.content-types.export', ct.id), {
        credentials: 'same-origin',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      const blob = await response.blob();
      const disposition = response.headers.get('Content-Disposition');
      const filenameMatch = disposition?.match(/filename="(.+)"/);
      const filename = filenameMatch?.[1] ?? `content-type-${ct.api_id}.json`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('Content type exported.');
    } catch {
      toast.error('Failed to export content type.');
    }
  };

  // On mount, select type from URL path if present, otherwise select first CMS Dynamic Block (collection) and update URL
  useEffect(() => {
    // Match /admin/content-types/api::{api_id}
    const match = window.location.pathname.match(/\/admin\/content-types\/api::(.+)$/);
    let found = null;
    if (match && match[1]) {
      const apiId = match[1];
      found = contentTypes.find((ct: any) => ct.api_id === apiId);
    } else if (selectedApiId) {
      // Auto-select content type from backend parameter
      found = contentTypes.find((ct: any) => ct.api_id === selectedApiId);
      if (found) {
        // Update the URL to match the selected type
        router.get(`/admin/content-types/api::${found.api_id}`, {}, { replace: true, preserveScroll: true });
      }
    } else if (contentTypes.length > 0) {
      // Prefer first collection (CMS Dynamic Block)
      const firstCollection = contentTypes.find((ct: any) => ct.kind === 'collection');
      found = firstCollection || contentTypes[0];
      if (found) {
        // Update the URL to match the selected type
        router.get(`/admin/content-types/api::${found.api_id}`, {}, { replace: true, preserveScroll: true });
      }
    }
    if (found) setSelectedType(found);
  }, [contentTypes, selectedApiId]);

  // On save, clear localStorage and reset history/future
  const handleSaveFields = async (fieldsToSave: any[]) => {
    setSaving(true);
    try {
      await router.patch(
        route('admin.content-types.update', selectedType.id),
        { 
          ...selectedType,
          fields: fieldsToSave 
        },
        {
          onSuccess: () => {
            toast.success('All changes saved successfully!');
            setSelectedType((prev: any) => prev ? { ...prev, fields: fieldsToSave } : prev);
            setUnsaved(false);
            setHistory([]);
            setFuture([]);
            removeFromLocal();
          },
          onError: (errors) => {
            toast.error(Object.values(errors)[0] as string || 'Failed to save changes.');
          },
          onFinish: () => setSaving(false),
        }
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save changes.');
      setSaving(false);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      api_id: '',
      singular_name: '',
      plural_name: '',
      kind: 'collection',
      description: '',
      is_translatable: false,
      is_published: false,
      supports_categories: false,
      supports_tags: false,
      icon: '',
    });
  };

  return (
    <ContentSidebarLayout
      sidebar={
        <ContentTypeSidebar
          contentTypes={contentTypes || []}
          selectedType={selectedType}
          onSelect={handleSidebarSelect}
          onCreate={handleCreate}
          onSave={() => handleSaveFields(fields)}
          unsaved={unsaved}
          saving={saving}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onDiscard={handleDiscard}
          canUndo={canUndo}
          canRedo={canRedo}
          onEdit={handleSidebarEdit}
          onDuplicate={handleDuplicateOpen}
          onConfigure={handleSidebarConfigure}
          onExport={handleExport}
          onImport={handleImportOpen}
          onDelete={handleDelete}
        />
      }
      breadcrumbs={breadcrumbs}
      auth={auth}
      noPadding
    >
      <Head title="Content Types" />
      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col items-center justify-center">
        {!selectedType ? (
          <div className="flex flex-col items-center justify-center h-full mt-32">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2 text-muted-foreground">Select a content type to view details</h3>
            <p className="text-sm text-muted-foreground text-center px-4">Choose a CMS Dynamic Block or Single Page from the sidebar to see its details here.</p>
          </div>
        ) : (
          <RenderContentTypeDetails
            ct={selectedType}
            handleDelete={handleDelete}
            setEditingFieldIndex={setEditingFieldIndex}
            setFieldModalOpen={setFieldModalOpen}
            deleteDialogOpen={deleteDialogOpen}
            setDeleteDialogOpen={setDeleteDialogOpen}
            deletingType={deletingType}
            confirmDelete={confirmDelete}
            processing={processing}
            fieldModalOpen={fieldModalOpen}
            editingFieldIndex={editingFieldIndex}
            onFieldsReorder={(fields: any[]) => handleFieldsChange(fields)}
            onSave={handleSaveFields}
            onEditSave={(updatedCt) => {
              setSelectedType((prev: any) => ({ ...prev, ...updatedCt }));
              setUnsaved(true);
              toast.info('Changes pending. Click Save button to apply.');
            }}
            fields={fields}
            setFields={handleFieldsChange}
            originalFields={selectedType?.fields || []}
            requestOpenEdit={requestOpenEdit}
            onRequestOpenEditHandled={handleRequestOpenEditHandled}
          />
        )}
      </div>
      {/* Modal for Create Content Type */}
      <Modal
        open={modalOpen}
        size="lg"
        onOpenChange={setModalOpen}
        header={
          <span>
            Create New Content Type
            <span className="ml-2 align-middle">
              <Badge variant={modalKind === 'collection' ? 'default' : 'secondary'}>
                {modalKind === 'collection' ? 'Collection Type' : 'Single Type'}
              </Badge>
            </span>
          </span>
        }
        content={
          <form
            onSubmit={e => {
              e.preventDefault();
              handleFormSubmit();
            }}
            className="space-y-4"
          >
            <ContentTypeBasicForm
              value={{ ...form, kind: modalKind }}
              onChange={handleFormChange}
              errors={formErrors}
              onSubmit={handleFormSubmit}
            />
          </form>
        }
        footer={
          <>
            <Button onClick={handleFormSubmit} disabled={processing}>
              {processing ? 'Creating...' : 'Create'}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="ghost">Cancel</Button>
            </DialogClose>
          </>
        }
      />
      {/* Modal for Duplicate Content Type */}
      <Modal
        open={duplicateModalOpen}
        size="lg"
        onOpenChange={setDuplicateModalOpen}
        header={
          <span>
            Duplicate Content Type
            {duplicateSource && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                from {duplicateSource.name}
              </span>
            )}
          </span>
        }
        content={
          <form
            onSubmit={e => {
              e.preventDefault();
              handleDuplicateSubmit();
            }}
            className="space-y-4"
          >
            <p className="text-sm text-muted-foreground">
              All fields, settings, and layout configuration will be copied. Enter a name for the new content type.
            </p>
            <ContentTypeBasicForm
              value={duplicateForm}
              onChange={handleDuplicateFormChange}
              errors={duplicateFormErrors}
              onSubmit={handleDuplicateSubmit}
            />
          </form>
        }
        footer={
          <>
            <Button onClick={handleDuplicateSubmit} disabled={duplicateProcessing || !duplicateForm.name.trim()}>
              {duplicateProcessing ? 'Duplicating...' : 'Duplicate'}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="ghost">Cancel</Button>
            </DialogClose>
          </>
        }
      />
      {/* Modal for Import Content Type */}
      <Modal
        open={importModalOpen}
        size="lg"
        onOpenChange={setImportModalOpen}
        header="Import Content Type"
        content={
          <form
            onSubmit={e => {
              e.preventDefault();
              handleImportSubmit();
            }}
            className="space-y-4"
          >
            <p className="text-sm text-muted-foreground">
              Upload a JSON export file. You can adjust the name and API ID before importing.
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="content-type-import-file">
                JSON file
              </label>
              <input
                ref={importFileRef}
                id="content-type-import-file"
                type="file"
                accept=".json,application/json"
                onChange={handleImportFileChange}
                className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary-foreground hover:file:bg-primary/90"
              />
              {importFile && (
                <p className="text-xs text-muted-foreground">Selected: {importFile.name}</p>
              )}
              {importFileError && (
                <p className="text-sm text-destructive">{importFileError}</p>
              )}
            </div>
            <ContentTypeBasicForm
              value={importForm}
              onChange={handleImportFormChange}
              errors={importFormErrors}
              onSubmit={handleImportSubmit}
            />
          </form>
        }
        footer={
          <>
            <Button
              onClick={handleImportSubmit}
              disabled={importProcessing || !importFile || !importForm.name.trim() || !importForm.api_id.trim()}
            >
              {importProcessing ? 'Importing...' : 'Import'}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="ghost">Cancel</Button>
            </DialogClose>
          </>
        }
      />
    </ContentSidebarLayout>
  );
}
