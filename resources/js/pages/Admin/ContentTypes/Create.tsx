import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { refreshContentTypeNavigation } from '@/services/contentTypeService';
import { IconPicker } from '@/components/ui/icon-picker';
import { SimpleSelect } from '@/components/ui/simple-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import InputError from '@/components/ui/InputError';

interface FieldType {
  label: string;
  description: string;
  category: string;
  options: string[];
}

interface FieldData {
  name: string;
  api_id: string;
  type: string;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  options: Record<string, unknown>;
  validations: string[];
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

interface FormData {
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  description: string;
  is_translatable: boolean;
  frontend_slug: string;
  url_pattern: string;
  is_frontend_enabled: boolean;
  seo_settings: Record<string, unknown>;
  fields: FieldData[];
  icon: string;
  supports_categories?: boolean;
  supports_tags?: boolean;
  category_settings?: CategorySettings;
  tag_settings?: TagSettings;
}

interface Props {
  fieldTypes: Record<string, FieldType>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

export default function ContentTypesCreate({ fieldTypes, auth, defaultCategorySettings = {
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
  const [data, setData] = useState<FormData>({
    name: '',
    api_id: '',
    singular_name: '',
    plural_name: '',
    kind: 'collection',
    description: '',
    is_translatable: false,
    frontend_slug: '',
    url_pattern: '',
    is_frontend_enabled: false,
    seo_settings: {},
    fields: [
      {
        name: 'Title',
        api_id: 'title',
        type: 'text',
        is_required: true,
        is_unique: false,
        is_translatable: false,
        options: {},
        validations: [],
      }
    ],
    icon: '',
    supports_categories: false,
    supports_tags: false,
    category_settings: { ...defaultCategorySettings },
    tag_settings: { ...defaultTagSettings },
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
    router.post(route('admin.content-types.store'), data as any, {
      onSuccess: () => {
        setProcessing(false);
        refreshContentTypeNavigation();
        toast.success('Content Type created successfully');
      },
      onError: (errors) => {
        setProcessing(false);
        setErrors(errors);
        toast.error('Failed to create content type');
      },
    });
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
    { title: 'Create', href: route('admin.content-types.create') },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Create Content Type" />

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Create Content Type</h1>
          <p className="text-muted-foreground mt-1">
            Create a new content type to manage structured data
          </p>
        </div>

        <form onSubmit={submit} className="space-y-6">
          {/* General Error Alert */}
          {errors.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {errors.error}
              </AlertDescription>
            </Alert>
          )}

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
                  <InputError message={errors.name} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="api_id">API ID *</Label>
                  <Input
                    id="api_id"
                    value={data.api_id}
                    onChange={(e) => setData({ ...data, api_id: e.target.value })}
                    placeholder="e.g., articles"
                  />
                  <InputError message={errors.api_id} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="singular_name">Singular Name *</Label>
                  <Input
                    id="singular_name"
                    value={data.singular_name}
                    onChange={(e) => setData({ ...data, singular_name: e.target.value })}
                    placeholder="e.g., Article"
                  />
                  <InputError message={errors.singular_name} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="plural_name">Plural Name *</Label>
                  <Input
                    id="plural_name"
                    value={data.plural_name}
                    onChange={(e) => setData({ ...data, plural_name: e.target.value })}
                    placeholder="e.g., Articles"
                  />
                  <InputError message={errors.plural_name} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="space-y-2">
                  <Label htmlFor="kind">Type *</Label>
                  <SimpleSelect
                    value={data.kind}
                    onChange={(value: string | null) => setData({ ...data, kind: (value || 'collection') as 'collection' | 'single' })}
                    options={[
                      { label: 'Collection Type', value: 'collection' },
                      { label: 'Single Type', value: 'single' },
                    ]}
                    placeholder="Select type..."
                  />
                  <p className="text-sm text-muted-foreground">
                    Collection types manage multiple entries. Single types manage one entry.
                  </p>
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
                    value={data.icon}
                    onChange={icon => setData({ ...data, icon: icon || '' })}
                    placeholder="Select an icon..."
                    allowClear
                  />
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

          {/* Frontend URL Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Frontend URL Configuration</CardTitle>
              <p className="text-sm text-muted-foreground">
                Configure how this content type appears on your frontend website
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_frontend_enabled"
                  checked={data.is_frontend_enabled}
                  onCheckedChange={(checked) => setData({ ...data, is_frontend_enabled: checked })}
                />
                <Label htmlFor="is_frontend_enabled">Enable frontend display</Label>
              </div>

              {data.is_frontend_enabled && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="frontend_slug">Frontend Slug</Label>
                      <Input
                        id="frontend_slug"
                        value={data.frontend_slug}
                        onChange={(e) => setData({ ...data, frontend_slug: e.target.value })}
                        placeholder={`e.g., ${data.api_id || 'portfolio'}`}
                      />
                      <p className="text-sm text-muted-foreground">
                        URL slug for frontend pages (defaults to API ID if empty)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="url_pattern">URL Pattern</Label>
                      <Input
                        id="url_pattern"
                        value={data.url_pattern}
                        onChange={(e) => setData({ ...data, url_pattern: e.target.value })}
                        placeholder={`/${data.frontend_slug || data.api_id || 'portfolio'}/{slug}`}
                      />
                      <p className="text-sm text-muted-foreground">
                        URL pattern for individual entries (use {'{slug}'} as placeholder)
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Preview URLs</Label>
                    <div className="bg-muted p-3 rounded-lg space-y-1">
                      <p className="text-sm">
                        <strong>Index page:</strong> /{data.frontend_slug || data.api_id || 'portfolio'}
                      </p>
                      <p className="text-sm">
                        <strong>Entry page:</strong> {data.url_pattern || `/${data.frontend_slug || data.api_id || 'portfolio'}/{slug}`}
                      </p>
                    </div>
                  </div>
                </>
              )}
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
              {errors.fields && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {errors.fields}
                  </AlertDescription>
                </Alert>
              )}
              
              {data.fields.map((field, index) => (
                <div key={index} className="border p-4 rounded-lg space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Field {index + 1}</h4>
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
                      <InputError message={errors[`fields.${index}.name`]} />
                    </div>

                    <div className="space-y-2">
                      <Label>API ID *</Label>
                      <Input
                        value={field.api_id}
                        onChange={(e) => updateField(index, { api_id: e.target.value })}
                        placeholder="e.g., title"
                      />
                      <InputError message={errors[`fields.${index}.api_id`]} />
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
                      <InputError message={errors[`fields.${index}.type`]} />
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
              {processing ? 'Creating...' : 'Create Content Type'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
