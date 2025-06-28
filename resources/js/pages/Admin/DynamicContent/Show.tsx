import React from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Edit, Trash2, Copy } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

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
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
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
  [key: string]: unknown;
}

interface Props {
  contentType: ContentTypeData;
  fields: FieldData[];
  entry: EntryData;
}

export default function ShowDynamicContent({ contentType, fields, entry }: Props) {
  const handleDelete = () => {
    router.delete(route('admin.dynamic-content.destroy', [contentType.api_id, entry.id]), {
      onSuccess: () => {
        router.visit(route('admin.dynamic-content.index', contentType.api_id));
      }
    });
  };

  const renderFieldValue = (field: FieldData) => {
    const value = entry[field.api_id];

    if (value === null || value === undefined || value === '') {
      return <span className="text-muted-foreground italic">No value</span>;
    }

    switch (field.type) {
      case 'boolean':
        return (
          <Badge variant={value ? 'default' : 'secondary'}>
            {value ? 'Yes' : 'No'}
          </Badge>
        );

      case 'json':
        return (
          <pre className="bg-muted p-2 rounded text-sm overflow-auto max-h-32">
            {JSON.stringify(value, null, 2)}
          </pre>
        );

      case 'textarea':
      case 'richtext':
        return (
          <div className="bg-muted p-2 rounded text-sm whitespace-pre-wrap max-h-32 overflow-auto">
            {value as string}
          </div>
        );

      case 'email':
        return (
          <a href={`mailto:${value}`} className="text-blue-600 hover:underline">
            {value as string}
          </a>
        );

      case 'date':
        return new Date(value as string).toLocaleDateString();

      case 'datetime':
        return new Date(value as string).toLocaleString();

      case 'number':
      case 'integer':
      case 'decimal':
        return <span className="font-mono">{String(value)}</span>;

      default:
        return <span>{value as string}</span>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <AppLayout>
      <Head title={`${contentType.singular_name} #${entry.id}`} />

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.visit(route('admin.dynamic-content.index', contentType.api_id))}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to {contentType.plural_name}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(entry.id.toString())}
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy ID
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.visit(route('admin.dynamic-content.edit', [contentType.api_id, entry.id]))}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </AlertDialogTrigger>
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
        </div>

        {/* Content */}
        <div className="grid gap-6 lg:grid-cols-4">
          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {contentType.singular_name} #{entry.id}
                  <Badge variant={entry.status === 'published' ? 'default' : 'secondary'}>
                    {entry.status}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {fields.length === 0 ? (
                  <Alert>
                    <AlertDescription>
                      No fields have been defined for this content type yet.
                    </AlertDescription>
                  </Alert>
                ) : (
                  fields.map((field) => (
                    <div key={field.id} className="space-y-2">
                      <Label className="flex items-center gap-2 text-base font-medium">
                        {field.name}
                        {field.is_required && <Badge variant="destructive" className="text-xs">Required</Badge>}
                        <Badge variant="outline" className="text-xs">{field.type}</Badge>
                      </Label>
                      <div className="pl-0">
                        {renderFieldValue(field)}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Content Type</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {contentType.name} ({contentType.kind})
                  </p>
                </div>

                <Separator />

                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    <Badge variant={entry.status === 'published' ? 'default' : 'secondary'}>
                      {entry.status}
                    </Badge>
                  </p>
                </div>

                <Separator />

                <div>
                  <Label className="text-sm font-medium">ID</Label>
                  <p className="text-sm text-muted-foreground mt-1 font-mono">
                    #{entry.id}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Created</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {formatDate(entry.created_at)}
                    {entry.created_by && (
                      <span className="block">by {entry.created_by}</span>
                    )}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Last Updated</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {formatDate(entry.updated_at)}
                    {entry.updated_by && (
                      <span className="block">by {entry.updated_by}</span>
                    )}
                  </p>
                </div>

                {entry.published_at && (
                  <div>
                    <Label className="text-sm font-medium">Published</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      {formatDate(entry.published_at)}
                      {entry.published_by && (
                        <span className="block">by {entry.published_by}</span>
                      )}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {contentType.is_translatable && (
              <Card>
                <CardHeader>
                  <CardTitle>Internationalization</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    This content type supports multiple languages. Translations for this entry can be managed.
                  </p>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>API</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <Label className="text-sm font-medium">API ID</Label>
                  <p className="text-sm text-muted-foreground mt-1 font-mono">
                    {contentType.api_id}
                  </p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Entry ID</Label>
                  <p className="text-sm text-muted-foreground mt-1 font-mono">
                    {entry.id}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
