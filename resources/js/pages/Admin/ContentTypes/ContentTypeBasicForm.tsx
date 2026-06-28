import React, { useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { SimpleSelect } from '@/components/ui/simple-select';
import InputError from '@/components/ui/InputError';
// import { IconPicker } from '@/components/ui/icon-picker';

interface FieldType {
  label: string;
  description: string;
  category: string;
  options: string[];
}

interface FormData {
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  description: string;
  is_translatable: boolean;
  is_published: boolean;
  supports_categories: boolean;
  supports_tags: boolean;
  icon: string;
}

interface Props {
  value: FormData;
  onChange: (data: Partial<FormData>) => void;
  errors?: Record<string, string>;
  fieldTypes?: Record<string, FieldType>;
  editing?: boolean;
  onSubmit?: () => void;
}

export default function ContentTypeBasicForm({ value, onChange, errors = {}, fieldTypes, editing, onSubmit }: Props) {
  // Track if user has manually changed the fields
  const prevNameRef = useRef(value.name);
  const userChanged = useRef({
    api_id: false,
    singular_name: false,
    plural_name: false,
  });

  function slugify(str: string) {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .replace(/_+/g, '_');
  }

  function handleNameChange(newName: string) {
    const prevName = prevNameRef.current;
    const updates: Partial<FormData> = { name: newName };
    // Only update if user hasn't changed them manually or they match the previous name
    if (!userChanged.current.api_id || value.api_id === slugify(prevName)) {
      updates.api_id = slugify(newName);
    }
    if (!userChanged.current.singular_name || value.singular_name === prevName) {
      updates.singular_name = newName;
    }
    if (!userChanged.current.plural_name || value.plural_name === prevName + 's') {
      updates.plural_name = newName + 's';
    }
    prevNameRef.current = newName;
    onChange(updates);
  }

  function handleFieldChange(field: keyof typeof userChanged.current, val: string) {
    userChanged.current[field] = true;
    onChange({ [field]: val });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Display Name *</Label>
          <Input
            id="name"
            value={value.name}
            onChange={e => handleNameChange(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && value.name.trim() && value.api_id.trim() && value.singular_name.trim() && value.plural_name.trim() && onSubmit) {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="e.g., Articles"
          />
          <InputError message={errors.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="api_id">API ID *</Label>
          <Input
            id="api_id"
            value={value.api_id}
            onChange={e => handleFieldChange('api_id', e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && value.name.trim() && value.api_id.trim() && value.singular_name.trim() && value.plural_name.trim() && onSubmit) {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="e.g., articles"
          />
          <InputError message={errors.api_id} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="singular_name">Singular Name *</Label>
          <Input
            id="singular_name"
            value={value.singular_name}
            onChange={e => handleFieldChange('singular_name', e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && value.name.trim() && value.api_id.trim() && value.singular_name.trim() && value.plural_name.trim() && onSubmit) {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="e.g., Article"
          />
          <InputError message={errors.singular_name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="plural_name">Plural Name *</Label>
          <Input
            id="plural_name"
            value={value.plural_name}
            onChange={e => handleFieldChange('plural_name', e.target.value)}
            placeholder="e.g., Articles"
          />
          <InputError message={errors.plural_name} />
        </div>
      </div>
      {editing && (
        <div className="mb-4">
          <label className="block text-xs font-medium mb-1 text-muted-foreground">Type</label>
          <div className="flex gap-4">
            <label className={
              `flex-1 flex flex-col items-center justify-center border rounded-lg p-4 cursor-pointer transition-all
              ${value.kind === 'collection' ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-muted-foreground/20 bg-white hover:bg-muted/10'}
              `
            }>
              <input
                type="radio"
                name="kind"
                value="collection"
                checked={value.kind === 'collection'}
                onChange={() => onChange({ kind: 'collection' })}
                className="sr-only"
              />
              <span className="text-lg font-semibold">Collection</span>
              <span className="text-xs text-muted-foreground mt-1">Multiple entries (e.g. Posts)</span>
            </label>
            <label className={
              `flex-1 flex flex-col items-center justify-center border rounded-lg p-4 cursor-pointer transition-all
              ${value.kind === 'single' ? 'border-primary bg-primary/10 ring-2 ring-primary' : 'border-muted-foreground/20 bg-white hover:bg-muted/10'}
              `
            }>
              <input
                type="radio"
                name="kind"
                value="single"
                checked={value.kind === 'single'}
                onChange={() => onChange({ kind: 'single' })}
                className="sr-only"
              />
              <span className="text-lg font-semibold">Single</span>
              <span className="text-xs text-muted-foreground mt-1">One entry only (e.g. About page)</span>
            </label>
          </div>
        </div>
      )}
      <div className="flex items-center space-x-2 mt-0 mb-4">
        <ModernToggle
          id="is_translatable"
          checked={value.is_translatable}
          onCheckedChange={checked => onChange({ is_translatable: checked })}
        />
        <Label htmlFor="is_translatable">Enable translations</Label>
      </div>
      <div className="flex items-center space-x-2 mt-0 mb-4">
        <ModernToggle
          id="is_published"
          checked={value.is_published}
          onCheckedChange={checked => onChange({ is_published: checked })}
        />
        <Label htmlFor="is_published">Publish immediately</Label>
      </div>

      {value.kind === 'collection' && (
        <>
          <div className="flex items-center space-x-2 mt-0 mb-4">
            <ModernToggle
              id="supports_categories"
              checked={value.supports_categories}
              onCheckedChange={checked => onChange({ supports_categories: checked })}
            />
            <Label htmlFor="supports_categories">Enable Categories</Label>
          </div>
          <div className="flex items-center space-x-2 mt-0 mb-4">
            <ModernToggle
              id="supports_tags"
              checked={value.supports_tags}
              onCheckedChange={checked => onChange({ supports_tags: checked })}
            />
            <Label htmlFor="supports_tags">Enable Tags</Label>
          </div>
        </>
      )}
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={value.description}
          onChange={e => onChange({ description: e.target.value })}
          placeholder="Describe what this content type is for..."
        />
      </div>
    </div>
  );
} 