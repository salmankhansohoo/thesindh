import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { motion } from 'framer-motion';

interface Props {
  groups: string[];
  auth: { user: AuthUser };
}

export default function PermissionsCreate({ groups, auth }: Props) {
  const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Permissions', href: route('admin.permissions.index') },
    { title: 'Create Permission', href: route('admin.permissions.create') },
  ];
  const { data, setData, post, processing, errors, reset } = useForm({
    name: '',
    description: '',
    group: '',
    is_active: true,
    sort_order: 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    post(route('admin.permissions.store'), {
      onSuccess: () => {
        toast.success('Permission created successfully');
        reset();
      },
      onError: () => {
        toast.error('Failed to create permission');
      },
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Create Permission" />

      <div className="space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center space-x-4"
        >
          <Button
            variant="ghost"
            onClick={() => router.get(route('admin.permissions.index'))}
            className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Permissions
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Create Permission</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Create a new permission for the system
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="max-w-2xl"
        >
          <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
            <CardHeader>
              <CardTitle className="text-lg">Permission Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="e.g., Create Posts, Manage Users"
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    A human-readable name for the permission
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Describe what this permission allows"
                    rows={3}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">{errors.description}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="group">Group *</Label>
                  <Select
                    value={data.group}
                    onValueChange={(value) => setData('group', value)}
                  >
                    <SelectTrigger className={errors.group ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Select a group" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map((group) => (
                        <SelectItem key={group} value={group}>
                          {group}
                        </SelectItem>
                      ))}
                      {/* Allow creating new group */}
                      <SelectItem value="__custom__">
                        Create new group...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.group && (
                    <p className="text-sm text-destructive">{errors.group}</p>
                  )}

                  {/* Custom group input */}
                  {data.group === '__custom__' && (
                    <Input
                      placeholder="Enter new group name"
                      onChange={(e) => setData('group', e.target.value)}
                      value=""
                    />
                  )}

                  <p className="text-xs text-muted-foreground">
                    Group permissions together for better organization
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sort_order">Sort Order</Label>
                  <Input
                    id="sort_order"
                    type="number"
                    value={data.sort_order}
                    onChange={(e) => setData('sort_order', parseInt(e.target.value) || 0)}
                    min="0"
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower numbers appear first in lists
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={data.is_active}
                      onChange={e => setData('is_active', e.target.checked)}
                      className="form-checkbox h-4 w-4 text-primary rounded cursor-pointer"
                    />
                    <Label htmlFor="is_active">Active</Label>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end space-x-2 pt-4 border-t border-muted-foreground/10">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.get(route('admin.permissions.index'))}
                    className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={processing} className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer">
                    <Save className="h-4 w-4 mr-2" />
                    {processing ? 'Creating...' : 'Create Permission'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AppLayout>
  );
}
