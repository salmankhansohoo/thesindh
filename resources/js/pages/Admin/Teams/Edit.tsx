import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';

interface Team {
    id: number;
    name: string;
    description?: string;
    created_at: string;
    updated_at: string;
}

interface Props {
    team: Team;
    auth: { user: AuthUser };
}

export default function Edit({ team, auth }: Props) {
    const { t } = useTranslation();
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('teams', 'Teams'), href: route('admin.teams.index') },
        { title: team.name, href: route('admin.teams.show', team.id) },
        { title: t('edit', 'Edit'), href: route('admin.teams.edit', team.id) },
    ];
    const { data, setData, put, processing, errors } = useForm({
        name: team.name,
        description: team.description || '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put(route('admin.teams.update', team.id));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={`Edit Team: ${team.name}`} />

            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Edit Team</h1>
                        <p className="text-muted-foreground">
                            Update team information
                        </p>
                    </div>
                    <Link href={route('admin.teams.index')}>
                        <Button variant="outline">Back to Teams</Button>
                    </Link>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Team Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-4">
                            <div>
                                <Label htmlFor="name">Team Name</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    name="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                />
                                {errors.name && (
                                    <p className="text-sm text-red-600 mt-1">{errors.name}</p>
                                )}
                            </div>

                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    name="description"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    rows={3}
                                />
                                {errors.description && (
                                    <p className="text-sm text-red-600 mt-1">{errors.description}</p>
                                )}
                            </div>

                            <div className="flex justify-end space-x-2">
                                <Link href={route('admin.teams.show', team.id)}>
                                    <Button type="button" variant="outline">
                                        View Team
                                    </Button>
                                </Link>
                                <Button type="submit" disabled={processing}>
                                    Update Team
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
