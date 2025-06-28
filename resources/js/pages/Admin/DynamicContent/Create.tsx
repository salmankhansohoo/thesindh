import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Save, Plus } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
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
import RichTextEditor from '@/components/RichTextEditor';
import RelationPicker from '@/components/RelationPicker';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  is_translatable: boolean;
}

interface FieldData {
  id: number;
  name: string;
  api_id: string;
  type: string;
  options?: Record<string, unknown>;
  validations?: Record<string, unknown>;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  validation_rules?: string[];
}

interface Props {
  contentType: ContentTypeData;
  fields: FieldData[];
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
}

export default function CreateDynamicContent({ contentType, fields, auth }: Props) {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    status: 'draft'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleSubmit = (status: 'draft' | 'published') => {
    setIsSubmitting(true);

    const submitData = {
      ...formData,
      status
    };

    router.post(route('admin.dynamic-content.store', contentType.api_id), submitData, {
      onError: (errors) => {
        setErrors(errors);
        setIsSubmitting(false);
      },
      onSuccess: () => {
        setIsSubmitting(false);
      }
    });
  };

  const renderField = (field: FieldData) => {
    const value = formData[field.api_id];
    const hasError = !!errors[field.api_id];

    switch (field.type) {
      case 'text':
      case 'slug':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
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

      case 'richtext':
        return (
          <RichTextEditor
            key={field.id}
            value={value as string || ''}
            onChange={(newValue) => handleFieldChange(field.api_id, newValue)}
            label={field.name}
            required={field.is_required}
            error={hasError ? errors[field.api_id] : undefined}
            placeholder={`Enter ${field.name.toLowerCase()}`}
          />
        );

      case 'markdown':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
              <Badge variant="outline" className="text-xs">Markdown</Badge>
            </Label>
            <Textarea
              id={field.api_id}
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()} in Markdown format`}
              className={hasError ? 'border-red-500' : ''}
              rows={8}
            />
            <div className="text-xs text-muted-foreground">
              Supports Markdown syntax. Preview available after saving.
            </div>
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'url':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="url"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder="https://example.com"
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'time':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="time"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'textarea':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Textarea
              id={field.api_id}
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              className={hasError ? 'border-red-500' : ''}
              rows={4}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'number':
      case 'integer':
      case 'decimal':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="number"
              value={value as number || ''}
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
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <div className="flex items-center space-x-2">
              <Switch
                id={field.api_id}
                checked={value as boolean || false}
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
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="date"
              value={value as string || ''}
              onChange={(e) => handleFieldChange(field.api_id, e.target.value)}
              className={hasError ? 'border-red-500' : ''}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'datetime':
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="datetime-local"
              value={value as string || ''}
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
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Input
              id={field.api_id}
              type="email"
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

      case 'enumeration': {
        const options = field.options as { values?: string[] } || {};
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
              {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </Label>
            <Select
              value={value as string || ''}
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
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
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
              placeholder='{"key": "value"}'
              className={hasError ? 'border-red-500' : ''}
              rows={6}
            />
            {hasError && (
              <p className="text-sm text-red-500">{errors[field.api_id]}</p>
            )}
          </div>
        );

      case 'media': {
        const options = field.options as { multiple?: boolean } || {};
        return (
          <MediaPicker
            key={field.id}
            value={value as any}
            onChange={(media) => handleFieldChange(field.api_id, media)}
            multiple={options.multiple}
            label={field.name}
            required={field.is_required}
            error={hasError ? errors[field.api_id] : undefined}
          />
        );
      }

      case 'relation': {
        const options = field.options as { 
          target_content_type?: string; 
          display_field?: string; 
          multiple?: boolean 
        } || {};
        return (
          <RelationPicker
            key={field.id}
            value={null}
            onChange={(content) => handleFieldChange(field.api_id, content)}
            targetContentType={options.target_content_type || 'content'}
            displayField={options.display_field || 'title'}
            multiple={options.multiple}
            label={field.name}
            required={field.is_required}
            error={hasError ? errors[field.api_id] : undefined}
          />
        );
      }

      case 'rich_text':
        return (
          <RichTextEditor
            key={field.id}
            value={value as string || ''}
            onChange={(content) => handleFieldChange(field.api_id, content)}
            label={field.name}
            required={field.is_required}
            error={hasError ? errors[field.api_id] : undefined}
            placeholder={`Enter ${field.name.toLowerCase()}`}
          />
        );

      default:
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.api_id} className="flex items-center gap-2">
              {field.name}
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

  return (
    <AppLayout>
      <Head title={`Create ${contentType.singular_name}`} />
      <div className="space-y-6">
        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
          {/* Sidebar - fixed width on desktop */}
          <div className="space-y-6">
            {/* Back to button at the top of the sidebar */}
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => router.visit(route('admin.dynamic-content.index', contentType.api_id))}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to {contentType.plural_name}
            </Button>

            {/* Actions section above Information card */}
            <div className="bg-muted/50 rounded-lg p-3 mb-2 flex flex-col gap-2 border border-muted-foreground/10">
              <Label className="text-xs font-semibold uppercase tracking-wider mb-1 text-muted-foreground">Actions</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSubmit('draft')}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  <Save className="h-4 w-4 mr-1" />
                  Draft
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleSubmit('published')}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Publish
                </Button>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <Label className="text-xs font-medium">Content Type</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {contentType.name} ({contentType.kind})
                  </p>
                </div>

                <Separator />

                <div>
                  <Label className="text-xs font-medium">Status</Label>
                  <Select
                    value={formData.status as string}
                    onValueChange={(value) => handleFieldChange('status', value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div>
                  <Label className="text-xs font-medium">Created by</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {auth.user.name}
                  </p>
                </div>
              </CardContent>
            </Card>

            {contentType.is_translatable && (
              <Card>
                <CardHeader>
                  <CardTitle>Internationalization</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    This content type supports multiple languages. You can create translations after saving.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Main Content - flexible width */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create {contentType.singular_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {fields.length === 0 ? (
                  <Alert>
                    <AlertDescription>
                      No fields have been defined for this content type yet.
                      Add fields in the Content-Type Builder to start creating content.
                    </AlertDescription>
                  </Alert>
                ) : (
                  fields.map(renderField)
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
