import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { User, Mail, MapPin, Shield, Trash2, UserX, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';
import { type BreadcrumbItem } from '@/types';

interface UserData {
  name: string;
  email: string;
  location?: string;
}

interface Props {
  user: UserData;
  auth: { user: any };
}

export default function UserAccountIndex({ user, auth }: Props) {
  const { t } = useTranslation();
  const [deactivateModal, setDeactivateModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);

  const { data: profileData, setData: setProfileData, put: updateProfile, processing: profileProcessing, errors: profileErrors } = useForm({
    name: user.name,
    email: user.email,
    location: user.location || '',
  });

  const { data: passwordData, setData: setPasswordData, put: updatePassword, processing: passwordProcessing, errors: passwordErrors, reset: resetPassword } = useForm({
    current_password: '',
    password: '',
    password_confirmation: '',
  });

  const { post: deactivateAccount, processing: deactivateProcessing } = useForm();
  const { post: deleteAccount, processing: deleteProcessing } = useForm();

  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('navigation.dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: 'Profile Settings', href: route('user-account.index') },
  ];

  const submitProfileForm = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile('/user/profile-information', {
      preserveScroll: true,
      onSuccess: () => {
        toast.success('Profile updated successfully');
      },
      onError: () => {
        toast.error('Failed to update profile');
      }
    });
  };

  const submitPasswordForm = (e: React.FormEvent) => {
    e.preventDefault();
    updatePassword('/user/password', {
      preserveScroll: true,
      onSuccess: () => {
        resetPassword();
        toast.success('Password updated successfully');
      },
      onError: () => {
        toast.error('Failed to update password');
      }
    });
  };

  const confirmDeactivateAccount = () => {
    setDeactivateModal(true);
  };

  const confirmDeleteAccount = () => {
    setDeleteModal(true);
  };

  const handleDeactivateAccount = () => {
    deactivateAccount(route('user.deactivate'), {
      preserveScroll: true,
      onSuccess: () => {
        setDeactivateModal(false);
        window.location.href = route('home');
      }
    });
  };

  const handleDeleteAccount = () => {
    deleteAccount(route('user.delete'), {
      preserveScroll: true,
      onSuccess: () => {
        setDeleteModal(false);
        window.location.href = route('home');
      }
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Profile Settings" />

      <div className="max-w-5xl mx-auto space-y-8">
        <h1 className="sr-only">Profile Settings</h1>

        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Basic Information
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Update your personal information and email address
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitProfileForm} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={profileData.name}
                    onChange={(e) => setProfileData('name', e.target.value)}
                    className="mt-1"
                    required
                  />
                  {profileErrors.name && (
                    <p className="text-sm text-red-600 mt-1">{profileErrors.name}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData('email', e.target.value)}
                    className="mt-1"
                    required
                  />
                  {profileErrors.email && (
                    <p className="text-sm text-red-600 mt-1">{profileErrors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="location">Location (Optional)</Label>
                <Input
                  id="location"
                  value={profileData.location}
                  onChange={(e) => setProfileData('location', e.target.value)}
                  placeholder="City, Country"
                  className="mt-1"
                />
                {profileErrors.location && (
                  <p className="text-sm text-red-600 mt-1">{profileErrors.location}</p>
                )}
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={profileProcessing}
                  className="flex items-center gap-2"
                >
                  <User className="h-4 w-4" />
                  {profileProcessing ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Password Update */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Password Security
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Update your password to keep your account secure
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitPasswordForm} className="space-y-6">
              <div>
                <Label htmlFor="current_password">Current Password</Label>
                <Input
                  id="current_password"
                  type="password"
                  value={passwordData.current_password}
                  onChange={(e) => setPasswordData('current_password', e.target.value)}
                  className="mt-1"
                  required
                />
                {passwordErrors.current_password && (
                  <p className="text-sm text-red-600 mt-1">{passwordErrors.current_password}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="password">New Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={passwordData.password}
                    onChange={(e) => setPasswordData('password', e.target.value)}
                    className="mt-1"
                    required
                  />
                  {passwordErrors.password && (
                    <p className="text-sm text-red-600 mt-1">{passwordErrors.password}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="password_confirmation">Confirm New Password</Label>
                  <Input
                    id="password_confirmation"
                    type="password"
                    value={passwordData.password_confirmation}
                    onChange={(e) => setPasswordData('password_confirmation', e.target.value)}
                    className="mt-1"
                    required
                  />
                  {passwordErrors.password_confirmation && (
                    <p className="text-sm text-red-600 mt-1">{passwordErrors.password_confirmation}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={passwordProcessing}
                  className="flex items-center gap-2"
                >
                  <Shield className="h-4 w-4" />
                  {passwordProcessing ? 'Updating...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600 dark:text-red-400">Danger Zone</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Irreversible and destructive actions
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-yellow-200 dark:border-yellow-800 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">Deactivate Account</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Temporarily disable your account. You can reactivate it later.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={confirmDeactivateAccount}
                className="border-yellow-300 text-yellow-700 hover:bg-yellow-100 dark:border-yellow-700 dark:text-yellow-400 dark:hover:bg-yellow-900/30"
              >
                <UserX className="h-4 w-4 mr-2" />
                Deactivate
              </Button>
            </div>

            <div className="flex items-center justify-between p-4 border border-red-200 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-900/20">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">Delete Account</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Permanently delete your account and all associated data. This cannot be undone.
                </p>
              </div>
              <Button
                variant="destructive"
                onClick={confirmDeleteAccount}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Deactivate Account Modal */}
        <Dialog open={deactivateModal} onOpenChange={setDeactivateModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserX className="h-5 w-5 text-yellow-600" />
                Deactivate Account
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to deactivate your account? You will be logged out and won't be able to access your account until it's reactivated.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeactivateModal(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeactivateAccount}
                disabled={deactivateProcessing}
              >
                Deactivate Account
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Account Modal */}
        <Dialog open={deleteModal} onOpenChange={setDeleteModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Delete Account
              </DialogTitle>
              <DialogDescription>
                Are you absolutely sure you want to delete your account? This action cannot be undone and will permanently remove all your data.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteModal(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteAccount}
                disabled={deleteProcessing}
              >
                Delete Account
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
