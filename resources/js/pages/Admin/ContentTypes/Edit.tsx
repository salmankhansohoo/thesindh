import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2 } from 'lucide-react';
import { refreshContentTypeNavigation } from '@/services/contentTypeService';
import { IconPicker } from '@/components/ui/icon-picker';
import { SimpleSelect } from '@/components/ui/simple-select';

interface FieldType {
  label: string;
  description: string;
  category: string;
  options: string[];
}

interface FieldData {
  id?: number;
  name: string;
  api_id: string;
  type: string;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  options: Record<string, unknown>;
  validations: string[];
  order: number;
}

interface CategorySettings {
  allow_multiple: boolean;
  required: boolean;
  hierarchical: boolean;
  shared_categories: boolean;
}

interface TagSettings {
  allow_multiple: boolean;
  required: boolean;
  auto_create: boolean;
  shared_tags: boolean;
}

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  description: string;
  is_translatable: boolean;
  fields: FieldData[];
  icon?: string;
  order: number;
  show_in_content_manager: boolean;
  supports_categories?: boolean;
  supports_tags?: boolean;
  category_settings?: CategorySettings;
  tag_settings?: TagSettings;
}

interface Props {
  contentType: ContentTypeData;
  fieldTypes: Record<string, FieldType>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

export default function ContentTypesEdit({ contentType, fieldTypes, auth, defaultCategorySettings = {
  allow_multiple: true,
  required: false,
  hierarchical: true,
  shared_categories: true,
}, defaultTagSettings = {
  allow_multiple: true,
  required: false,
  auto_create: true,
  shared_tags: true,
} }: Props & { defaultCategorySettings?: CategorySettings, defaultTagSettings?: TagSettings }) {
  const [data, setData] = useState<ContentTypeData>({
    ...contentType,
    supports_categories: contentType.supports_categories ?? false,
    supports_tags: contentType.supports_tags ?? false,
    category_settings: contentType.category_settings ?? { ...defaultCategorySettings },
    tag_settings: contentType.tag_settings ?? { ...defaultTagSettings },
  });
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Auto-generate API ID from name
  const handleNameChange = (name: string) => {
    setData({
      ...data,
      name,
      api_id: name.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, ''),
      singular_name: name,
      plural_name: name.endsWith('s') ? name : name + 's',
    });
  };

  const addField = () => {
    const maxOrder = Math.max(...data.fields.map(f => f.order), 0);
    setData({
      ...data,
      fields: [...data.fields, {
        name: '',
        api_id: '',
        type: 'text',
        is_required: false,
        is_unique: false,
        is_translatable: false,
        options: {},
        validations: [],
        order: maxOrder + 1,
      }]
    });
  };

  const removeField = (index: number) => {
    const newFields = data.fields.filter((_, i) => i !== index);
    setData({ ...data, fields: newFields });
  };

  const updateField = (index: number, fieldData: Partial<FieldData>) => {
    const newFields = [...data.fields];
    newFields[index] = { ...newFields[index], ...fieldData };
    setData({ ...data, fields: newFields });
  };

