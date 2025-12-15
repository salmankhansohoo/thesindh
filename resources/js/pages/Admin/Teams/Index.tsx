import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Edit, Trash2, Users, Eye, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { motion } from 'framer-motion';

interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
}

interface Team {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  owner: User;
  is_active: boolean;
  members_count?: number;
  settings: {
    allow_member_invite: boolean;
    require_approval: boolean;
    max_members: number | null;
  };
  created_at: string;
  updated_at: string;
}

interface Props {
  teams: {
    data: Team[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  auth: { user: AuthUser };
}

export default function TeamsIndex({ teams, auth }: Props) {
  const { t } = useTranslation();
  
  const breadcrumbs: BreadcrumbItem[] = [
    { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
    { title: t('teams', 'Teams'), href: route('admin.teams.index') },
  ];

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; team: Team | null }>({
    open: false,
    team: null,
  });

  const handleDelete = (team: Team) => {
    setDeleteDialog({ open: true, team });
  };

  const confirmDelete = () => {
    if (!deleteDialog.team) return;

    router.delete(route('admin.teams.destroy', deleteDialog.team.id), {
      onSuccess: () => {
        toast.success('Team deleted successfully');
        setDeleteDialog({ open: false, team: null });
      },
      onError: (errors) => {
        toast.error(errors.message || 'Failed to delete team');
      },
    });
  };

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title={t('teams_management', 'Teams Management')} />

      <motion.div 
        className="w-full mx-auto space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <motion.div 
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('teams', 'Teams')}</h1>
            <p className="text-xs text-muted-foreground">
              {t('manage_teams_description', 'Manage teams and their members')}
            </p>
          </div>
          <Link href={route('admin.teams.create')} className="cursor-pointer">
            <Button className="rounded-full shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
              <Users className="h-4 w-4 mr-2" />
              {t('create_team', 'Create Team')}
            </Button>
          </Link>
        </motion.div>

        {/* Teams Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {teams.data.map((team, index) => (
            <motion.div
              key={team.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -2 }}
            >
              <Card className="relative transition-all duration-300 ease-in-out hover:shadow-xl cursor-pointer bg-white/90 dark:bg-neutral-900/90 rounded-2xl shadow-md border-none">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge
                        variant={team.is_active ? "default" : "secondary"}
                        className="rounded-full text-xs shadow-sm"
                      >
                        {team.name}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Link href={route('admin.teams.show', team.id)} className="cursor-pointer">
                        <Button variant="ghost" size="sm" className="rounded-full hover:bg-primary/10 transition-colors">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={route('admin.teams.edit', team.id)} className="cursor-pointer">
                        <Button variant="ghost" size="sm" className="rounded-full hover:bg-primary/10 transition-colors">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(team)}
                        className="text-destructive hover:text-destructive hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="text-lg">{team.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    {team.description || t('no_description_provided', 'No description provided')}
                  </p>

                  {/* Team Owner */}
                  <div className="flex items-center space-x-2">
                    <Avatar className="h-6 w-6 shadow-sm">
                      <AvatarImage src={team.owner.avatar} alt={team.owner.name} />
                      <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                        {team.owner.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-xs font-medium">{t('owner', 'Owner')}: {team.owner.name}</p>
                      <p className="text-xs text-muted-foreground">{team.owner.email}</p>
                    </div>
                  </div>

                  {/* Team Stats */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <Users className="h-4 w-4" />
                      <span>{team.members_count || 0} {t('members', 'members')}</span>
                    </div>
                    {team.settings.max_members && (
                      <span>{t('max', 'Max')}: {team.settings.max_members}</span>
                    )}
                  </div>

                  {/* Team Settings */}
                  <div className="flex flex-wrap gap-1">
                    {team.settings.allow_member_invite && (
                      <Badge variant="outline" className="text-xs rounded-full shadow-sm">
                        {t('member_invites', 'Member Invites')}
                      </Badge>
                    )}
                    {team.settings.require_approval && (
                      <Badge variant="outline" className="text-xs rounded-full shadow-sm">
                        {t('requires_approval', 'Requires Approval')}
                      </Badge>
                    )}
                    {!team.is_active && (
                      <Badge variant="destructive" className="text-xs rounded-full shadow-sm">
                        {t('inactive', 'Inactive')}
                      </Badge>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="pt-2 border-t border-muted-foreground/10">
                    <Link href={route('admin.teams.show', team.id)} className="cursor-pointer">
                      <Button variant="outline" size="sm" className="w-full rounded-full shadow-sm hover:shadow-md transition-shadow">
                        <UserPlus className="h-4 w-4 mr-2" />
                        {t('manage_members', 'Manage Members')}
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Empty State */}
        {teams.data.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('no_teams_found', 'No teams found')}</h3>
                <p className="text-muted-foreground text-center mb-4 text-sm">
                  {t('get_started_teams', 'Get started by creating your first team')}
                </p>
                <Link href={route('admin.teams.create')} className="cursor-pointer">
                  <Button className="rounded-full shadow-lg hover:shadow-xl transition-shadow">{t('create_team', 'Create Team')}</Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Pagination */}
        {teams.last_page > 1 && (
          <motion.div 
            className="flex items-center justify-center space-x-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Button
              variant="outline"
              disabled={teams.current_page === 1}
              onClick={() => router.get(route('admin.teams.index', { page: teams.current_page - 1 }))}
              className="rounded-full"
            >
              {t('previous', 'Previous')}
            </Button>
            <span className="text-sm text-muted-foreground">
              {t('page_x_of_y', 'Page {{current}} of {{total}}', { current: teams.current_page.toString(), total: teams.last_page.toString() })}
            </span>
            <Button
              variant="outline"
              disabled={teams.current_page === teams.last_page}
              onClick={() => router.get(route('admin.teams.index', { page: teams.current_page + 1 }))}
              className="rounded-full"
            >
              {t('next', 'Next')}
            </Button>
          </motion.div>
        )}
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, team: null })}>
        <DialogContent className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm rounded-2xl shadow-2xl border-none">
          <DialogHeader>
            <DialogTitle className="text-lg">{t('delete_team', 'Delete Team')}</DialogTitle>
            <DialogDescription className="text-sm">
              {t('delete_team_confirmation', 'Are you sure you want to delete the team "{{teamName}}"? This action cannot be undone and will remove all team members.', { teamName: deleteDialog.team?.name || 'Unknown Team' })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, team: null })}
              className="rounded-full"
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              className="rounded-full shadow-lg"
            >
              {t('delete', 'Delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
