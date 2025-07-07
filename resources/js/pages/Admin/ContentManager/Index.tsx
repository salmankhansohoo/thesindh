import React, { useCallback, useState, useEffect, useMemo } from 'react';
import { Head, router, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import TabbedTable from '@/components/TabbedTable.js';
import { Database, FileText, Edit, Eye, Trash2, Plus, Check, Minus, Ellipsis, ArrowUp, ArrowDown, RotateCcw, Copy, FileCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/lib/CountUp';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { motion, AnimatePresence } from 'framer-motion';
import { allLucideIconMap } from '@/lib/allLucideIcons';
import ContentTypeSidebar from './partials/sidebar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '@/components/ui/dialog';
import Modal from '@/components/model';
import RenderContentManagerDetails from './partials/renderContentManagerDetails';
import { toast } from "sonner";

interface PaginatedContentTypes {
  data: any[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: any[];
}

interface Props {
  contentTypes: PaginatedContentTypes;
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
  auth: any;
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
  auth,
}: Props) {
  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Manager', href: route('admin.content-manager.index') },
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
    icon: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingType, setDeletingType] = useState<any | null>(null);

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
  }, [selectedType]);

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

  // When fields change (from details panel, drag, add, delete, etc.), use handleFieldsChange
  // Pass setFields={(f) => handleFieldsChange(f)} to children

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
    router.post(route('admin.content-manager.store'), form, {
          preserveScroll: true,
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
          icon: '',
        });
      },
      onError: (errors) => {
        setProcessing(false);
        setFormErrors(errors);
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
    router.delete(route('admin.content-manager.destroy', deletingType.id), {
      preserveScroll: true,
      onSuccess: () => {
        setProcessing(false);
        setDeleteDialogOpen(false);
        setSelectedType(null);
        setDeletingType(null);
      },
      onError: () => {
        setProcessing(false);
        setDeleteDialogOpen(false);
        setDeletingType(null);
      },
    });
  };

  // Enhanced onSelect handler
  const handleSidebarSelect = (ct: any) => {
    setSelectedType(ct);
    // Route to different URLs based on content type kind
    if (ct.kind === 'collection') {
      router.get(`/admin/content-manager/collection/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
    } else {
      router.get(`/admin/content-manager/single/api::${ct.api_id}`, {}, { replace: true, preserveScroll: true });
    }
  };

  // On mount, select type from URL path if present
  useEffect(() => {
    // Match both collection and single routes
    const collectionMatch = window.location.pathname.match(/\/admin\/content-manager\/collection\/api::(.+)$/);
    const singleMatch = window.location.pathname.match(/\/admin\/content-manager\/single\/api::(.+)$/);
    const legacyMatch = window.location.pathname.match(/\/admin\/content-manager\/api::(.+)$/);
    
    // If we have a match, we'll let the sidebar handle the selection
    // The sidebar will load its own data and set the selected type
    if (collectionMatch || singleMatch || legacyMatch) {
      // The sidebar will handle this automatically
      return;
    }
    
    // If no specific route and we have content types, redirect to the first one
    if (contentTypes && contentTypes.length > 0) {
      const firstContentType = contentTypes[0];
      if (firstContentType.kind === 'collection') {
        router.get(`/admin/content-manager/collection/api::${firstContentType.api_id}`, {}, { replace: true, preserveScroll: true });
      } else {
        router.get(`/admin/content-manager/single/api::${firstContentType.api_id}`, {}, { replace: true, preserveScroll: true });
      }
    }
  }, [contentTypes?.data]);

  // On save, clear localStorage and reset history/future
  const handleSaveFields = async (fieldsToSave: any[]) => {
    setSaving(true);
    try {
      await router.patch(
        route('admin.content-manager.update-fields', selectedType.id),
        { fields: fieldsToSave },
        {
          preserveScroll: true,
          onSuccess: () => {
            toast.success('Fields saved successfully!');
            setSelectedType((prev: any) => prev ? { ...prev, fields: fieldsToSave } : prev);
            setUnsaved(false);
            setHistory([]);
            setFuture([]);
            removeFromLocal();
          },
          onError: (errors) => {
            toast.error(errors?.fields || 'Failed to save fields.');
          },
          onFinish: () => setSaving(false),
        }
      );
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save fields.');
      setSaving(false);
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth} noPadding>
      <Head title="Content Types" />
      <div className="flex">
        <ContentTypeSidebar
          contentTypes={contentTypes?.data || []}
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
        />
        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col items-center justify-center p-2">
          {!selectedType ? (
            <div className="flex flex-col items-center justify-center h-full mt-32">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2 text-muted-foreground">Select a content type to view details</h3>
              <p className="text-sm text-muted-foreground">Choose a CMS Dynamic Block or Single Page from the sidebar to see its details here.</p>
            </div>
          ) : (
            <RenderContentManagerDetails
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
              fields={fields}
              setFields={handleFieldsChange}
              originalFields={selectedType?.fields || []}
            />
          )}
        </div>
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
            {/* ContentTypeBasicForm removed. Add form fields here directly if needed. */}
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
    </AppLayout>
  );
}
