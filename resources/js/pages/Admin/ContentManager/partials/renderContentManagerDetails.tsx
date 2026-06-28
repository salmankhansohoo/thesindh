import React from 'react';
import { Trash2, FileText, Plus, Edit, GripVertical, Text, CheckSquare, FileText as FileTextIcon, Code, Hash, AtSign, Calendar, CalendarClock, Clock, Lock, Image, Images, List, Link as LinkIcon, Link2, DollarSign, Settings, Eye } from 'lucide-react';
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
import { DialogTitle } from '@/components/ui/dialog';
import { router } from '@inertiajs/react';
import TextField from './fields/textfield';
import BooleanField from './fields/boolean';
import NumberField from './fields/number';
import EmailField from './fields/email';
import DatepickerField from './fields/datepicker';
import PasswordField from './fields/password';
import MediaField from './fields/media';
import EnumerationField from './fields/enumeration';
import JSONField from './fields/json';
import RichTextareaBlocksField from './fields/richtextarea-blocks';
import RichTextareaMarkdownField from './fields/richtextarea-markdown';
import TabbedTable from '@/components/TabbedTable';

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
}

const defaultFieldTypes = [
  {
    type: 'text',
    label: 'Text',
    description: 'Small or long text like title or description',
    icon: <Text className="h-6 w-6" />,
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

const RenderContentManagerDetails: React.FC<Props> = ({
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
    default?: unknown;
    // Options differ by field type (enumeration values, relation target, media multiple, etc.)
    // Keep this permissive so the modal can evolve without TypeScript friction.
    options?: Record<string, unknown>;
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
  });
  const [editFormErrors, setEditFormErrors] = React.useState<Record<string, string>>({});
  const [editProcessing, setEditProcessing] = React.useState(false);
  const [showRenameDialog, setShowRenameDialog] = React.useState(false);
  const [pendingFieldForm, setPendingFieldForm] = React.useState<any | null>(null);
  const [formData, setFormData] = React.useState<Record<string, any>>({});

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
    });
  }, [ct]);

  React.useEffect(() => {
    if (fieldModalOpen) {
      if (editingFieldIndex !== null && fields[editingFieldIndex]) {
        // Editing existing field
        setFieldForm({ ...fields[editingFieldIndex] });
        setSelectedFieldType(null);
      } else if (selectedFieldType) {
        // Adding new field of selected type
        setFieldForm({
          name: '',
          api_id: '',
          type: selectedFieldType,
          is_required: false,
          is_unique: false,
          is_translatable: false,
          textVariant: 'short',
          options: selectedFieldType === 'media' ? { multiple: true } : {},
        });
      } else {
        setFieldForm(null);
      }
      setFormError(null);
    } else {
      setFieldForm(null);
      setFormError(null);
    }
    // eslint-disable-next-line
  }, [fieldModalOpen, editingFieldIndex]);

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
            }
          : f
      );
      setFields(updatedFields);
    } else {
      // Add new field
      setFields([
        ...fields,
        {
          name: fieldForm.api_id,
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
    setFields(reordered);
    if (onFieldsReorder) onFieldsReorder(reordered);
  };

  const handleDeleteField = (idx: number) => {
    setFields(fields.filter((_, i) => i !== idx));
  };

  const handleEditFormChange = (data: Partial<typeof editForm>) => {
    setEditForm(prev => ({ ...prev, ...data }));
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

  const handleFieldValueChange = (api_id: string, value: any) => {
    setFormData(prev => ({ ...prev, [api_id]: value }));
  };

  return (
    <div className="flex-1 min-h-0 h-full w-full bg-white dark:bg-neutral-900 border border-muted-foreground/10 relative overflow-y-auto">
      <div className="flex items-center justify-between px-8 pt-8 pb-4">
        <h2 className="text-xl font-bold">{ct.name}</h2>
      </div>
      {/* Render different layouts based on kind */}
      {ct.kind === 'single' ? (
        /* Single Type - Data Entry Form */
        <form className="p-8 pt-0 space-y-6" onSubmit={e => { e.preventDefault(); /* handle save here */ }}>
          {fields && fields.length > 0 ? (
            fields.map((field: any) => {
              switch (field.type) {
                case 'text':
                  return <TextField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'boolean':
                  return <BooleanField key={field.api_id} value={formData[field.api_id] || false} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'number':
                  return <NumberField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'email':
                  return <EmailField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'date':
                  return <DatepickerField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} showTimeSelect />;
                case 'password':
                  return <PasswordField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'media':
                  return <MediaField key={field.api_id} value={formData[field.api_id] || []} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} allowMultiple={field.options?.multiple !== false} />;
                case 'enumeration':
                  return <EnumerationField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} options={field.options?.values || []} multiple={field.options?.multiple} />;
                case 'json':
                  return <JSONField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'richtext_blocks':
                  return <RichTextareaBlocksField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                case 'richtext_markdown':
                  return <RichTextareaMarkdownField key={field.api_id} value={formData[field.api_id] || ''} onChange={v => handleFieldValueChange(field.api_id, v)} label={field.name} />;
                default:
                  return null;
              }
            })
          ) : (
            <div className="text-muted-foreground text-sm">No fields defined for this content type.</div>
          )}
          <div>
            <Button type="submit">Save</Button>
          </div>
        </form>
      ) : (
        /* Collection Type - TabbedTable for Data Entries */
        <div className="p-8 pt-0">
          <TabbedTable
            data={[]} // You'll need to pass actual data here
            columns={fields.map((field: any) => ({
              label: field.name,
              render: (row: any) => row[field.api_id] || '-',
              className: '',
            }))}
            tabs={[
              { key: 'all', name: 'All', count: 0 },
              { key: 'published', name: 'Published', count: 0 },
              { key: 'draft', name: 'Draft', count: 0 },
              { key: 'trash', name: 'Trash', count: 0 },
            ]}
            rowActions={(row: any) => [
              {
                label: 'Edit',
                icon: <Edit className="h-4 w-4" />,
                onClick: () => {/* handle edit */},
              },
              {
                label: 'View',
                icon: <Eye className="h-4 w-4" />,
                onClick: () => {/* handle view */},
              },
              {
                label: 'Delete',
                icon: <Trash2 className="h-4 w-4" />,
                onClick: () => {/* handle delete */},
                className: 'text-red-600',
              },
            ]}
            onTabChange={(tab: string) => {/* handle tab change */}}
            loading={false}
          />
        </div>
      )}
      {/* Field Edit/Add Modal (schema editing) remains unchanged */}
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
              <Button variant="ghost" size="icon" onClick={() => setSelectedFieldType(null)}>
                <span className="sr-only">Back</span>
                <svg width="20" height="20" fill="none" viewBox="0 0 20 20"><path d="M13 16l-5-5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </Button>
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
            <div className="py-4 w-full p-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Display Name</label>
                <Input
                  value={fieldForm.name}
                  onChange={e => handleFieldFormChange('name', e.target.value)}
                  placeholder="Enter field name"
                  autoFocus
                />
              </div>
              <div className="mb-4">
                <label className="block text-xs font-medium mb-1 text-muted-foreground">API ID</label>
                <Input
                  value={fieldForm.api_id}
                  onChange={e => handleFieldFormChange('api_id', slugify(e.target.value))}
                  placeholder="API ID"
                  className="font-mono text-xs"
                  disabled
                />
                <div className="text-xs text-muted-foreground mt-1">No spaces, lowercase, must start with a letter or underscore.</div>
              </div>
              {/* Render advanced field component based on type */}
              {(() => {
                switch (fieldForm.type) {
                  case 'text':
                    return <TextField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'boolean':
                    return <BooleanField value={typeof fieldForm.default === 'boolean' ? fieldForm.default : false} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'number':
                    return <NumberField value={typeof fieldForm.default === 'number' || typeof fieldForm.default === 'string' ? (fieldForm.default as any) : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'email':
                    return <EmailField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'date':
                    return <DatepickerField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" showTimeSelect={false} />;
                  case 'datetime':
                    return <DatepickerField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" showTimeSelect />;
                  case 'password':
                    return <PasswordField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'media':
                    return <MediaField value={Array.isArray(fieldForm.default) ? fieldForm.default : []} onChange={v => handleFieldFormChange('default', v)} label="Default Media" allowMultiple={(fieldForm.options as any)?.multiple !== false} />;
                  case 'enumeration':
                    return <EnumerationField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" options={(fieldForm.options as any)?.values || []} multiple={(fieldForm.options as any)?.multiple} />;
                  case 'json':
                    return <JSONField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'richtext_blocks':
                    return <RichTextareaBlocksField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  case 'richtext_markdown':
                    return <RichTextareaMarkdownField value={typeof fieldForm.default === 'string' ? fieldForm.default : ''} onChange={v => handleFieldFormChange('default', v)} label="Default Value" />;
                  default:
                    return null;
                }
              })()}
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
            <div>
              <div className="text-lg font-semibold mb-4 text-center">Select a field for your {isSingle ? 'single type' : 'CMS dynamic block'}</div>
              <FieldsList
                fields={defaultFieldTypes}
                onSelect={setSelectedFieldType}
                selectedType={selectedFieldType || undefined}
              />
            </div>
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
            {/* ContentTypeBasicForm removed. If you want to keep editing functionality, add fields here directly or remove this modal entirely. */}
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

export default RenderContentManagerDetails;
