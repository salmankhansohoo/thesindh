import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Loader2,
    Search,
    Upload,
    FolderInput,
    FileIcon,
    ChevronLeft,
    ChevronRight,
    ImageIcon,
    Folder,
    ChevronDown,
    ChevronRight as ChevronRightIcon,
    Library,
    FolderPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { cn } from '@/lib/utils';

export interface MediaLibraryItem {
    id: number;
    name: string;
    original_name: string;
    url: string;
    mime_type: string;
    size: number;
    alt?: string;
}

export interface MediaFolder {
    id: number;
    name: string;
    slug?: string;
    parent_id: number | null;
    media_count?: number;
}

interface MediaLibraryModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Called when user confirms a file (insert into editor, etc.) */
    onSelect: (item: MediaLibraryItem) => void;
}

type FolderTreeNode = MediaFolder & { children: FolderTreeNode[] };

function buildFolderTree(folders: MediaFolder[]): FolderTreeNode[] {
    const byParent = new Map<string, MediaFolder[]>();
    for (const f of folders) {
        const key = f.parent_id == null ? 'root' : String(f.parent_id);
        if (!byParent.has(key)) byParent.set(key, []);
        byParent.get(key)!.push(f);
    }
    for (const list of byParent.values()) {
        list.sort((a, b) => a.name.localeCompare(b.name));
    }
    const walk = (parentId: number | null): FolderTreeNode[] => {
        const key = parentId == null ? 'root' : String(parentId);
        const list = byParent.get(key) ?? [];
        return list.map((f) => ({
            ...f,
            children: walk(f.id),
        }));
    };
    return walk(null);
}

function collectFolderIdsWithChildren(nodes: FolderTreeNode[]): number[] {
    const out: number[] = [];
    for (const n of nodes) {
        if (n.children.length > 0) {
            out.push(n.id, ...collectFolderIdsWithChildren(n.children));
        }
    }
    return out;
}

function csrfToken(): string {
    return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
}

function FolderTreeRows(props: {
    nodes: FolderTreeNode[];
    depth: number;
    selectedFolderId: string;
    onSelectFolder: (id: string) => void;
    expandedIds: Set<number>;
    toggleExpanded: (id: number) => void;
}) {
    const { nodes, depth, selectedFolderId, onSelectFolder, expandedIds, toggleExpanded } = props;

    return (
        <>
            {nodes.map((node) => {
                const hasChildren = node.children.length > 0;
                const expanded = expandedIds.has(node.id);
                const selected = selectedFolderId === String(node.id);

                return (
                    <div key={node.id}>
                        <div
                            role="button"
                            tabIndex={0}
                            className={cn(
                                'flex items-center gap-0.5 rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                'py-1.5 pr-2 hover:bg-muted/80',
                                selected && 'bg-primary/10 font-medium text-primary',
                            )}
                            style={{ paddingLeft: 6 + depth * 14 }}
                            onClick={() => onSelectFolder(String(node.id))}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onSelectFolder(String(node.id));
                                }
                            }}
                        >
                            {hasChildren ? (
                                <button
                                    type="button"
                                    className="shrink-0 rounded p-0.5 hover:bg-muted"
                                    aria-label={expanded ? 'Collapse' : 'Expand'}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleExpanded(node.id);
                                    }}
                                >
                                    {expanded ? (
                                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                    ) : (
                                        <ChevronRightIcon className="h-4 w-4 text-muted-foreground" />
                                    )}
                                </button>
                            ) : (
                                <span className="inline-flex w-5 shrink-0" />
                            )}
                            <Folder className="h-4 w-4 shrink-0 text-amber-600/90 dark:text-amber-400/90" />
                            <span className="min-w-0 flex-1 truncate">{node.name}</span>
                            {node.media_count != null && (
                                <span className="shrink-0 tabular-nums text-[10px] text-muted-foreground">{node.media_count}</span>
                            )}
                        </div>
                        {hasChildren && expanded ? (
                            <FolderTreeRows
                                nodes={node.children}
                                depth={depth + 1}
                                selectedFolderId={selectedFolderId}
                                onSelectFolder={onSelectFolder}
                                expandedIds={expandedIds}
                                toggleExpanded={toggleExpanded}
                            />
                        ) : null}
                    </div>
                );
            })}
        </>
    );
}

