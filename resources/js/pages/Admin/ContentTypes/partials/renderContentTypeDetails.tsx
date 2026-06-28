import React from 'react';
import { Trash2, FileText, Plus, Edit, GripVertical, Text, CheckSquare, FileText as FileTextIcon, Code, Hash, AtSign, Calendar, CalendarClock, Clock, Lock, Image, Images, List, Link as LinkIcon, Link2, DollarSign, Settings } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import Modal from '@/components/model';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import FieldsList from './fieldsList';
import { nanoid } from 'nanoid';
import { Input } from '@/components/ui/input';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import ContentTypeBasicForm from '../ContentTypeBasicForm';
import { DialogTitle } from '@/components/ui/dialog';
import { router } from '@inertiajs/react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface Props {
  ct: any;
  handleDelete: (ct: any) => void;
  setEditingFieldIndex: (idx: number | null) => void;
  setFieldModalOpen: (open: boolean) => void;
  deleteDialogOpen: boolean;
  setDeleteDialogOpen: (open: boolean) => void;
  deletingType: any;
  confirmDelete: () => void;
  processing: boolean;
  fieldModalOpen: boolean;
  editingFieldIndex: number | null;
  onFieldsReorder?: (fields: any[]) => void;
  onSave?: (fields: any[]) => void;
  onEditSave?: (form: any) => void;
  fields: any[];
  setFields: (fields: any[]) => void;
  originalFields: any[];
  requestOpenEdit?: boolean;
  onRequestOpenEditHandled?: () => void;
}

const defaultFieldTypes = [
  {
    type: 'text',
    label: 'Text',
    description: 'Small or long text like title or description',
    icon: <Text className="h-6 w-6" />,
  },
  {
    type: 'textarea',
    label: 'Textarea',
    description: 'Long text like excerpt or summary',
    icon: <FileText className="h-6 w-6" />,
  },
  {
    type: 'excerpt',
    label: 'Excerpt',
    description: 'A short summary used in lists and cards',
    icon: <FileText className="h-6 w-6" />,
  },
  {
    type: 'url',
    label: 'URL',
    description: 'A link (https://...)',
    icon: <Link2 className="h-6 w-6" />,
  },
  {
    type: 'boolean',
    label: 'Boolean',
    description: 'Yes or no, 1 or 0, true or false',
    icon: <CheckSquare className="h-6 w-6" />,
  },
  {
    type: 'richtext_blocks',
    label: 'Rich text (Blocks)',
    description: 'The new JSON-based rich text editor',
    icon: <FileTextIcon className="h-6 w-6" />,
  },
  {
    type: 'json',
    label: 'JSON',
    description: 'Data in JSON format',
    icon: <Code className="h-6 w-6" />,
  },
  {
    type: 'number',
    label: 'Number',
    description: 'Numbers (integer, float, decimal)',
    icon: <Hash className="h-6 w-6" />,
  },
  {
    type: 'decimal',
    label: 'Decimal',
    description: 'Numbers with decimals (price, rating, etc.)',
    icon: <DollarSign className="h-6 w-6" />,
  },
  {
    type: 'email',
    label: 'Email',
    description: 'Email field with validations format',
    icon: <AtSign className="h-6 w-6" />,
  },
  {
    type: 'date',
    label: 'Date',
    description: 'A calendar date picker',
    icon: <Calendar className="h-6 w-6" />,
  },
  {
    type: 'datetime',
    label: 'Date & time',
    description: 'A date-time picker (with time)',
    icon: <CalendarClock className="h-6 w-6" />,
  },
  {
    type: 'time',
    label: 'Time',
    description: 'A time picker (HH:mm)',
    icon: <Clock className="h-6 w-6" />,
  },
  {
    type: 'password',
    label: 'Password',
    description: 'Password field with encryption',
    icon: <Lock className="h-6 w-6" />,
  },
  {
    type: 'image',
    label: 'Image',
    description: 'Single image upload',
    icon: <Image className="h-6 w-6" />,
  },
  {
    type: 'gallery',
    label: 'Gallery',
    description: 'Multiple images/media',
    icon: <Images className="h-6 w-6" />,
  },
  {
    type: 'media',
    label: 'Media',
    description: 'Files like images, videos, etc',
    icon: <Image className="h-6 w-6" />,
  },
  {
    type: 'enumeration',
    label: 'Enumeration',
    description: 'List of values, then pick one',
    icon: <List className="h-6 w-6" />,
  },
  {
    type: 'relation',
    label: 'Relation',
    description: 'Refers to a Collection Type',
    icon: <LinkIcon className="h-6 w-6" />,
  },
  {
    type: 'uid',
    label: 'UID',
    description: 'Unique identifier',
    icon: <Hash className="h-6 w-6" />,
  },
  {
    type: 'richtext_markdown',
    label: 'Rich text (Markdown)',
    description: 'The classic rich text editor',
    icon: <FileTextIcon className="h-6 w-6" />,
  },
];

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const isFieldModified = (field: any, originalFields: any[]) => {
  const orig = originalFields.find((f: any) => f.api_id === field.api_id);
  if (!orig) return true; // New field
  // Compare all relevant properties
  return (
    field.name !== orig.name ||
    field.type !== orig.type ||
    field.is_required !== orig.is_required ||
    field.is_unique !== orig.is_unique ||
    field.is_translatable !== orig.is_translatable ||
    JSON.stringify(field.options) !== JSON.stringify(orig.options)
  );
};