  const handleFieldNameChange = (index: number, name: string) => {
    const api_id = name.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    updateField(index, { name, api_id });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    router.put(route('admin.content-types.update', contentType.id), data as any, {
      onSuccess: () => {
        setProcessing(false);
        refreshContentTypeNavigation();
      },
      onError: (errors) => {
        setProcessing(false);
        setErrors(errors);
      },
    });
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
    { title: contentType.name, href: route('admin.content-types.show', contentType.id) },
    { title: 'Edit', href: route('admin.content-types.edit', contentType.id) },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={`Edit ${contentType.name}`} />

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Edit Content Type</h1>
          <p className="text-muted-foreground mt-1">
            Modify the structure and settings of your content type
          </p>
        </div>

        <form onSubmit={submit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Display Name *</Label>
                  <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g., Articles"
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600">{errors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="api_id">API ID *</Label>
                  <Input
                    id="api_id"
                    value={data.api_id}
                    onChange={(e) => setData({ ...data, api_id: e.target.value })}
                    placeholder="e.g., articles"
                    disabled // API ID shouldn't change for existing content types
                    className="bg-muted"
                  />
                  {errors.api_id && (
                    <p className="text-sm text-red-600">{errors.api_id}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="singular_name">Singular Name *</Label>
                  <Input
                    id="singular_name"
                    value={data.singular_name}
                    onChange={(e) => setData({ ...data, singular_name: e.target.value })}
                    placeholder="e.g., Article"
                  />
                  {errors.singular_name && (
                    <p className="text-sm text-red-600">{errors.singular_name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="plural_name">Plural Name *</Label>
                  <Input
                    id="plural_name"
                    value={data.plural_name}
                    onChange={(e) => setData({ ...data, plural_name: e.target.value })}
                    placeholder="e.g., Articles"
                  />
                  {errors.plural_name && (
                    <p className="text-sm text-red-600">{errors.plural_name}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="space-y-2">
                  <Label htmlFor="kind">Type *</Label>
                  <p className="text-sm text-muted-foreground">
                    Collection types manage multiple entries. Single types manage one entry.
                  </p>
                  <SimpleSelect
                    value={data.kind}
                    onChange={(value: string | null) => setData({ ...data, kind: (value || 'collection') as 'collection' | 'single' })}
                    options={[
                      { label: 'Collection Type', value: 'collection' },
                      { label: 'Single Type', value: 'single' },
                    ]}
                    placeholder="Select type..."
                  />
                </div>
                <div className="flex items-center space-x-2 mt-6 md:mt-0">
                  <Switch
                    id="is_translatable"
                    checked={data.is_translatable}
                    onCheckedChange={(checked) => setData({ ...data, is_translatable: checked })}
                  />
                  <Label htmlFor="is_translatable">Enable translations</Label>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="icon">Icon</Label>
                  <IconPicker
                    value={data.icon || ''}
                    onChange={icon => setData({ ...data, icon: icon || '' })}
                    placeholder="Select an icon..."
                    allowClear
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="order">Display Order</Label>
                  <Input
                    id="order"
                    type="number"
                    value={data.order || 0}
                    onChange={(e) => setData({ ...data, order: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower numbers appear first in the Content Manager sidebar
                  </p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="show_in_content_manager"
                      checked={data.show_in_content_manager}
                      onCheckedChange={(checked) => setData({ ...data, show_in_content_manager: checked })}
                    />
                    <Label htmlFor="show_in_content_manager">Show in Content Manager</Label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    When enabled, this content type will appear in the sidebar navigation
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={data.description}
                  onChange={(e) => setData({ ...data, description: e.target.value })}
                  placeholder="Describe what this content type is for..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Categories & Tags */}
          <Card>
            <CardHeader>
              <CardTitle>Categories & Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="supports_categories"
                    checked={!!data.supports_categories}
                    onCheckedChange={(checked) => setData({ ...data, supports_categories: checked })}
                  />
                  <Label htmlFor="supports_categories">Enable Categories</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="supports_tags"
                    checked={!!data.supports_tags}
                    onCheckedChange={(checked) => setData({ ...data, supports_tags: checked })}
                  />
                  <Label htmlFor="supports_tags">Enable Tags</Label>
                </div>
              </div>
              {data.supports_categories && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border rounded-lg p-4 bg-muted">
                  <div className="space-y-2">
                    <Label>Category Settings</Label>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.category_settings?.allow_multiple}
                        onCheckedChange={(checked) => setData({ ...data, category_settings: { ...data.category_settings!, allow_multiple: checked } })}
                      />
                      <Label>Allow Multiple</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.category_settings?.required}
                        onCheckedChange={(checked) => setData({ ...data, category_settings: { ...data.category_settings!, required: checked } })}
                      />
                      <Label>Required</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.category_settings?.hierarchical}
                        onCheckedChange={(checked) => setData({ ...data, category_settings: { ...data.category_settings!, hierarchical: checked } })}
                      />
                      <Label>Hierarchical</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.category_settings?.shared_categories}
                        onCheckedChange={(checked) => setData({ ...data, category_settings: { ...data.category_settings!, shared_categories: checked } })}
                      />
                      <Label>Shared Categories (across content types)</Label>
                    </div>
                  </div>
                </div>
              )}
              {data.supports_tags && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border rounded-lg p-4 bg-muted">
                  <div className="space-y-2">
                    <Label>Tag Settings</Label>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.tag_settings?.allow_multiple}
                        onCheckedChange={(checked) => setData({ ...data, tag_settings: { ...data.tag_settings!, allow_multiple: checked } })}
                      />
                      <Label>Allow Multiple</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.tag_settings?.required}
                        onCheckedChange={(checked) => setData({ ...data, tag_settings: { ...data.tag_settings!, required: checked } })}
                      />
                      <Label>Required</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.tag_settings?.auto_create}
                        onCheckedChange={(checked) => setData({ ...data, tag_settings: { ...data.tag_settings!, auto_create: checked } })}
                      />
                      <Label>Auto-create Tags</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={!!data.tag_settings?.shared_tags}
                        onCheckedChange={(checked) => setData({ ...data, tag_settings: { ...data.tag_settings!, shared_tags: checked } })}
                      />
                      <Label>Shared Tags (across content types)</Label>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fields */}
          <Card>
            <CardHeader>
              <CardTitle>Fields</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.fields.map((field, index) => (
                <div key={field.id || index} className="border p-4 rounded-lg space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">
                      {field.name || `Field ${index + 1}`}
                      {field.id && <span className="text-sm text-muted-foreground ml-2">(ID: {field.id})</span>}
                    </h4>
                    {data.fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeField(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Display Name *</Label>
                      <Input
                        value={field.name}
                        onChange={(e) => handleFieldNameChange(index, e.target.value)}
                        placeholder="e.g., Title"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>API ID *</Label>
                      <Input
                        value={field.api_id}
                        onChange={(e) => updateField(index, { api_id: e.target.value })}
                        placeholder="e.g., title"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Field Type *</Label>
                      <SimpleSelect
                        value={field.type}
                        onChange={(value: string | null) => updateField(index, { type: value || 'text' })}
                        options={Object.entries(fieldTypes).map(([key, type]) => ({
                          label: type.label,
                          value: key,
                        }))}
                        placeholder="Select field type..."
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={field.is_required}
                        onCheckedChange={(checked) => updateField(index, { is_required: checked })}
                      />
                      <Label>Required</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={field.is_unique}
                        onCheckedChange={(checked) => updateField(index, { is_unique: checked })}
                      />
                      <Label>Unique</Label>
                    </div>

                    {data.is_translatable && (
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={field.is_translatable}
                          onCheckedChange={(checked) => updateField(index, { is_translatable: checked })}
                        />
                        <Label>Translatable</Label>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              <Button type="button" variant="outline" onClick={addField}>
                <Plus className="h-4 w-4 mr-2" />
                Add Field
              </Button>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.history.back()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {processing ? 'Updating...' : 'Update Content Type'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
