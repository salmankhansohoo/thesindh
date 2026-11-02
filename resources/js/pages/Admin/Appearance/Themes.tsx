import { Head, useForm, usePage } from '@inertiajs/react';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';
import AppLayout from '@/layouts/app-layout';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Themes',
        href: '/admin/appearance/themes',
    },
];

type Theme = {
    id: number;
    name: string;
    active: boolean;
};

export default function Themes() {
    const { t } = useTranslation();
    const { confirm: confirmDialog } = useConfirmDialog();
    const { themes = [] } = usePage().props as { themes: Theme[] };
    const [editing, setEditing] = useState<Theme | null>(null);

    const { data, setData, post, put, delete: destroy, reset, processing, errors } = useForm({
        name: '',
        active: false,
    });

    function handleEdit(theme: Theme) {
        setEditing(theme);
        setData({
            name: theme.name,
            active: theme.active,
        });
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (editing) {
            put(`/admin/themes/${editing.id}`, {
                onSuccess: () => {
                    setEditing(null);
                    reset();
                },
            });
        } else {
            post('/admin/themes', {
                onSuccess: () => reset(),
            });
        }
    }

    async function handleDelete(theme: Theme) {
        if (await confirmDialog({ description: t('admin.dialogs.delete_theme', 'Delete this theme?'), destructive: true })) {
            destroy(`/admin/themes/${theme.id}`);
        }
    }

    function handleActivate(theme: Theme) {
        put(`/admin/themes/${theme.id}`, {
            data: { ...theme, active: true },
        });
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Themes" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="space-y-6 max-w-2xl">
                    <HeadingSmall title="Themes" description="Manage and customize your site's themes." />
                    <form onSubmit={handleSubmit} className="space-y-4 border p-4 rounded">
                        <div>
                            <label className="block font-medium">Theme Name</label>
                            <Input
                                value={data.name}
                                onChange={e => setData('name', e.target.value)}
                                required
                            />
                            {errors.name && <div className="text-red-500 text-xs">{errors.name}</div>}
                        </div>
                        <div>
                            <button type="submit" className="btn btn-primary" disabled={processing}>
                                {editing ? 'Update Theme' : 'Create Theme'}
                            </button>
                            {editing && (
                                <button
                                    type="button"
                                    className="btn btn-secondary ml-2"
                                    onClick={() => {
                                        setEditing(null);
                                        reset();
                                    }}
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                    <div>
                        <h2 className="font-semibold mb-2">All Themes</h2>
                        <table className="w-full text-sm border">
                            <thead>
                                <tr>
                                    <th className="border px-2 py-1">Name</th>
                                    <th className="border px-2 py-1">Active</th>
                                    <th className="border px-2 py-1">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {themes.map(theme => (
                                    <tr key={theme.id}>
                                        <td className="border px-2 py-1">{theme.name}</td>
                                        <td className="border px-2 py-1">{theme.active ? 'Yes' : ''}</td>
                                        <td className="border px-2 py-1">
                                            {!theme.active && (
                                                <button className="btn btn-xs btn-success" onClick={() => handleActivate(theme)}>
                                                    Activate
                                                </button>
                                            )}
                                            <button className="btn btn-xs ml-2" onClick={() => handleEdit(theme)}>
                                                Edit
                                            </button>
                                            <button className="btn btn-xs btn-danger ml-2" onClick={() => handleDelete(theme)}>
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