const RenderContentTypeDetails: React.FC<Props> = ({
  ct,
  handleDelete,
  setEditingFieldIndex,
  setFieldModalOpen,
  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingType,
  confirmDelete,
  processing,
  fieldModalOpen,
  editingFieldIndex,
  onFieldsReorder,
  onSave,
  onEditSave,
  fields,
  setFields,
  originalFields,
  requestOpenEdit,
  onRequestOpenEditHandled,
}) => {
  const isSingle = ct.kind === 'single';
  const addFieldLabel = isSingle ? 'Add another field to this single type' : 'Add another field to this CMS dynamic block';

  const [selectedFieldType, setSelectedFieldType] = React.useState<string | null>(null);
  const [fieldForm, setFieldForm] = React.useState<null | {
    name: string;
    api_id: string;
    type: string;
    is_required: boolean;
    is_unique: boolean;
    is_translatable: boolean;
    textVariant?: 'short' | 'long';
    options?: { multiple?: boolean };
  }>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    name: ct.name,
    api_id: ct.api_id,
    singular_name: ct.singular_name,
    plural_name: ct.plural_name,
    kind: ct.kind,
    description: ct.description,
    is_translatable: ct.is_translatable,
    icon: ct.icon,
    is_published: ct.is_published,
    supports_categories: ct.supports_categories,
    supports_tags: ct.supports_tags,
    filter_settings: ct.filter_settings || { searchable_fields: ['title', 'excerpt', 'description'] },
  });
  const [editFormErrors, setEditFormErrors] = React.useState<Record<string, string>>({});
  const [editProcessing, setEditProcessing] = React.useState(false);
  const [showRenameDialog, setShowRenameDialog] = React.useState(false);
  const [pendingFieldForm, setPendingFieldForm] = React.useState<any | null>(null);

  React.useEffect(() => {
    if (!requestOpenEdit) return;

    const timer = window.setTimeout(() => {
      setEditModalOpen(true);
      onRequestOpenEditHandled?.();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [requestOpenEdit, onRequestOpenEditHandled]);

  React.useEffect(() => {
    setEditForm({
      name: ct.name,
      api_id: ct.api_id,
      singular_name: ct.singular_name,
      plural_name: ct.plural_name,
      kind: ct.kind,
      description: ct.description,
      is_translatable: ct.is_translatable,
      icon: ct.icon,
      is_published: ct.is_published,
      supports_categories: ct.supports_categories,
      supports_tags: ct.supports_tags,
      filter_settings: ct.filter_settings || { searchable_fields: ['title', 'excerpt', 'description'] },
    });
  }, [ct]);

  React.useEffect(() => {
    if (fieldModalOpen) {
      if (editingFieldIndex !== null && fields[editingFieldIndex]) {
        // Editing existing field: open field form directly
        setFieldForm({ ...fields[editingFieldIndex] });
        setSelectedFieldType(fields[editingFieldIndex].type); // Set type for edit
      } else if (selectedFieldType) {
        // Adding new field: type already selected, show form
        setFieldForm((prev) =>
          prev ?? {
            name: '',
            api_id: '',
            type: selectedFieldType,
            is_required: false,
            is_unique: false,
            is_translatable: false,
            textVariant: 'short',
            options: selectedFieldType === 'media' ? { multiple: true } : {},
          },
        );
      } else {
        // Adding new field: show type picker
        setFieldForm(null);
      }
      setFormError(null);
    } else {
      setFieldForm(null);
      setFormError(null);
      setSelectedFieldType(null); // Reset type on close
      setEditingFieldIndex(null); // Reset edit index on close
    }
    // eslint-disable-next-line
  }, [fieldModalOpen, editingFieldIndex, selectedFieldType]);

  React.useEffect(() => {
    if (fieldForm) {
      setFieldForm((prev) => prev ? { ...prev, api_id: slugify(prev.name) } : prev);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldForm?.name]);

  const handleFieldFormChange = (key: string, value: any) => {
    setFieldForm((prev) => {
      if (!prev) return prev;
      if (key === 'multiple') {
        return { ...prev, options: { ...prev.options, multiple: value } };
      }
      return { ...prev, [key]: value };
    });
    setFormError(null);
  };

  const isApiIdValid = (api_id: string) => {
    return /^[a-z_][a-z0-9_]*$/.test(api_id) && !/\s/.test(api_id);
  };

  const handleFieldFormSave = () => {
    if (!fieldForm) return;
    if (!fieldForm.name.trim()) {
      setFormError('Field name is required.');
      return;
    }
    if (!isApiIdValid(fieldForm.api_id)) {
      setFormError('API ID must be lowercase, no spaces, and start with a letter or underscore.');
      return;
    }
    let type = fieldForm.type;
    let validations: string[] = [];
    const options: any = fieldForm.options || {};
    if (type === 'text') {
      if (fieldForm.textVariant === 'long') {
        type = 'textarea';
        validations = [
          (fieldForm.is_required ? 'required' : 'nullable'),
          'string',
          'max:1000',
        ];
      } else {
        validations = [
          (fieldForm.is_required ? 'required' : 'nullable'),
          'string',
          'max:255',
        ];
      }
    } else if (type === 'number') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'integer',
        'min:0',
      ];
    } else if (type === 'decimal') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'numeric',
      ];
    } else if (type === 'boolean') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'boolean',
      ];
    } else if (type === 'date') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'date',
      ];
    } else if (type === 'datetime') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'date',
      ];
    } else if (type === 'time') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'date_format:H:i',
      ];
    } else if (type === 'image' || type === 'media') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'image',
        'mimes:jpeg,png,jpg,gif',
        'max:2048',
      ];
      type = 'image';
    } else if (type === 'gallery') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'array',
      ];
      options.multiple = true;
    } else if (type === 'richtext_blocks' || type === 'richtext' || type === 'richtext_markdown') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'string',
      ];
      type = 'richtext';
    } else if (type === 'textarea') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'string',
        'max:1000',
      ];
    } else if (type === 'email') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'string',
        'email',
        'max:255',
      ];
    } else if (type === 'url') {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'url',
        'max:2048',
      ];
    } else {
      validations = [
        (fieldForm.is_required ? 'required' : 'nullable'),
        'string',
      ];
    }
    if (type === 'media') {
      // Ensure options.multiple is set
      options.multiple = fieldForm.options?.multiple !== false;
    }
    // Only show confirmation if editing and api_id changed
    if (editingFieldIndex !== null && fields[editingFieldIndex]) {
      const orig = originalFields.find(f => f.id === fields[editingFieldIndex].id);
      if (orig && orig.api_id !== fieldForm.api_id) {
        setPendingFieldForm({ ...fieldForm, type, validations, options });
        setShowRenameDialog(true);
        return;
      }
    }
    if (editingFieldIndex !== null && fields[editingFieldIndex]) {
      // Update existing field
      const updatedFields = fields.map((f, i) =>
        i === editingFieldIndex
          ? {
              ...fieldForm,
              type,
              validations,
              options,
              order: f.order, // Preserve the existing order
            }
          : f
      );
      setFields(updatedFields);
    } else {
      // Add new field
      setFields([
        ...fields,
        {
          name: fieldForm.name,
          type,
          order: fields.length,
          api_id: fieldForm.api_id,
          options,
          is_unique: fieldForm.is_unique,
          is_required: fieldForm.is_required,
          validations,
          is_translatable: fieldForm.is_translatable,
        },
      ]);
    }
    setSelectedFieldType(null);
    setFieldForm(null);
    setFieldModalOpen(false);
    setEditingFieldIndex(null);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const reordered = Array.from(fields);
    const [removed] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, removed);
    
    // Update the order property for each field based on their new position
    const updatedFields = reordered.map((field, index) => ({
      ...field,
      order: index
    }));
    
    setFields(updatedFields);
    if (onFieldsReorder) onFieldsReorder(updatedFields);
  };

  const handleDeleteField = (idx: number) => {
    const updatedFields = fields.filter((_, i) => i !== idx);
    
    // Update the order property for remaining fields
    const reorderedFields = updatedFields.map((field, index) => ({
      ...field,
      order: index
    }));
    
    setFields(reorderedFields);
  };

  const handleEditFormChange = (data: Partial<typeof editForm>) => {
    setEditForm(prev => ({ ...prev, ...data, is_published: data.is_published !== undefined ? data.is_published : prev.is_published }));
  };

  const handleEditFormSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setEditProcessing(true);
    setEditFormErrors({});
    if (onEditSave) {
      onEditSave(editForm);
    }
    setEditProcessing(false);
    setEditModalOpen(false);
  };

  return (
    <div className="flex-1 min-h-0 h-full w-full bg-white dark:bg-neutral-900 relative overflow-y-auto">
      <div className="flex items-center justify-between px-0 pt-0 pb-4">
        <h2 className="text-xl font-bold">{ct.name}</h2>
        <div className="flex gap-2">
          <Button
            className="text-muted-foreground hover:text-blue-600 transition-colors cursor-pointer"
            variant="outline"
            size="sm"
            onClick={() => setEditModalOpen(true)}
          >
            <Edit className="h-4 w-4 mr-1" /> Edit
          </Button>
          <Button
            className="text-muted-foreground hover:text-purple-600 transition-colors cursor-pointer"
            variant="outline"
            size="sm"
            onClick={() => router.get(`/admin/content-types/api::${ct.api_id}/configurations/edit`)}
          >
            <Settings className="h-4 w-4 mr-1" /> Configure the view
          </Button>
          <Button
            className="text-muted-foreground hover:text-green-600 transition-colors cursor-pointer"
            variant="outline"
            size="sm"
            onClick={() => { setEditingFieldIndex(null); setFieldModalOpen(true); }}
          >
            <Plus className="h-4 w-4 mr-1" /> Add another field
          </Button>
        </div>
      </div>
      {/* Fields Section */}
      <div className="p-0 pt-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">Fields</h3>
        </div>
        {fields && fields.length > 0 ? (
          <div className="overflow-x-auto">
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="fields-droppable" direction="vertical">
                {(provided) => (
                  <table className="min-w-full border text-sm bg-white dark:bg-neutral-900 rounded-lg">
                    <tbody ref={provided.innerRef} {...provided.droppableProps}>
                      {fields.map((field: any, idx: number) => (
                        <Draggable key={field.api_id || idx} draggableId={String(field.api_id || idx)} index={idx}>
                          {(provided, snapshot) => (
                            <tr
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`border-b group hover:bg-muted/40 transition-colors ${snapshot.isDragging ? 'opacity-50' : ''}`}
                            >
                              <td className="px-3 py-2 w-10 text-center align-middle cursor-grab" {...provided.dragHandleProps}>
                                <GripVertical className="h-4 w-4 text-muted-foreground" />
                              </td>
                              <td className="px-3 py-2 font-semibold align-middle">
                                {field.name}
                                <span className="ml-2 text-xs font-normal text-muted-foreground">{field.type}</span>
                              </td>
                              <td className="px-3 py-2 align-middle">
                                <code className="bg-muted px-2 py-1 rounded text-xs">{field.api_id}</code>
                              </td>
                              <td className="px-3 py-2 align-middle">
                                {field.is_required ? <Badge variant="destructive">Required</Badge> : null}
                                {field.is_unique ? <Badge variant="secondary" className="ml-1">Unique</Badge> : null}
                                {field.is_translatable ? <Badge variant="outline" className="ml-1">Translatable</Badge> : null}
                              </td>
                              <td className="px-3 py-2 align-middle text-right">
                                {isFieldModified(field, originalFields) && (
                                  <Badge variant="outline" className="ml-1 text-xs text-orange-600 border-orange-400">Modified</Badge>
                                )}
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" onClick={() => { setEditingFieldIndex(idx); setFieldModalOpen(true); }}>
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Edit field</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                                
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button variant="ghost" size="icon" className="ml-1" onClick={() => handleDeleteField(idx)}>
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Delete field</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </td>
                            </tr>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {/* Add another field row at the end */}
                      <tr>
                        <td colSpan={5} className="bg-primary/5 text-primary text-center py-3 cursor-pointer rounded-b-lg hover:bg-primary/10 transition-colors" onClick={() => { setEditingFieldIndex(null); setFieldModalOpen(true); }}>
                          <Plus className="inline h-4 w-4 mr-1 align-middle" /> {addFieldLabel}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </Droppable>
            </DragDropContext>
          </div>
        ) : (
          <div className="text-muted-foreground text-sm">No fields defined for this content type.</div>
        )}
      </div>
      {/* Field Edit/Add Modal (logic only, UI to be implemented) */}
      <Modal
        open={fieldModalOpen}
        onOpenChange={(open) => {
          setFieldModalOpen(open);
          if (!open) {
            setSelectedFieldType(null);
            setFieldForm(null);
            setFormError(null);
          }
        }}
        header={
          fieldForm ? (
            <div className="flex items-center gap-2">
              {/* Only show back arrow if adding a new field (not editing) */}
              {editingFieldIndex === null && (
                <Button variant="ghost" size="icon" onClick={() => setSelectedFieldType(null)}>
                  <span className="sr-only">Back</span>
                  <svg width="20" height="20" fill="none" viewBox="0 0 20 20"><path d="M13 16l-5-5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </Button>
              )}
              {(() => {
                const fieldType = defaultFieldTypes.find(ft => ft.type === fieldForm.type);
                return fieldType ? (
                  <>
                    <span className="mr-1">{fieldType.icon}</span>
                    <span className="font-semibold text-base">{fieldType.label}</span>
                  </>
                ) : null;
              })()}
            </div>
          ) : (editingFieldIndex === null ? 'Add Field' : 'Edit Field')
        }
        content={
          fieldForm ? (
            <div className="py-4 w-full p-3 sm:p-4 max-h-[90vh] overflow-y-auto">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Display Name</label>
                <Input
                  value={fieldForm.name}
                  onChange={e => handleFieldFormChange('name', e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && fieldForm.name.trim() && isApiIdValid(fieldForm.api_id)) {
                      e.preventDefault();
                      handleFieldFormSave();
                    }
                  }}
                  placeholder="Enter field name"
                  autoFocus
                />
              </div>
              <div className="mb-4">
                <label className="block text-xs font-medium mb-1 text-muted-foreground">API ID</label>
                <Input
                  value={fieldForm.api_id}
                  onChange={e => handleFieldFormChange('api_id', slugify(e.target.value))}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && fieldForm.name.trim() && isApiIdValid(fieldForm.api_id)) {
                      e.preventDefault();
                      handleFieldFormSave();
                    }
                  }}
                  placeholder="API ID"
                  className="font-mono text-xs"
                  disabled
                />
                <div className="text-xs text-muted-foreground mt-1">No spaces, lowercase, must start with a letter or underscore.</div>
              </div>
              {fieldForm.type === 'text' && (
                <div className="mb-4">
                  <label className="block text-xs font-medium mb-1 text-muted-foreground">Text Type</label>
                  <div className="flex gap-4">
                    <label className={cn(
                      'flex-1 flex flex-col items-center justify-center border rounded-lg p-4 cursor-pointer transition-all',
                      (fieldForm.textVariant || 'short') === 'short' ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-muted-foreground/20 bg-white hover:bg-muted/10'
                    )}>
                      <input
                        type="radio"
                        name="textVariant"
                        value="short"
                        checked={(fieldForm.textVariant || 'short') === 'short'}
                        onChange={() => handleFieldFormChange('textVariant', 'short')}
                        className="sr-only"
                      />
                      <span className="text-base font-semibold">Short text</span>
                      <span className="text-xs text-muted-foreground mt-1">max 255</span>
                    </label>
                    <label className={cn(
                      'flex-1 flex flex-col items-center justify-center border rounded-lg p-4 cursor-pointer transition-all',
                      (fieldForm.textVariant || 'short') === 'long' ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-muted-foreground/20 bg-white hover:bg-muted/10'
                    )}>
                      <input
                        type="radio"
                        name="textVariant"
                        value="long"
                        checked={(fieldForm.textVariant || 'short') === 'long'}
                        onChange={() => handleFieldFormChange('textVariant', 'long')}
                        className="sr-only"
                      />
                      <span className="text-base font-semibold">Long text</span>
                      <span className="text-xs text-muted-foreground mt-1">max 1000</span>
                    </label>
                  </div>
                </div>
              )}
              {fieldForm.type === 'media' && (
                <div className="mb-4">
                  <label className="block text-xs font-medium mb-1 text-muted-foreground">Media Type</label>
                  <div className="flex gap-4">
                    <label className={cn(
                      'flex-1 flex flex-col items-center justify-center border rounded-lg p-4 cursor-pointer transition-all',
                      fieldForm.options?.multiple !== false ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-muted-foreground/20 bg-white hover:bg-muted/10'
                    )}>
                      <input
                        type="radio"
                        name="mediaMultiple"
                        value="multiple"
                        checked={fieldForm.options?.multiple !== false}
                        onChange={() => handleFieldFormChange('multiple', true)}
                        className="sr-only"
                      />
                      <span className="text-base font-semibold">Multiple media</span>
                      <span className="text-xs text-muted-foreground mt-1">Default</span>
                    </label>
                    <label className={cn(
                      'flex-1 flex flex-col items-center justify-center border rounded-lg p-4 cursor-pointer transition-all',
                      fieldForm.options?.multiple === false ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-muted-foreground/20 bg-white hover:bg-muted/10'
                    )}>
                      <input
                        type="radio"
                        name="mediaMultiple"
                        value="single"
                        checked={fieldForm.options?.multiple === false}
                        onChange={() => handleFieldFormChange('multiple', false)}
                        className="sr-only"
                      />
                      <span className="text-base font-semibold">Single media</span>
                    </label>
                  </div>
                </div>
              )}
              <div className="mb-4 flex gap-4">
                <label className="flex items-center gap-2 text-xs">
                  <ModernToggle checked={fieldForm.is_required} onCheckedChange={v => handleFieldFormChange('is_required', v)} />
                  Required
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <ModernToggle checked={fieldForm.is_unique} onCheckedChange={v => handleFieldFormChange('is_unique', v)} />
                  Unique
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <ModernToggle checked={fieldForm.is_translatable} onCheckedChange={v => handleFieldFormChange('is_translatable', v)} />
                  Translatable
                </label>
              </div>
              {formError && <div className="text-red-600 text-xs mb-2">{formError}</div>}
            </div>
          ) : (
            editingFieldIndex === null ? (
              <div className="max-h-[70vh] overflow-y-auto p-3 sm:p-4">
                <div className="text-lg font-semibold mb-4 text-center">Select a field for your {isSingle ? 'single type' : 'CMS dynamic block'}</div>
                <FieldsList
                  fields={defaultFieldTypes}
                  onSelect={(type) => {
                    if (type === 'excerpt') {
                      setSelectedFieldType('textarea');
                      setFieldForm({
                        name: 'Excerpt',
                        api_id: 'excerpt',
                        type: 'textarea',
                        is_required: false,
                        is_unique: false,
                        is_translatable: false,
                        textVariant: 'long',
                        options: {},
                      });
                      return;
                    }
                    setSelectedFieldType(type);
                  }}
                  selectedType={selectedFieldType || undefined}
                />
              </div>
            ) : null
          )
        }
        footer={
          fieldForm ? (
            <div className="flex items-center justify-between w-full gap-2">
              <Button type="button" variant="ghost" onClick={() => setFieldModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                className=""
                onClick={handleFieldFormSave}
                disabled={!fieldForm.name.trim() || !isApiIdValid(fieldForm.api_id)}
              >
                {editingFieldIndex === null ? 'Add Field' : 'Save'}
              </Button>
            </div>
          ) : (
            <Button type="button" variant="ghost" onClick={() => setFieldModalOpen(false)}>Cancel</Button>
          )
        }
      />
      {/* Edit Content Type Modal */}
      <Modal
        open={editModalOpen}
        size="lg"
        onOpenChange={setEditModalOpen}
        header={
          <>
            <DialogTitle>Edit Content Type</DialogTitle>
          </>
        }
        content={
          <form
            id="content-type-edit-form"
            onSubmit={e => {
              e.preventDefault();
              handleEditFormSubmit();
            }}
            className="space-y-4"
          >
            <ContentTypeBasicForm
              value={editForm}
              onChange={handleEditFormChange}
              errors={editFormErrors}
              editing={true}
            />

            <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Searchable fields</div>
                <div className="text-xs text-muted-foreground">Used by public search filters</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(fields || []).map((f: any) => {
                  const apiId = f.api_id;
                  const checked = (editForm as any).filter_settings?.searchable_fields?.includes(apiId);
                  return (
                    <div key={apiId} className="flex items-center gap-2">
                      <Checkbox
                        id={`searchable-${apiId}`}
                        checked={!!checked}
                        onCheckedChange={(v) => {
                          setEditForm((prev: any) => {
                            const current = prev.filter_settings?.searchable_fields || [];
                            const next = v
                              ? Array.from(new Set([...current, apiId]))
                              : current.filter((x: string) => x !== apiId);
                            return {
                              ...prev,
                              filter_settings: {
                                ...(prev.filter_settings || {}),
                                searchable_fields: next,
                              },
                            };
                          });
                        }}
                      />
                      <Label htmlFor={`searchable-${apiId}`} className="text-sm">
                        {f.name} <span className="text-xs text-muted-foreground">({apiId})</span>
                      </Label>
                    </div>
                  );
                })}
              </div>
            </div>
          </form>
        }
        footer={
          <div className="flex items-center justify-between w-full gap-2">
            <Button type="button" variant="ghost" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <div className="flex gap-2">
              <Button type="submit" form="content-type-edit-form" disabled={editProcessing}>
                {editProcessing ? 'Saving...' : 'Save'}
              </Button>
              <Button type="button" variant="destructive" onClick={() => { setEditModalOpen(false); handleDelete(ct); }}>
                Delete
              </Button>
            </div>
          </div>
        }
      />
      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Content Type</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <b>{deletingType?.name}</b>? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline">Cancel</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button type="button" variant="destructive" onClick={confirmDelete} disabled={processing}>
                {processing ? 'Deleting...' : 'Delete'}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Confirmation dialog for column rename in field edit */}
      <AlertDialog open={showRenameDialog} onOpenChange={setShowRenameDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Column Name Changed</AlertDialogTitle>
            <AlertDialogDescription>
              You have changed the column name (API ID) for this field.<br />
              <span className="text-red-600 font-semibold">Please make sure you may lose the data in this column which you have changed.</span><br />
              Do you want to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline" onClick={() => { setShowRenameDialog(false); setPendingFieldForm(null); }}>Cancel</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button type="button" variant="destructive" onClick={() => {
                if (pendingFieldForm && editingFieldIndex !== null && fields[editingFieldIndex]) {
                  const updatedFields = fields.map((f, i) =>
                    i === editingFieldIndex
                      ? pendingFieldForm
                      : f
                  );
                  setFields(updatedFields);
                }
                setShowRenameDialog(false);
                setPendingFieldForm(null);
                setSelectedFieldType(null);
                setFieldForm(null);
                setFieldModalOpen(false);
                setEditingFieldIndex(null);
              }}>Continue</Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default RenderContentTypeDetails;
