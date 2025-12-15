import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, Save, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { motion } from 'framer-motion';
import ProfileImageCard from '@/components/ui/ProfileImageCard';

interface User {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    email_verified_at: string | null;
    avatar?: string;
    created_at: string;
    updated_at: string;
}

interface Props {
    user: User;
    auth: { user: AuthUser };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Users', href: route('admin.users.index') },
    { title: 'Edit User', href: '' },
];

export default function UsersEdit({ user, auth }: Props) {
    const { data, setData, put, processing, errors } = useForm({
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        password: '',
        password_confirmation: '',
        profile_image: null as File | null,
    });
    const [profilePreview, setProfilePreview] = useState<string | null>(user.avatar || null);

    const handleProfileImageChange = (file: File | null) => {
        setData('profile_image', file);
        if (file) {
            const reader = new FileReader();
            reader.onload = e => setProfilePreview(e.target?.result as string);
            reader.readAsDataURL(file);
        } else {
            setProfilePreview(user.avatar || null);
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
        router.post(route('admin.users.update', user.id), formData, {
            forceFormData: true,
            onSuccess: () => {
                toast.success('User updated successfully');
            },
            onError: () => {
                toast.error('Failed to update user');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={`Edit User: ${user.first_name} ${user.last_name}`} />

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
                    <div className="flex items-center space-x-4">
                        <Avatar className="h-12 w-12 shadow-lg">
                            <AvatarImage src={profilePreview || undefined} alt={`${user.first_name} ${user.last_name}`} />
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                {(user.first_name[0] + (user.last_name[0] || '')).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">Edit User</h1>
                            <p className="text-xs text-muted-foreground mt-1">
                                Update user information and credentials
                            </p>
                        </div>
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
                                        <h3 className="text-sm font-semibold">Change Password</h3>
                                        <p className="text-xs text-muted-foreground">
                                            Leave password fields empty to keep the current password
                                        </p>

                                        <div className="space-y-2">
                                            <Label htmlFor="password" className="text-xs font-semibold">New Password</Label>
                                            <Input
                                                id="password"
                                                type="password"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                placeholder="Enter new password"
                                                className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                                                    errors.password ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                                                }`}
                                            />
                                            {errors.password && (
                                                <p className="text-xs text-destructive">{errors.password}</p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="password_confirmation" className="text-xs font-semibold">Confirm New Password</Label>
                                            <Input
                                                id="password_confirmation"
                                                type="password"
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                placeholder="Confirm new password"
                                                className={`text-xs rounded-xl shadow-sm transition-all duration-200 ${
                                                    errors.password_confirmation ? 'border-destructive focus:ring-destructive' : 'focus:ring-primary'
                                                }`}
                                            />
                                            {errors.password_confirmation && (
                                                <p className="text-xs text-destructive">{errors.password_confirmation}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-4 border-t border-muted-foreground/10">
                                        <h3 className="text-sm font-semibold">Account Information</h3>

                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div>
                                                <Label className="text-xs font-semibold">Email Verified</Label>
                                                <p className="text-xs text-muted-foreground">
                                                    {user.email_verified_at
                                                        ? new Date(user.email_verified_at).toLocaleDateString()
                                                        : 'Not verified'
                                                    }
                                                </p>
                                            </div>

                                            <div>
                                                <Label className="text-xs font-semibold">Created</Label>
                                                <p className="text-xs text-muted-foreground">{new Date(user.created_at).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center justify-end space-x-2 pt-4 border-t border-muted-foreground/10">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => router.get(route('admin.users.show', user.id))}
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
                                            {processing ? 'Updating...' : 'Update User'}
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
