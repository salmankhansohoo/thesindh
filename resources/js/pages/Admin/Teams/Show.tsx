import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';
import { useConfirmDialog } from '@/components/confirm-dialog';

interface User {
    id: number;
    name: string;
    email: string;
}

interface Team {
    id: number;
    name: string;
    description?: string;
    created_at: string;
    updated_at: string;
    users?: User[];
    users_count?: number;
}

interface Props {
    team: Team;
    auth: { user: AuthUser };
}

export default function Show({ team, auth }: Props) {
    const { confirm: confirmDialog } = useConfirmDialog();
    const { t } = useTranslation();
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('teams', 'Teams'), href: route('admin.teams.index') },
        { title: team.name, href: route('admin.teams.show', team.id) },
    ];
    const handleDelete = async () => {
        if (await confirmDialog({ description: t('are_you_sure_delete_team', 'Are you sure you want to delete this team?'), destructive: true })) {
            router.delete(route('admin.teams.destroy', team.id));
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('team_details_title', `Team: ${team.name}`)} />

            <div className="w-full">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="font-semibold text-xl text-gray-800 dark:text-gray-100 leading-tight">
                        {t('team_details', 'Team Details')}: {team.name}
                    </h2>
                    <div className="flex gap-2">
                        <Link
                            href={route('admin.teams.edit', team.id)}
                            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                        >
                            {t('edit_team', 'Edit Team')}
                        </Link>
                        <Link
                            href={route('admin.teams.index')}
                            className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded"
                        >
                            {t('back_to_teams', 'Back to Teams')}
                        </Link>
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-800 overflow-hidden shadow-sm sm:rounded-lg">
                    <div className="p-6 text-gray-900 dark:text-gray-100">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Team Information */}
                            <div>
                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('team_information', 'Team Information')}</h3>

                                <div className="space-y-3">
                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('name', 'Name')}</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">{team.name}</dd>
                                    </div>

                                    {team.description && (
                                        <div>
                                            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('description', 'Description')}</dt>
                                            <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">{team.description}</dd>
                                        </div>
                                    )}

                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('created', 'Created')}</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                                            {new Date(team.created_at).toLocaleDateString()}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('last_updated', 'Last Updated')}</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                                            {new Date(team.updated_at).toLocaleDateString()}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('members_count', 'Members Count')}</dt>
                                        <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">
                                            {team.users_count || team.users?.length || 0}
                                        </dd>
                                    </div>
                                </div>
                            </div>

                            {/* Team Members */}
                            <div>
                                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('team_members', 'Team Members')}</h3>

                                {team.users && team.users.length > 0 ? (
                                    <div className="space-y-2">
                                        {team.users.map((user) => (
                                            <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user.name}</p>
                                                    <p className="text-sm text-gray-500 dark:text-gray-300">{user.email}</p>
                                                </div>
                                                <Link
                                                    href={route('admin.users.show', user.id)}
                                                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm"
                                                >
                                                    {t('view_user', 'View User')}
                                                </Link>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500 dark:text-gray-300">{t('no_team_members', 'No members in this team yet.')}</p>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                            <div className="flex justify-end space-x-3">
                                <button
                                    onClick={handleDelete}
                                    className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
                                >
                                    {t('delete_team', 'Delete Team')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