export default function MediaLibraryModal({ open, onOpenChange, onSelect }: MediaLibraryModalProps) {
    const [items, setItems] = useState<MediaLibraryItem[]>([]);
    const [folders, setFolders] = useState<MediaFolder[]>([]);
    const [folderId, setFolderId] = useState<string>('root');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadLabel, setUploadLabel] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set());
    const [dropActive, setDropActive] = useState(false);
    const dragDepthRef = useRef(0);
    const [newFolderOpen, setNewFolderOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [creatingFolder, setCreatingFolder] = useState(false);

    const uploadInputRef = useRef<HTMLInputElement>(null);
    const folderUploadInputRef = useRef<HTMLInputElement>(null);

    const resolvedFolder = folderId === 'root' ? '' : folderId;

    const fetchMedia = useCallback(
        async (p = 1) => {
            setLoading(true);
            try {
                const params = new URLSearchParams();
                params.set('page', String(p));
                params.set('per_page', '24');
                if (resolvedFolder) params.append('folder', resolvedFolder);
                if (search.trim()) params.append('search', search.trim());

                const { data } = await axios.get<{
                    data: MediaLibraryItem[] | { data?: MediaLibraryItem[] };
                    meta: { current_page: number; last_page: number };
                }>(`/api/media?${params.toString()}`, {
                    headers: { Accept: 'application/json' },
                    withCredentials: true,
                });

                const raw = data.data;
                const list = Array.isArray(raw) ? raw : raw && 'data' in raw && Array.isArray(raw.data) ? raw.data : [];
                setItems(list);
                setPage(data.meta?.current_page ?? 1);
                setLastPage(data.meta?.last_page ?? 1);
            } catch (e) {
                console.error(e);
                toast.error('Could not load media.');
                setItems([]);
            } finally {
                setLoading(false);
            }
        },
        [resolvedFolder, search],
    );

    const fetchFolders = useCallback(async () => {
        try {
            const { data } = await axios.get<{ data: MediaFolder[] }>('/api/media/folders', {
                headers: { Accept: 'application/json' },
                withCredentials: true,
            });
            setFolders(data.data || []);
        } catch {
            setFolders([]);
        }
    }, []);

    const folderTree = useMemo(() => buildFolderTree(folders), [folders]);

    useEffect(() => {
        if (!open) return;
        setPage(1);
        setSearch('');
        setFolderId('root');
        setSelectedId(null);
        setDropActive(false);
        dragDepthRef.current = 0;
        void fetchFolders();
    }, [open, fetchFolders]);

    useEffect(() => {
        if (!open || folders.length === 0) {
            if (open && folders.length === 0) setExpandedIds(new Set());
            return;
        }
        const tree = buildFolderTree(folders);
        setExpandedIds(new Set(collectFolderIdsWithChildren(tree)));
    }, [open, folders]);

    useEffect(() => {
        if (!open) return;
        const t = window.setTimeout(() => {
            void fetchMedia(1);
        }, search ? 350 : 0);
        return () => window.clearTimeout(t);
    }, [open, fetchMedia, search, folderId]);

    const toggleExpanded = useCallback((id: number) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const uploadOne = useCallback(
        async (file: File): Promise<MediaLibraryItem> => {
            const fd = new FormData();
            fd.append('file', file);
            if (resolvedFolder) fd.append('folder_id', resolvedFolder);
            const { data } = await axios.post<{
                success: boolean;
                data?: {
                    id: number;
                    name: string;
                    original_name: string;
                    url: string;
                    mime_type: string;
                    size: number;
                    alt?: string;
                };
                message?: string;
            }>('/api/media/upload', fd, {
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'multipart/form-data',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                withCredentials: true,
            });
            if (!data.success || !data.data?.url) {
                throw new Error(data.message || 'Upload failed');
            }
            const d = data.data;
            return {
                id: d.id,
                name: d.name,
                original_name: d.original_name,
                url: d.url,
                mime_type: d.mime_type,
                size: d.size,
                alt: d.alt,
            };
        },
        [resolvedFolder],
    );

    const uploadMany = useCallback(
        async (fileList: FileList | File[]) => {
            const files = Array.from(fileList).filter((f) => f.size > 0);
            if (files.length === 0) return;
            setUploading(true);
            let ok = 0;
            const errors: string[] = [];
            for (let i = 0; i < files.length; i++) {
                setUploadLabel(`${i + 1} / ${files.length}`);
                try {
                    await uploadOne(files[i]);
                    ok++;
                } catch (err) {
                    console.error(err);
                    errors.push(files[i].name);
                }
            }
            setUploading(false);
            setUploadLabel(null);
            if (ok > 0) {
                toast.success(ok === files.length ? `Uploaded ${ok} file${ok === 1 ? '' : 's'}.` : `Uploaded ${ok} of ${files.length}.`);
            }
            if (errors.length > 0) {
                toast.error(`${errors.length} failed (e.g. ${errors[0]})`);
            }
            setSelectedId(null);
            void fetchMedia(1);
            void fetchFolders();
        },
        [uploadOne, fetchMedia, fetchFolders],
    );

    const handleUploadInput: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
        const list = e.target.files;
        e.target.value = '';
        if (!list?.length) return;
        await uploadMany(list);
    };

    const handleFolderUploadInput: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
        const list = e.target.files;
        e.target.value = '';
        if (!list?.length) return;
        await uploadMany(list);
    };

    const onGridDragEnter = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepthRef.current += 1;
        setDropActive(true);
    };

    const onGridDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepthRef.current -= 1;
        if (dragDepthRef.current <= 0) {
            dragDepthRef.current = 0;
            setDropActive(false);
        }
    };

    const onGridDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const onGridDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        dragDepthRef.current = 0;
        setDropActive(false);
        const dt = e.dataTransfer;
        if (!dt?.files?.length) return;
        await uploadMany(dt.files);
    };

    const selected = items.find((i) => i.id === selectedId) || null;

    const handleConfirm = () => {
        if (!selected) {
            toast.message('Select a file first.');
            return;
        }
        onSelect(selected);
        onOpenChange(false);
    };

    const currentFolderLabel =
        folderId === 'root'
            ? 'Library root'
            : folders.find((f) => String(f.id) === folderId)?.name ?? 'Folder';

    const createFolder = async () => {
        const name = newFolderName.trim();
        if (!name) {
            toast.message('Enter a folder name.');
            return;
        }
        setCreatingFolder(true);
        try {
            const { data } = await axios.post<{ success: boolean; folder?: { id: number }; message?: string }>(
                '/api/media/folder',
                {
                    name,
                    parent_id: folderId === 'root' ? null : Number(folderId),
                },
                {
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken(),
                    },
                    withCredentials: true,
                },
            );
            if (!data.success || !data.folder?.id) {
                toast.error('Could not create folder.');
                return;
            }
            toast.success('Folder created.');
            setNewFolderOpen(false);
            setNewFolderName('');
            await fetchFolders();
            if (folderId !== 'root') {
                const parentNum = Number(folderId);
                setExpandedIds((prev) => new Set(prev).add(parentNum));
            }
            setFolderId(String(data.folder.id));
        } catch (err) {
            console.error(err);
            toast.error('Could not create folder.');
        } finally {
            setCreatingFolder(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="gap-0 p-0 overflow-hidden flex flex-col min-h-0 left-[2%] top-[2%] right-[2%] bottom-[2%] h-auto w-auto max-w-none translate-x-0 translate-y-0 rounded-lg sm:max-w-none">
                    <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0 text-left">
                        <DialogTitle>Media library</DialogTitle>
                        <DialogDescription>Browse folders, search, or upload files. Drag and drop onto the grid to upload.</DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-1 min-h-0 basis-0">
                        <aside className="w-56 shrink-0 border-r bg-muted/30 flex flex-col min-h-0">
                            <div className="p-3 border-b space-y-2 shrink-0">
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Folders</p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="w-full gap-1.5 h-8 text-xs"
                                    onClick={() => {
                                        setNewFolderName('');
                                        setNewFolderOpen(true);
                                    }}
                                >
                                    <FolderPlus className="h-3.5 w-3.5" />
                                    New folder
                                </Button>
                            </div>
                            <ScrollArea className="flex-1 min-h-0">
                                <div className="p-2">
                                    <button
                                        type="button"
                                        className={cn(
                                            'flex w-full items-center gap-2 rounded-md py-2 px-2 text-sm text-left hover:bg-muted/80',
                                            folderId === 'root' && 'bg-primary/10 font-medium text-primary',
                                        )}
                                        onClick={() => setFolderId('root')}
                                    >
                                        <Library className="h-4 w-4 shrink-0" />
                                        <span className="truncate">Library root</span>
                                    </button>
                                    <FolderTreeRows
                                        nodes={folderTree}
                                        depth={0}
                                        selectedFolderId={folderId}
                                        onSelectFolder={setFolderId}
                                        expandedIds={expandedIds}
                                        toggleExpanded={toggleExpanded}
                                    />
                                </div>
                            </ScrollArea>
                        </aside>

                        <div className="flex flex-1 flex-col min-w-0 min-h-0">
                            <div className="px-4 py-3 space-y-3 border-b shrink-0">
                                <div className="flex flex-wrap gap-3 items-end">
                                    <div className="flex-1 min-w-[180px] space-y-1.5">
                                        <Label className="text-xs text-muted-foreground">Search</Label>
                                        <div className="relative">
                                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                className="ps-9 h-9"
                                                placeholder="Search by name…"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="text-xs text-muted-foreground self-end pb-2 truncate max-w-[200px]" title={currentFolderLabel}>
                                        In: <span className="font-medium text-foreground">{currentFolderLabel}</span>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <input
                                            ref={uploadInputRef}
                                            type="file"
                                            className="hidden"
                                            multiple
                                            accept="image/*,.pdf,video/*,audio/*"
                                            onChange={handleUploadInput}
                                        />
                                        <input
                                            ref={folderUploadInputRef}
                                            type="file"
                                            className="hidden"
                                            // @ts-expect-error webkitdirectory for “upload folder”
                                            webkitdirectory=""
                                            multiple
                                            onChange={handleFolderUploadInput}
                                        />
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            size="sm"
                                            className="gap-2"
                                            disabled={uploading}
                                            onClick={() => uploadInputRef.current?.click()}
                                        >
                                            {uploading ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Upload className="h-4 w-4" />
                                            )}
                                            Upload files
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="gap-2"
                                            disabled={uploading}
                                            onClick={() => folderUploadInputRef.current?.click()}
                                            title="Upload all files from a folder on your computer into the current library folder"
                                        >
                                            <FolderInput className="h-4 w-4" />
                                            Upload folder
                                        </Button>
                                    </div>
                                </div>
                                {uploading && uploadLabel ? (
                                    <p className="text-xs text-muted-foreground">Uploading {uploadLabel}…</p>
                                ) : null}
                            </div>

                            <ScrollArea className="relative flex-1 min-h-0 basis-0">
                                <div
                                    className={cn(
                                        'relative m-4 min-h-[280px] rounded-lg transition-colors',
                                        dropActive && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                                    )}
                                    onDragEnter={onGridDragEnter}
                                    onDragLeave={onGridDragLeave}
                                    onDragOver={onGridDragOver}
                                    onDrop={onGridDrop}
                                >
                                    {loading ? (
                                        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                            Loading…
                                        </div>
                                    ) : items.length === 0 ? (
                                        <div className="text-center py-16 text-muted-foreground border border-dashed rounded-lg">
                                            <ImageIcon className="h-10 w-10 mx-auto mb-2 opacity-50" />
                                            <p>No files here.</p>
                                            <p className="text-sm mt-1">Drag files in, use Upload, or choose another folder.</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 p-1">
                                            {items.map((item) => {
                                                const isImg = item.mime_type.startsWith('image/');
                                                const isVideo = item.mime_type.startsWith('video/');
                                                const active = selectedId === item.id;
                                                return (
                                                    <button
                                                        key={item.id}
                                                        type="button"
                                                        onClick={() => setSelectedId(item.id)}
                                                        className={cn(
                                                            'rounded-lg border text-left overflow-hidden transition-colors hover:border-primary/50',
                                                            active ? 'border-primary ring-2 ring-primary/30' : 'border-border',
                                                        )}
                                                    >
                                                        <div className="aspect-square bg-muted grid place-items-center p-1">
                                                            {isImg ? (
                                                                <img
                                                                    src={item.url}
                                                                    alt=""
                                                                    className="max-h-full max-w-full object-contain"
                                                                />
                                                            ) : isVideo ? (
                                                                <video
                                                                    src={item.url}
                                                                    className="max-h-full max-w-full object-contain"
                                                                    muted
                                                                    playsInline
                                                                    preload="metadata"
                                                                />
                                                            ) : (
                                                                <FileIcon className="h-10 w-10 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                        <div className="p-2 text-xs truncate" title={item.original_name}>
                                                            {item.name}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                    {dropActive ? (
                                        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg bg-background/85 text-primary backdrop-blur-[2px]">
                                            <Upload className="h-10 w-10 opacity-90" />
                                            <p className="text-sm font-medium">Drop files to upload</p>
                                            <p className="text-xs text-muted-foreground">Into “{currentFolderLabel}”</p>
                                        </div>
                                    ) : null}
                                </div>
                            </ScrollArea>
                        </div>
                    </div>

                    <div className="px-6 py-3 border-t flex flex-wrap items-center justify-between gap-2 shrink-0 bg-muted/20">
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page <= 1 || loading}
                                onClick={() => void fetchMedia(page - 1)}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {page} / {lastPage || 1}
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page >= lastPage || loading}
                                onClick={() => void fetchMedia(page + 1)}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                        <DialogFooter className="sm:justify-end gap-2 w-full sm:w-auto p-0">
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="button" onClick={handleConfirm} disabled={!selected}>
                                Insert
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>New folder</DialogTitle>
                        <DialogDescription>
                            Create under {currentFolderLabel}. You can open it from the sidebar after saving.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label htmlFor="new-folder-name">Name</Label>
                        <Input
                            id="new-folder-name"
                            value={newFolderName}
                            onChange={(e) => setNewFolderName(e.target.value)}
                            placeholder="Folder name"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') void createFolder();
                            }}
                        />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setNewFolderOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="button" disabled={creatingFolder} onClick={() => void createFolder()}>
                            {creatingFolder ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
