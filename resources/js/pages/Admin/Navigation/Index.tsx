import { useForm, usePage } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';

interface Props {
    auth: { user: AuthUser };
}

export default function NavigationIndex({ auth }: Props) {
    const { menus } = usePage().props as any;
    const { data, setData, post } = useForm({ name: '' });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Navigation', href: route('admin.navigation.index') },
    ];

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/admin/navigation');
    }
    console.log('Menus:', menus);

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title="Navigation Management" />
            <div>
                <h1>Navigation Menus</h1>
                <form onSubmit={handleSubmit}>
                    <input placeholder="Menu Name" value={data.name} onChange={e => setData('name', e.target.value)} />
                    <button type="submit">Add Menu</button>
                </form>
                <ul>
                    {menus.map((menu: any) => (
                        <li key={menu.id}>
                            {menu.name}
                            <ul>
                                {menu.items.map((item: any) => (
                                    <li key={item.id}>{item.label} ({item.url})</li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ul>
            </div>
        </AppLayout>
    );
}
