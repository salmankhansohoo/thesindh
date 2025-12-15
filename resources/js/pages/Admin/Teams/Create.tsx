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
import { ArrowLeft, Save, Users } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';

interface User {
  id: number;
  name: string;
  email: string;
}

interface Props {
  users: User[];
  auth: { user: AuthUser };
}

export default function TeamsCreate({ users, auth }: Props) {
  const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Teams', href: route('admin.teams.index') },
    { title: 'Create Team', href: route('admin.teams.create') },
  ];
  const { data, setData, post, processing, errors, reset } = useForm({
    name: '',
    description: '',
    owner_id: '',
    is_active: true,
    settings: {
      allow_member_invite: true,
      require_approval: false,
      max_members: null,
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    post(route('admin.teams.store'), {
      onSuccess: () => {
        toast.success('Team created successfully');
        reset();
      },
      onError: () => {
        toast.error('Failed to create team');
      },
    });
  };

  const updateSetting = (key: string, value: boolean | number | null | string) => {
    setData('settings', {
      ...data.settings,
      [key]: value,
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Create Team" />

      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => router.get(route('admin.teams.index'))}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Teams
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Create Team</h1>
            <p className="text-muted-foreground">
              Create a new team to organize users and permissions
            </p>
          </div>
        </div>

        <div className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>Team Information</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="Enter team name"
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    A unique name for the team
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Describe the purpose of this team"
                    rows={3}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">{errors.description}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="owner_id">Team Owner *</Label>
                  <Select
                    value={data.owner_id}
                    onValueChange={(value) => setData('owner_id', value)}
                  >
                    <SelectTrigger className={errors.owner_id ? 'border-destructive' : ''}>
                      <SelectValue placeholder="Select team owner" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id.toString()}>
                          {user.name} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.owner_id && (
                    <p className="text-sm text-destructive">{errors.owner_id}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    The user who will own and manage this team
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Team Settings</h3>

                  <div className="space-y-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_active"
                        checked={data.is_active}
                        onCheckedChange={(checked) => setData('is_active', checked as boolean)}
                      />
                      <Label htmlFor="is_active">Active</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="allow_member_invite"
                        checked={data.settings.allow_member_invite}
                        onCheckedChange={(checked) => updateSetting('allow_member_invite', checked)}
                      />
                      <Label htmlFor="allow_member_invite">Allow members to invite others</Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="require_approval"
                        checked={data.settings.require_approval}
                        onCheckedChange={(checked) => updateSetting('require_approval', checked)}
                      />
                      <Label htmlFor="require_approval">Require approval for new members</Label>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="max_members">Maximum Members (Optional)</Label>
                      <Input
                        id="max_members"
                        type="number"
                        value={data.settings.max_members || ''}
                        onChange={(e) => updateSetting('max_members', e.target.value ? parseInt(e.target.value) : null)}
                        placeholder="Unlimited"
                        min="1"
                      />
                      <p className="text-xs text-muted-foreground">
                        Leave empty for unlimited members
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end space-x-2 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.get(route('admin.teams.index'))}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={processing}>
                    <Save className="h-4 w-4 mr-2" />
                    {processing ? 'Creating...' : 'Create Team'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
