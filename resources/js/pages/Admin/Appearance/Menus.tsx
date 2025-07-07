import { Head, useForm, usePage } from '@inertiajs/react';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';
import AppLayout from '@/layouts/app-layout';
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import AlertMenuSelect from './partials/AlertMenuSelect';
import AddMenuItems from './partials/AddMenuItems';
import MenuStructure from './partials/MenuStructure';
import MenuDialog from './partials/MenuDialog';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Menus',
        href: '/admin/appearance/menus',
    },
];

type MenuItem = { id: number; label: string; url: string; order: number; parent_id?: number | null };
type Menu = {
    id: number;
    name: string;
    slug: string;
    type: string;
    default: boolean;
    items: MenuItem[];
};

// Add types for Page, Post, and Category
type PageItem = { id: number; title: string; slug: string };
type PostItem = { id: number; title: string; slug: string };
type CategoryItem = { id: number; name: string; slug: string };

function slugify(str: string) {
    return str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-+/g, '-');
}

export default function Menus() {
    const page = usePage();
    const menus: Menu[] = (page.props.menus as Menu[]) || [];
    const contentTypes = (page.props.contentTypes as any[]) || [];
    const categories: CategoryItem[] = (page.props.categories as CategoryItem[]) || [];
    console.log('Content Types:', contentTypes);

    const [editing, setEditing] = useState<Menu | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    console.log('Menus:', menus);

    // Find menu from URL, or default menu, or first menu
    const urlParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const menuSlugFromUrl = urlParams.get('menu');
    const defaultMenu = menus.find(m => m.default);
    const initialMenu =
        menuSlugFromUrl
            ? menus.find(m => m.slug === menuSlugFromUrl)
            : defaultMenu
                ? defaultMenu
                : menus.length > 0
                    ? menus[0]
                    : null;
    const [selectedMenuId, setSelectedMenuId] = useState<number | null>(
        initialMenu ? initialMenu.id : null
    );

    useEffect(() => {
        const selectedMenu = menus.find(m => m.id === selectedMenuId);
        if (selectedMenu) {
            const params = new URLSearchParams(window.location.search);
            params.set('menu', selectedMenu.slug);
            window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
        }
    }, [selectedMenuId, menus]);

    const selectedMenu = menus.find(m => m.id === selectedMenuId) || null;

    const { data, setData, post, put, reset, processing, errors } = useForm({
        name: '',
        type: 'navigation',
        default: false,
    });

    function handleEdit(menu: Menu) {
        setEditing(menu);
        setData({
            name: menu.name,
            type: menu.type,
            default: menu.default,
        });
        setDialogOpen(true);
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const baseSlug = slugify(data.name);
        let slug = baseSlug;
        let i = 1;
        while (menus.some(m => m.slug === slug && (!editing || m.id !== editing.id))) {
            slug = `${baseSlug}-${i++}`;
        }
        const payload = { ...data, slug };
        if (editing) {
            put(`/admin/navigation/${editing.id}`, {
                data: payload,
                onSuccess: () => {
                    setEditing(null);
                    reset();
                    setDialogOpen(false);
                },
            });
        } else {
            post('/admin/navigation', {
                data: payload,
                onSuccess: () => {
                    reset();
                    setDialogOpen(false);
                },
            });
        }
    }

    function handleMenuSelectValue(value: string) {
        const menu = menus.find(m => String(m.id) === value);
        setSelectedMenuId(menu ? menu.id : null);
    }

    function handleCreateMenu() {
        setEditing(null);
        reset();
        setDialogOpen(true);
    }

    const customLinks: { id: number; title: string }[] = [];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Menus" />
            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="space-y-6 w-full">
                    <div className="flex items-center justify-between mb-4">
                        <HeadingSmall title="Menus" description="Manage navigation and footer menus for your site." />
                    </div>
                    <AlertMenuSelect
                        menus={menus}
                        selectedMenuId={selectedMenuId}
                        onSelect={handleMenuSelectValue}
                        onCreateMenu={handleCreateMenu}
                    />
                    <MenuDialog
                        open={dialogOpen}
                        setOpen={setDialogOpen}
                        editing={editing}
                        menus={menus}
                        setEditing={setEditing}
                        selectedMenu={selectedMenu}
                    />
                    <div className="flex flex-col md:flex-row gap-6 w-full">
                        <div className="w-full md:w-[30%] max-w-xs">
                            <div className="bg-white dark:bg-muted rounded-md shadow border border-gray-200 dark:border-neutral-700 p-2 h-full sticky top-4">
                                <div className="mb-2 sticky top-0 z-10 bg-white dark:bg-muted pt-1 pb-1 -mx-2 px-2 rounded-t-md border-b border-gray-100 dark:border-neutral-800">
                                    <h2 className="text-base font-semibold tracking-tight">Add Menu Items</h2>
                                </div>
                                <AddMenuItems
                                    contentTypes={contentTypes}
                                    customLinks={customLinks}
                                    categories={categories}
                                    selectedMenu={selectedMenu}
                                />
                            </div>
                        </div>
                        <div className="w-full md:w-[70%]">
                            <div className="bg-white dark:bg-muted rounded-md shadow border border-gray-200 dark:border-neutral-700 p-2 h-full">
                                <MenuStructure selectedMenu={selectedMenu} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
