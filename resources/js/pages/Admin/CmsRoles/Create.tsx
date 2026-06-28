import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, Save, Shield } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { motion } from 'framer-motion';

interface Permission {
  slug: string;
  name: string;
  description: string;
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

interface Props {
  availablePermissions: Record<string, Permission[]>;
  contentTypeActions: ContentTypeAction[];
  contentTypes: ContentType[];
}

export default function CreateCmsRole({
  availablePermissions,
  contentTypeActions,
  contentTypes
}: Props) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: [] as string[],
    content_type_permissions: {} as Record<string, string[]>,
    is_active: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    router.post(route('admin.cms-roles.store'), formData, {
      onError: (errors) => {
        setErrors(errors);
        setIsSubmitting(false);
      },
      onSuccess: () => {
        setIsSubmitting(false);
      }
    });
  };

  const handlePermissionChange = (permission: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: checked
        ? [...prev.permissions, permission]
        : prev.permissions.filter(p => p !== permission)
    }));
  };

  const handleContentTypePermissionChange = (contentTypeApiId: string, action: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      content_type_permissions: {
        ...prev.content_type_permissions,
        [contentTypeApiId]: checked
          ? [...(prev.content_type_permissions[contentTypeApiId] || []), action]
          : (prev.content_type_permissions[contentTypeApiId] || []).filter(a => a !== action)
      }
    }));
  };

  return (
    <AppLayout>
      <Head title="Create CMS Role" />

      <div className="space-y-8 fade-in">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between mb-6 sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.visit(route('admin.cms-roles.index'))}
              className="cursor-pointer hover:bg-primary/10 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to CMS Roles
            </Button>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Create CMS Role
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Role Name</Label>
                    <Input
                      id="name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter role name"
                      className={errors.name ? 'border-red-500' : ''}
                    />
                    {errors.name && (
                      <p className="text-sm text-red-500">{errors.name}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="is_active" className="flex items-center gap-2">
                      Status
                    </Label>
                    <div className="flex items-center space-x-2">
                      <ModernToggle
                        id="is_active"
                        checked={formData.is_active}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
                      />
                      <Label htmlFor="is_active" className="text-sm text-muted-foreground">
                        {formData.is_active ? 'Active' : 'Inactive'}
                      </Label>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Enter role description"
                    rows={3}
                    className={errors.description ? 'border-red-500' : ''}
                  />
                  {errors.description && (
                    <p className="text-sm text-red-500">{errors.description}</p>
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
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle>General Permissions</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Select the general permissions for this role
                </p>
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
                                checked={formData.permissions.includes(permission.slug)}
                                onCheckedChange={(checked) =>
                                  handlePermissionChange(permission.slug, checked as boolean)
                                }
                              />
                              <div className="flex flex-col">
                                <Label htmlFor={permission.slug} className="text-sm font-medium">
                                  {permission.name}
                                </Label>
                                {permission.description && (
                                  <p className="text-xs text-muted-foreground">
                                    {permission.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                    {groupIndex < Object.keys(availablePermissions).length - 1 && <Separator />}
                  </React.Fragment>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Content Type Permissions */}
          {contentTypes.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                <CardHeader>
                  <CardTitle>Content Type Permissions</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Define permissions for each content type
                  </p>
                </CardHeader>
                <CardContent className="space-y-6">
                  {contentTypes.map((contentType, idx) => (
                    <motion.div
                      key={contentType.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 * idx }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{contentType.name}</Badge>
                          <span className="text-sm text-muted-foreground">
                            ({contentType.api_id})
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pl-4">
                          {contentTypeActions.map((action) => (
                            <div key={`${contentType.api_id}-${action.key}`} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${contentType.api_id}-${action.key}`}
                                checked={(formData.content_type_permissions[contentType.api_id] || []).includes(action.key)}
                                onCheckedChange={(checked) =>
                                  handleContentTypePermissionChange(
                                    contentType.api_id,
                                    action.key,
                                    checked as boolean
                                  )
                                }
                              />
                              <Label
                                htmlFor={`${contentType.api_id}-${action.key}`}
                                className="text-sm cursor-pointer"
                              >
                                {action.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                        <Separator />
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting} className="cursor-pointer hover:bg-primary/10 transition-colors">
              <Save className="h-4 w-4 mr-2" />
              {isSubmitting ? 'Creating...' : 'Create Role'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
