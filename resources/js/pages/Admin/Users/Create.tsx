import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Save, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { motion } from 'framer-motion';
import ProfileImageCard from '@/components/ui/ProfileImageCard';

interface Props {
  auth: { user: AuthUser };
}

const breadcrumbs: BreadcrumbItem[] = [
  { title: 'Dashboard', href: route('admin.dashboard') },
  { title: 'Users', href: route('admin.users.index') },
  { title: 'Create User', href: '' },
];

export default function UsersCreate({ auth }: Props) {
  const { data, setData, post, processing, errors } = useForm({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    password_confirmation: '',
    profile_image: null as File | null,
  });
  const [profilePreview, setProfilePreview] = useState<string | null>(null);

  const handleProfileImageChange = (file: File | null) => {
    setData('profile_image', file);
    if (file) {
      const reader = new FileReader();
      reader.onload = e => setProfilePreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setProfilePreview(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Use FormData for file upload
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        formData.append(key, value as any);
      }
    });
    router.post(route('admin.users.store'), formData, {
      forceFormData: true,
      onSuccess: () => {
        toast.success('User created successfully');
        router.get(route('admin.users.index'));
      },
      onError: () => {
        toast.error('Failed to create user. Please check the form for errors.');
      },
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Create User" />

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
            onClick={() => router.get(route('admin.users.index'))}
            className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Users
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Create User</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Add a new user to the system
            </p>
          </div>
        </motion.div>

        {/* Profile + Form layout */}
        <div className="flex flex-col md:flex-row md:items-start gap-6">
          <ProfileImageCard
            value={profilePreview || undefined}
            onChange={handleProfileImageChange}
            disabled={processing}
            label="Profile Picture"
          />
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex-1 max-w-2xl"
          >
            <Card className="border-none shadow-xl bg-white/80 dark:bg-neutral-900/80 rounded-2xl">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center space-x-2 text-lg">
                  <UserIcon className="h-5 w-5" />
                  <span>User Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Remove old ProfileImageUpload and error */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="first_name" className="text-xs font-semibold">First Name *</Label>
                      <Input
                        id="first_name"
                        value={data.first_name}
                        onChange={(e) => setData('first_name', e.target.value)}
                        placeholder="Enter user's first name"
                        className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                          errors.first_name ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                        }`}
                      />
                      {errors.first_name && (
                        <p className="text-xs text-destructive">{errors.first_name}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="last_name" className="text-xs font-semibold">Last Name *</Label>
                      <Input
                        id="last_name"
                        value={data.last_name}
                        onChange={(e) => setData('last_name', e.target.value)}
                        placeholder="Enter user's last name"
                        className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                          errors.last_name ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                        }`}
                      />
                      {errors.last_name && (
                        <p className="text-xs text-destructive">{errors.last_name}</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-xs font-semibold">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={data.email}
                      onChange={(e) => setData('email', e.target.value)}
                      placeholder="Enter email address"
                      className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                        errors.email ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                      }`}
                    />
                    {errors.email && (
                      <p className="text-xs text-destructive">{errors.email}</p>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold">Password</h3>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-xs font-semibold">Password *</Label>
                      <Input
                        id="password"
                        type="password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Enter password"
                        className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                          errors.password ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                        }`}
                      />
                      {errors.password && (
                        <p className="text-xs text-destructive">{errors.password}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password_confirmation" className="text-xs font-semibold">Confirm Password *</Label>
                      <Input
                        id="password_confirmation"
                        type="password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        placeholder="Confirm password"
                        className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                          errors.password_confirmation ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                        }`}
                      />
                      {errors.password_confirmation && (
                        <p className="text-xs text-destructive">{errors.password_confirmation}</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end space-x-2 pt-4 border-t border-muted-foreground/10">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.get(route('admin.users.index'))}
                      className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={processing}
                      className="rounded-full shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {processing ? 'Creating...' : 'Create User'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
