import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Plus, Edit, Trash2, Eye, Shield, Users } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { motion } from 'framer-motion';

interface CmsRoleData {
  id: number;
  name: string;
  description?: string;
  users_count: number;
  permissions_count: number;
  is_system_role: boolean;
  is_active: boolean;
  created_at: string;
  created_by?: string;
  updated_at: string;
  updated_by?: string;
}

interface Props {
  roles: CmsRoleData[];
}

export default function CmsRolesIndex({ roles }: Props) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredRoles, setFilteredRoles] = useState(roles);

  React.useEffect(() => {
    const filtered = roles.filter(role =>
      role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      role.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredRoles(filtered);
  }, [searchTerm, roles]);

  const handleDelete = (role: CmsRoleData) => {
    if (role.is_system_role) {
      alert('System roles cannot be deleted.');
      return;
    }

    router.delete(route('admin.cms-roles.destroy', role.id), {
      onBefore: () => confirm(`Are you sure you want to delete the role "${role.name}"?`),
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <AppLayout>
      <Head title="CMS Roles" />
      
      <div className="container mx-auto px-4 py-6">
        <div className="space-y-8 fade-in">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2"
          >
            <div>
              <h1 className="text-lg md:text-2xl font-bold flex items-center gap-2">
                <Shield className="h-6 w-6" />
                CMS Roles
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Manage user roles and permissions for your CMS
              </p>
            </div>
            <Button asChild className="rounded-full px-4 py-2 text-sm font-semibold shadow cursor-pointer hover:bg-primary/10 transition-colors">
              <Link href={route('admin.cms-roles.create')}>
                <Plus className="h-4 w-4 mr-2" />
                Create Role
              </Link>
            </Button>
          </motion.div>
          {/* Stats Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6"
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none cursor-pointer hover:shadow-2xl transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total Roles</p>
                    <p className="text-xl font-bold">{roles.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none cursor-pointer hover:shadow-2xl transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">System Roles</p>
                    <p className="text-xl font-bold">
                      {roles.filter(role => role.is_system_role).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none cursor-pointer hover:shadow-2xl transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-purple-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Active Roles</p>
                    <p className="text-xl font-bold">
                      {roles.filter(role => role.is_active).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          {/* Search */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <Card className="mb-6 bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <Input
                      placeholder="Search roles..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          {/* Roles Table */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardHeader>
                <CardTitle className="text-lg">All Roles ({filteredRoles.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {filteredRoles.length === 0 ? (
                  <div className="text-center py-8">
                    <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2">No roles found</h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm ? 'No roles match your search criteria.' : 'Get started by creating your first role.'}
                    </p>
                    {!searchTerm && (
                      <Button asChild>
                        <Link href={route('admin.cms-roles.create')}>
                          <Plus className="h-4 w-4 mr-2" />
                          Create Role
                        </Link>
                      </Button>
                    )}
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Users</TableHead>
                        <TableHead>Permissions</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRoles.map((role, idx) => (
                        <motion.tr
                          key={role.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: 0.05 * idx }}
                          className="hover:shadow-xl hover:bg-primary/10 hover:scale-[1.01] even:bg-muted/10 cursor-pointer transition-all group"
                        >
                          <TableCell>
                            <div className="font-medium">{role.name}</div>
                          </TableCell>
                          <TableCell>
                            <div className="max-w-xs truncate">
                              {role.description || '-'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {role.users_count} users
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {role.permissions_count} permissions
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={role.is_active ? 'default' : 'secondary'}>
                              {role.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={role.is_system_role ? 'destructive' : 'outline'}>
                              {role.is_system_role ? 'System' : 'Custom'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {formatDate(role.created_at)}
                              {role.created_by && (
                                <div className="text-xs text-muted-foreground">
                                  by {role.created_by}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="cursor-pointer hover:bg-primary/10 transition-colors"
                              >
                                <Link href={route('admin.cms-roles.show', role.id)}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="cursor-pointer hover:bg-primary/10 transition-colors"
                              >
                                <Link href={route('admin.cms-roles.edit', role.id)}>
                                  <Edit className="h-4 w-4" />
                                </Link>
                              </Button>
                              {!role.is_system_role && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="sm" className="cursor-pointer hover:bg-red-100 transition-colors">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Role</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete the role "{role.name}"? 
                                        This action cannot be undone and will remove the role from all assigned users.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDelete(role)}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
