import React, { useState, useEffect } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Shield } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';

interface CmsRoleData {
  id: number;
  name: string;
  description?: string;
  permissions: string[];
  content_type_permissions: Record<string, string[]>;
  is_system_role: boolean;
  is_active: boolean;
}

interface ContentTypeAction {
  key: string;
  name: string;
  description: string;
}

interface ContentType {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
}

interface Permission {
  slug: string;
  name: string;
  description: string;
}

interface Props {
  role: CmsRoleData;
  availablePermissions: Record<string, Permission[]>;
  contentTypeActions: ContentTypeAction[];
  contentTypes: ContentType[];
}

export default function CmsRoleEdit({ role, availablePermissions, contentTypeActions, contentTypes }: Props) {
  // Ensure selectedPermissions is always an array of strings
  const initialPermissions = Array.isArray(role.permissions)
    ? role.permissions.map((p: any) => typeof p === 'string' ? p : (p?.slug || p?.key || ''))
    : [];
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(initialPermissions.filter(Boolean));
  const [contentTypePermissions, setContentTypePermissions] = useState<Record<string, string[]>>(
    role.content_type_permissions || {}
  );

  const { data, setData, put, processing, errors } = useForm({
    name: role.name,
    description: role.description || '',
    permissions: selectedPermissions,
    content_type_permissions: contentTypePermissions,
    is_active: role.is_active,
  });

  useEffect(() => {
    setData(prevData => ({
      ...prevData,
      permissions: selectedPermissions,
      content_type_permissions: contentTypePermissions,
    }));
  }, [selectedPermissions, contentTypePermissions, setData]);

  const handlePermissionChange = (permission: string, checked: boolean) => {
    if (checked) {
      setSelectedPermissions([...selectedPermissions, permission]);
    } else {
      setSelectedPermissions(selectedPermissions.filter(p => p !== permission));
    }
  };

  const handleContentTypePermissionChange = (contentTypeApiId: string, action: string, checked: boolean) => {
    const currentPermissions = contentTypePermissions[contentTypeApiId] || [];

    if (checked) {
      setContentTypePermissions({
        ...contentTypePermissions,
        [contentTypeApiId]: [...currentPermissions, action],
      });
    } else {
      setContentTypePermissions({
        ...contentTypePermissions,
        [contentTypeApiId]: currentPermissions.filter(a => a !== action),
      });
    }
  };

  const handleSelectAllContentTypePermissions = (contentTypeApiId: string, checked: boolean) => {
    const allActionKeys = safeContentTypeActions.map(action => action.key);
    if (checked) {
      setContentTypePermissions({
        ...contentTypePermissions,
        [contentTypeApiId]: allActionKeys,
      });
    } else {
      setContentTypePermissions({
        ...contentTypePermissions,
        [contentTypeApiId]: [],
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    put(route('admin.cms-roles.update', role.id));
  };

  // Ensure contentTypeActions is always an array
  const safeContentTypeActions = Array.isArray(contentTypeActions) ? contentTypeActions : [];

  return (
    <AppLayout>
      <Head title={`Edit Role: ${role.name}`} />

      <div className="space-y-8 fade-in">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2"
        >
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Link href={route('admin.cms-roles.index')}>
                <ArrowLeft className="h-4 w-4" />
                Back to Roles
              </Link>
            </Button>
            <div>
              <h1 className="text-lg md:text-2xl font-bold tracking-tight">Edit Role</h1>
              <p className="text-sm text-muted-foreground">
                Update the role permissions and settings
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={role.is_system_role ? 'destructive' : 'outline'} className="rounded-full px-3 py-1 text-xs shadow">
              {role.is_system_role ? 'System Role' : 'Custom Role'}
            </Badge>
          </div>
        </motion.div>

        {role.is_system_role && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 text-amber-600">
                <Shield className="h-5 w-5" />
                <div>
                  <p className="font-medium">System Role</p>
                  <p className="text-sm text-muted-foreground">
                    This is a system role. Some changes may be restricted.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Role Name</Label>
                    <Input
                      id="name"
                      value={data.name}
                      onChange={(e) => setData('name', e.target.value)}
                      disabled={role.is_system_role}
                      placeholder="Enter role name"
                    />
                    {errors.name && (
                      <p className="text-sm text-red-600">{errors.name}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="is_active">Status</Label>
                    <div className="flex items-center space-x-2">
                      <ModernToggle
                        id="is_active"
                        checked={data.is_active}
                        onCheckedChange={(checked) => setData('is_active', checked)}
                      />
                      <Label htmlFor="is_active">
                        {data.is_active ? 'Active' : 'Inactive'}
                      </Label>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Enter role description"
                    rows={3}
                  />
                  {errors.description && (
                    <p className="text-sm text-red-600">{errors.description}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* General Permissions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>General Permissions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {Object.entries(availablePermissions).map(([groupName, permissions], groupIndex) => (
                  <React.Fragment key={groupName}>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 * groupIndex }}
                    >
                      <div className="space-y-4">
                        <h3 className="text-md font-medium capitalize">{groupName}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-4">
                          {permissions.map((permission) => (
                            <div key={permission.slug} className="flex items-start space-x-2">
                              <Checkbox
                                id={permission.slug}
                                checked={selectedPermissions.includes(permission.slug)}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(permission.slug, checked as boolean)
                                }
                              />
                              <div className="flex flex-col">
                                <Label htmlFor={permission.slug} className="text-sm font-medium">
                                  {permission.name}
                                </Label>
                                {permission.description && <p className="text-xs text-muted-foreground">{permission.description}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                    {groupIndex < Object.keys(availablePermissions).length - 1 && <Separator />}
                  </React.Fragment>
                ))}
                {errors.permissions && (
                  <p className="text-sm text-red-600 mt-2">{errors.permissions}</p>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Content Type Permissions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Content Type Permissions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {contentTypes.map((contentType, idx) => {
                  const allSelected = (contentTypePermissions[contentType.api_id] || []).length === safeContentTypeActions.length && safeContentTypeActions.length > 0;
                  return (
                    <motion.div
                      key={contentType.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 * idx }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                              <h4 className="font-medium">{contentType.name}</h4>
                              <Badge variant="outline" className="text-xs font-normal">{contentType.api_id}</Badge>
                          </div>
                          <div className="flex items-center space-x-2">
                              <Checkbox
                                  id={`select-all-${contentType.api_id}`}
                                  checked={allSelected}
                                  onCheckedChange={(checked) =>
                                  handleSelectAllContentTypePermissions(
                                      contentType.api_id,
                                      checked as boolean
                                  )
                                  }
                              />
                              <Label htmlFor={`select-all-${contentType.api_id}`} className="text-sm font-medium">
                                  Select All
                              </Label>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pl-4">
                          {safeContentTypeActions.map((action) => (
                            <div key={action.key} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${contentType.api_id}-${action.key}`}
                                checked={(contentTypePermissions[contentType.api_id] || []).includes(action.key)}
                                onCheckedChange={(checked) =>
                                  handleContentTypePermissionChange(
                                    contentType.api_id,
                                    action.key,
                                    checked as boolean
                                  )
                                }
                              />
                              <Label htmlFor={`${contentType.api_id}-${action.key}`} className="text-sm">
                                {action.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                        {contentType.id !== contentTypes[contentTypes.length - 1].id && (
                          <Separator />
                        )}
                      </div>
                    </motion.div>
                  )})}
                {errors.content_type_permissions && (
                  <p className="text-sm text-red-600">{errors.content_type_permissions}</p>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-4">
            <Button variant="outline" asChild className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Link href={route('admin.cms-roles.index')}>
                Cancel
              </Link>
            </Button>
            <Button type="submit" disabled={processing} className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Save className="h-4 w-4 mr-2" />
              {processing ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
