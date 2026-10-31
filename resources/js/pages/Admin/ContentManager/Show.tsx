import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Plus, Database, FileText } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface FieldData {
  id: number;
  name: string;
  api_id: string;
  type: string;
  is_required: boolean;
  is_unique: boolean;
  is_translatable: boolean;
  order: number;
}

interface ContentTypeData {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
  kind: 'collection' | 'single';
  table_name: string;
  description: string;
  is_translatable: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
  fields: FieldData[];
}

interface Props {
  contentType: ContentTypeData;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

export default function ContentTypesShow({ contentType, auth }: Props) {
  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Content Types', href: route('admin.content-types.index') },
    { title: contentType.name, href: route('admin.content-types.show', contentType.id) },
  ];

  const getFieldTypeBadgeVariant = (type: string) => {
    switch (type) {
      case 'text':
      case 'textarea':
      case 'richtext':
        return 'default';
      case 'number':
      case 'decimal':
        return 'secondary';
      case 'boolean':
        return 'outline';
      case 'date':
      case 'datetime':
        return 'destructive';
      case 'email':
      case 'url':
        return 'default';
      case 'media':
      case 'file':
        return 'secondary';
      case 'select':
      case 'multiselect':
        return 'outline';
      case 'relation':
        return 'destructive';
      default:
        return 'default';
    }
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={contentType.name} />

      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">{contentType.name}</h1>
              <Badge variant={contentType.kind === 'collection' ? 'default' : 'secondary'}>
                {contentType.kind === 'collection' ? 'Collection' : 'Single'}
              </Badge>
              <Badge variant={contentType.is_published ? 'default' : 'outline'}>
                {contentType.is_published ? 'Published' : 'Draft'}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              {contentType.description || 'No description provided'}
            </p>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span>API ID: <code className="bg-muted px-1 rounded">{contentType.api_id}</code></span>
              <span>Table: <code className="bg-muted px-1 rounded">{contentType.table_name}</code></span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button asChild>
              <Link href={route('admin.content-manager.collection.index', contentType.api_id)}>
                <Database className="h-4 w-4 mr-2" />
                Manage Content
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={route('admin.content-types.api', contentType.api_id)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Type
              </Link>
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Fields</p>
                  <p className="text-2xl font-bold">{contentType.fields.length}</p>
                </div>
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Required Fields</p>
                  <p className="text-2xl font-bold">
                    {contentType.fields.filter(f => f.is_required).length}
                  </p>
                </div>
                <Database className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Translatable</p>
                  <p className="text-2xl font-bold">
                    {contentType.is_translatable ? 'Yes' : 'No'}
                  </p>
                </div>
                <span className="text-2xl">{contentType.is_translatable ? '🌐' : '📄'}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="text-sm font-medium">
                    {new Date(contentType.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="text-2xl">📅</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Fields Table */}
        <Card>
          <CardHeader>
            <CardTitle>Fields ({contentType.fields.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {contentType.fields.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>API ID</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Properties</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contentType.fields
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <TableRow key={field.id}>
                        <TableCell className="font-mono text-sm">
                          {field.order}
                        </TableCell>
                        <TableCell className="font-medium">
                          {field.name}
                        </TableCell>
                        <TableCell>
                          <code className="bg-muted px-2 py-1 rounded text-sm">
                            {field.api_id}
                          </code>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getFieldTypeBadgeVariant(field.type)}>
                            {field.type}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {field.is_required && (
                              <Badge variant="destructive" className="text-xs">
                                Required
                              </Badge>
                            )}
                            {field.is_unique && (
                              <Badge variant="secondary" className="text-xs">
                                Unique
                              </Badge>
                            )}
                            {field.is_translatable && (
                              <Badge variant="outline" className="text-xs">
                                Translatable
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No fields defined yet.</p>
                <Button asChild>
                  <Link href={route('admin.content-types.api', contentType.api_id)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Fields
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Metadata */}
        <Card>
          <CardHeader>
            <CardTitle>Metadata</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-medium mb-2">Created</h4>
                <p className="text-muted-foreground">
                  {new Date(contentType.created_at).toLocaleString()}
                  {contentType.created_by && (
                    <span> by {contentType.created_by}</span>
                  )}
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Last Updated</h4>
                <p className="text-muted-foreground">
                  {new Date(contentType.updated_at).toLocaleString()}
                  {contentType.updated_by && (
                    <span> by {contentType.updated_by}</span>
                  )}
                </p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Singular Name</h4>
                <p className="text-muted-foreground">{contentType.singular_name}</p>
              </div>
              <div>
                <h4 className="font-medium mb-2">Plural Name</h4>
                <p className="text-muted-foreground">{contentType.plural_name}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
