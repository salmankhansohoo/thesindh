import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useForm } from '@inertiajs/react';
import { useEffect, lazy, Suspense, useState } from 'react';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';

const IconPicker = lazy(() => import('@/components/ui/icon-picker').then((m) => ({ default: m.IconPicker })));

type Menu = {
    id: number;
    name: string;
    slug: string;
    type: string;
    default: boolean;
    description?: string;
    icon?: string;
    position?: string;
    is_active?: boolean;
    is_custom?: boolean;
    is_default?: boolean;
    is_primary?: boolean;
};

type MenuDialogProps = {
    open: boolean;
    setOpen: (open: boolean) => void;
    editing: Menu | null;
    menus: Menu[];
    setEditing: (menu: Menu | null) => void;
};

function slugify(str: string) {
    return str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-+/g, '-');
}

const positions = [
    { value: 'header', label: 'Header' },
    { value: 'footer', label: 'Footer' },
];

export default function MenuDialog({
    open,
    setOpen,
    editing,
    menus,
    setEditing,
}: MenuDialogProps) {
    const { data, setData, post, put, reset, processing, errors } = useForm({
        name: editing?.name || '',
        type: editing?.type || 'navigation',
        default: editing?.default || false,
        description: editing?.description || '',
        icon: editing?.icon || '',
        position: editing?.position || 'header',
        is_active: editing?.is_active ?? true,
        is_custom: editing?.is_custom ?? false,
        is_primary: editing?.is_primary ?? false,
    });
    const [selectedIcon, setSelectedIcon] = useState<string | null>("Home");

    useEffect(() => {
        if (editing) {
            setData({
                name: editing.name,
                type: editing.type,
                default: editing.default,
                description: editing.description || '',
                icon: editing.icon || '',
                position: editing.position || 'header',
                is_active: editing.is_active ?? true,
                is_custom: editing.is_custom ?? false,
                is_primary: editing.is_primary ?? false,
            });
        } else {
            setData({
                name: '',
                type: 'navigation',
                default: false,
                description: '',
                icon: '',
                position: 'header',
                is_active: true,
                is_custom: false,
                is_primary: false,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editing]);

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
            put(route('admin.menus.update', { menu: editing.id }), {
                data: payload,
                onSuccess: () => {
                    setEditing(null);
                    reset();
                    setOpen(false);
                },
            });
        } else {
            post(route('admin.menus.store'), {
                data: payload,
                onSuccess: () => {
                    reset();
                    setOpen(false);
                },
            });
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editing ? 'Edit Menu' : 'Create Menu'}</DialogTitle>
                    <DialogClose />
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium">
                                Name
                            </label>
                            <Input
                                id="name"
                                value={data.name}
                                onChange={e => setData('name', e.target.value)}
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <label htmlFor="type" className="block text-sm font-medium">
                                Type
                            </label>
                            <Input
                                id="type"
                                value={data.type}
                                onChange={e => setData('type', e.target.value)}
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <label htmlFor="description" className="block text-sm font-medium">
                                Description
                            </label>
                            <Input
                                id="description"
                                value={data.description}
                                onChange={e => setData('description', e.target.value)}
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <label htmlFor="icon" className="block text-sm font-medium">
                                Icon
                            </label>
                            <Suspense fallback={<div>Loading icons...</div>}>
                                <IconPicker
                                    value={selectedIcon}
                                    onChange={setSelectedIcon}
                                    placeholder="Select an icon..."
                                    allowClear
                                />
                                {selectedIcon && <p className="text-xs text-muted-foreground mt-1">Selected: {selectedIcon}</p>}
                            </Suspense>
                        </div>
                        <div>
                            <label htmlFor="position" className="block text-sm font-medium">
                                Position
                            </label>
                            <Select
                                value={data.position}
                                onValueChange={val => setData('position', val)}
                            >
                                <SelectTrigger className="mt-1">
                                    <SelectValue placeholder="Select position" />
                                </SelectTrigger>
                                <SelectContent>
                                    {positions.map(pos => (
                                        <SelectItem key={pos.value} value={pos.value}>
                                            {pos.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-wrap gap-4">
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={!!data.is_active}
                                    onChange={e => setData('is_active', e.target.checked)}
                                />
                                Active
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={!!data.is_custom}
                                    onChange={e => setData('is_custom', e.target.checked)}
                                />
                                Custom
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={!!data.is_primary}
                                    onChange={e => setData('is_primary', e.target.checked)}
                                />
                                Primary
                            </label>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={!!data.default}
                                    onChange={e => setData('default', e.target.checked)}
                                />
                                Default
                            </label>
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end space-x-2">
                        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {editing ? 'Save Changes' : 'Create Menu'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
