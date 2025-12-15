import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Edit, Users, Shield, Calendar, User } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { motion } from 'framer-motion';

interface Permission {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  group: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  pivot: object;
}

interface CmsRoleUser {
  id: number;
  name: string;
  email: string;
  pivot_created_at: string;
}

interface CmsRoleData {
  id: number;
  name: string;
  description?: string;
  permissions: Permission[];
  content_type_permissions: Record<string, string[]>;
  is_system_role: boolean;
  is_active: boolean;
  created_at: string;
  created_by?: string;
  updated_at: string;
  updated_by?: string;
  users: CmsRoleUser[];
}

interface ContentType {
  id: number;
  name: string;
  api_id: string;
  singular_name: string;
  plural_name: string;
}

interface Props {
  role: CmsRoleData;
  availablePermissions: Record<string, string>;
  contentTypeActions: string[];
  contentTypes: ContentType[];
}

export default function CmsRoleShow({ role, availablePermissions, contentTypes }: Props) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getContentTypeName = (contentTypeId: string) => {
    const contentType = contentTypes.find(ct => ct.id.toString() === contentTypeId);
    return contentType ? contentType.name : `Content Type ${contentTypeId}`;
  };

  const getPermissionLabel = (permission: string) => {
    return availablePermissions[permission] || '';
  };

  const prettifySlug = (slug: string) =>
    slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  return (
    <AppLayout>
      <Head title={`Role: ${role.name}`} />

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
              <h1 className="text-lg md:text-2xl font-bold tracking-tight">{role.name}</h1>
              <p className="text-sm text-muted-foreground">
                {role.description || 'No description provided'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={role.is_active ? 'default' : 'secondary'} className="rounded-full px-3 py-1 text-xs shadow">
              {role.is_active ? 'Active' : 'Inactive'}
            </Badge>
            <Badge variant={role.is_system_role ? 'destructive' : 'outline'} className="rounded-full px-3 py-1 text-xs shadow">
              {role.is_system_role ? 'System Role' : 'Custom Role'}
            </Badge>
            {!role.is_system_role && (
              <Button asChild className="rounded-full px-4 py-2 text-sm font-semibold shadow flex items-center gap-2 cursor-pointer hover:bg-primary/10 transition-colors">
                <Link href={route('admin.cms-roles.edit', role.id)} className="flex items-center gap-2 whitespace-nowrap">
                  <Edit className="h-4 w-4" />
                  <span>Edit Role</span>
                </Link>
              </Button>
            )}
          </div>
        </motion.div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Role Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* General Permissions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Shield className="h-5 w-5" />
                    General Permissions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {role.permissions && role.permissions.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {role.permissions.map((permission) => {
                        if (typeof permission === 'string') {
                          return (
                            <Badge key={permission} variant="outline" className="text-xs shadow">
                              {getPermissionLabel(permission) || prettifySlug(permission)}
                            </Badge>
                          );
                        } else if (permission && (permission.name || permission.slug)) {
                          const slug = permission.slug || permission.name;
                          return (
                            <Badge key={slug} variant="outline" className="text-xs shadow">
                              {getPermissionLabel(slug) || prettifySlug(slug)}
                            </Badge>
                          );
                        }
                        return null;
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No general permissions assigned</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Content Type Permissions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                <CardHeader>
                  <CardTitle className="text-lg">Content Type Permissions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {role.content_type_permissions && Object.keys(role.content_type_permissions).length > 0 ? (
                    Object.entries(role.content_type_permissions).map(([contentTypeId, actions], idx) => (
                      <motion.div
                        key={contentTypeId}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.05 * idx }}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-base">{getContentTypeName(contentTypeId)}</h4>
                            <Badge variant="outline" className="text-xs shadow">
                              {actions.length} permission{actions.length !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap gap-1 pl-4">
                            {actions.map((action) => (
                              <Badge key={contentTypeId + '-' + action} variant="secondary" className="text-xs capitalize shadow">
                                {action}
                              </Badge>
                            ))}
                          </div>
                          <Separator />
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No content type permissions assigned</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Assigned Users */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Users className="h-5 w-5" />
                    Assigned Users ({role.users.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {role.users.length > 0 ? (
                    <Table className="text-sm rounded shadow">
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Assigned On</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {role.users.map((user, idx) => (
                          <motion.tr
                            key={user.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: 0.05 * idx }}
                            className="hover:shadow-xl hover:bg-primary/10 hover:scale-[1.01] even:bg-muted/10 cursor-pointer transition-all group"
                          >
                            <TableCell className="font-medium">{user.name}</TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {formatDate(user.pivot_created_at)}
                            </TableCell>
                          </motion.tr>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-sm text-muted-foreground">No users assigned to this role</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Role Details */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
            >
              <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                <CardHeader>
                  <CardTitle className="text-lg">Role Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Created:</span>
                    </div>
                    <p className="text-base pl-6">{formatDate(role.created_at)}</p>
                    {role.created_by && (
                      <p className="text-xs text-muted-foreground pl-6">by {role.created_by}</p>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Last Updated:</span>
                    </div>
                    <p className="text-base pl-6">{formatDate(role.updated_at)}</p>
                    {role.updated_by && (
                      <p className="text-xs text-muted-foreground pl-6">by {role.updated_by}</p>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Type:</span>
                    </div>
                    <Badge
                      variant={role.is_system_role ? 'destructive' : 'outline'}
                      className="ml-6 text-xs shadow"
                    >
                      {role.is_system_role ? 'System Role' : 'Custom Role'}
                    </Badge>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Status:</span>
                    </div>
                    <Badge
                      variant={role.is_active ? 'default' : 'secondary'}
                      className="ml-6 text-xs shadow"
                    >
                      {role.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                <CardHeader>
                  <CardTitle className="text-lg">Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {!role.is_system_role && (
                    <div className="flex items-center gap-2">
                      <Button asChild className="rounded-full px-4 py-2 text-sm font-semibold shadow flex items-center gap-2 cursor-pointer hover:bg-primary/10 transition-colors">
                        <Link href={route('admin.cms-roles.edit', role.id)} className="flex items-center gap-2 whitespace-nowrap">
                          <Edit className="h-4 w-4" />
                          <span>Edit Role</span>
                        </Link>
                      </Button>
                      <Button variant="outline" asChild className="rounded-full px-4 py-2 text-sm font-semibold shadow flex items-center gap-2 cursor-pointer hover:bg-primary/10 transition-colors">
                        <Link href={route('admin.cms-roles.index')} className="flex items-center gap-2 whitespace-nowrap">
                          <ArrowLeft className="h-4 w-4" />
                          <span>Back to Roles</span>
                        </Link>
                      </Button>
                    </div>
                  )}
                  {role.is_system_role && (
                    <div className="flex items-center gap-2">
                      <Button variant="outline" asChild className="rounded-full px-4 py-2 text-sm font-semibold shadow flex items-center gap-2 cursor-pointer hover:bg-primary/10 transition-colors">
                        <Link href={route('admin.cms-roles.index')} className="flex items-center gap-2 whitespace-nowrap">
                          <ArrowLeft className="h-4 w-4" />
                          <span>Back to Roles</span>
                        </Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
