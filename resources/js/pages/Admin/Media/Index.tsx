import React, { useState, useCallback, useMemo } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import {
  Upload,
  Search,
  Grid3x3,
  List,
  Filter,
  FolderPlus,
  MoreHorizontal,
  Download,
  Trash2,
  Image as ImageIcon,
  File,
  Video,
  Folder,
  ChevronRight,
  Home,
  FileText,
  FileImage,
  FileVideo,
  File as FileIcon,
  CheckSquare,
  Square,
} from 'lucide-react';
import { toast } from 'sonner';
import MediaDetailModal from '@/components/Media/MediaDetailModal';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import ImagePreview from '@/components/ui/ImagePreview';
import FileUploader from '@/components/ui/FileUploader';
import Spinner from '@/components/ui/Spinner';
import { buildDropzoneAccept } from '@/lib/media-upload';

interface MediaItem {
  id: number;
  name: string;
  original_name: string;
  file_name: string;
  mime_type: string;
  size: number;
  size_readable: string;
  url: string;
  width?: number;
  height?: number;
  alt?: string;
  title?: string;
  caption?: string;
  created_at: string;
  folder?: MediaFolder;
}

interface MediaFolder {
  id: number;
  name: string;
  slug: string;
  description?: string;
  media_count: number;
  children: MediaFolder[];
}

interface Breadcrumb {
  id: number;
  name: string;
}

interface MediaLibraryProps {
  media: {
    data: MediaItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    links: {
      url?: string;
      label: string;
      active: boolean;
    }[];
  };
  folders: MediaFolder[];
  currentFolder?: MediaFolder;
  folderBreadcrumbs: Breadcrumb[];
  filters: {
    search?: string;
    type?: string;
    folder?: number;
  };
  uploadSettings?: {
    max_file_size_mb: number;
    max_file_size_bytes: number;
    max_file_size_kb: number;
    allowed_file_types: string[];
    server_limit_bytes: number;
  };
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
}

function getFileType(mimeType: string) {
  if (mimeType === 'image/svg+xml') return 'svg';
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.startsWith('application/')) return 'document';
  return 'other';
}

function getFileTypeColor(mimeType: string) {
  if (mimeType === 'image/svg+xml') return 'bg-yellow-100 text-yellow-800';
  if (mimeType.startsWith('image/')) return 'bg-green-100 text-green-800';
  if (mimeType.startsWith('video/')) return 'bg-blue-100 text-blue-800';
  if (mimeType === 'application/pdf') return 'bg-red-100 text-red-800';
  return 'bg-gray-100 text-gray-800';
}

function getFileIcon(mimeType: string) {
  if (mimeType === 'image/svg+xml') return <FileImage className="h-4 w-4 text-yellow-600" />;
  if (mimeType.startsWith('image/')) return <ImageIcon className="h-4 w-4" />;
  if (mimeType.startsWith('video/')) return <Video className="h-4 w-4" />;
  if (mimeType === 'application/pdf') return <FileText className="h-4 w-4 text-red-600" />;
  return <FileIcon className="h-4 w-4" />;
}

export default function MediaLibrary({
  media = { data: [], current_page: 1, last_page: 1, per_page: 20, total: 0, from: 1, to: 20, links: [] },
  folders = [],
  currentFolder,
  folderBreadcrumbs = [],
  filters = {},
  uploadSettings,
  auth
}: MediaLibraryProps) {
  const maxUploadBytes = uploadSettings?.max_file_size_bytes ?? 10 * 1024 * 1024;
  const maxUploadMb = uploadSettings?.max_file_size_mb ?? 10;
  const allowedExtensions = uploadSettings?.allowed_file_types ?? [];
  const dropzoneAccept = useMemo(() => buildDropzoneAccept(allowedExtensions), [allowedExtensions]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'media' | 'folder', id: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState(filters.search || '');
  const [typeFilter, setTypeFilter] = useState(filters.type || '');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fileTypeFilter, setFileTypeFilter] = useState<string>('all');
  // Local media list for instant UI updates
  const [mediaList, setMediaList] = useState<MediaItem[]>(media.data);
  const [searching, setSearching] = useState(false);
  const debounceTimeout = React.useRef<NodeJS.Timeout | null>(null);

  // Keep mediaList in sync with props on navigation/filter change
  React.useEffect(() => {
    setMediaList(media.data);
  }, [media.data]);

  // Debounced search effect
  React.useEffect(() => {
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }
    if (searchQuery === (filters.search || '')) return; // Only search if changed
    setSearching(true);
    debounceTimeout.current = setTimeout(() => {
      handleSearch();
      setSearching(false);
    }, 400);
    return () => {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  // Client-side filtered files
  const filteredFiles = fileTypeFilter === 'all'
    ? mediaList
    : mediaList.filter(item => {
        const type = getFileType(item.mime_type);
        if (fileTypeFilter === 'image') return type === 'image' || type === 'svg';
        return type === fileTypeFilter;
      });

  // Check if all filtered files are selected
  const allFilteredFilesSelected = filteredFiles.length > 0 && 
    filteredFiles.every(item => selectedItems.includes(item.id));

  // Check if some filtered files are selected
  const someFilteredFilesSelected = filteredFiles.some(item => selectedItems.includes(item.id));

  const handleSearch = () => {
    router.get(route('admin.media.index'), {
      search: searchQuery,
      type: typeFilter,
      folder: currentFolder?.id,
      page: 1,
    }, { preserveState: true });
  };

  const handleFolderNavigation = (folderId?: number) => {
    router.get(route('admin.media.index'), {
      folder: folderId,
      search: searchQuery,
      type: typeFilter,
      page: 1,
    });
  };

  // Handle select all toggle
  const handleSelectAll = () => {
    if (allFilteredFilesSelected) {
      // Deselect all filtered files
      setSelectedItems(selectedItems.filter(id => 
        !filteredFiles.some(file => file.id === id)
      ));
    } else {
      // Select all filtered files
      const filteredFileIds = filteredFiles.map(file => file.id);
      const newSelectedItems = [...selectedItems];
      filteredFileIds.forEach(id => {
        if (!newSelectedItems.includes(id)) {
          newSelectedItems.push(id);
        }
      });
      setSelectedItems(newSelectedItems);
    }
  };

  // Handle bulk delete
  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return;

    let deletedCount = 0;
    let failedCount = 0;
    const failedFiles: number[] = [];
    for (const id of selectedItems) {
      try {
        await axios.delete(route('admin.media.destroy', id));
        // Remove from selectedItems and mediaList immediately
        setSelectedItems(prev => prev.filter(itemId => itemId !== id));
        setMediaList(prev => prev.filter(item => item.id !== id));
        deletedCount++;
      } catch (error) {
        failedCount++;
        failedFiles.push(id);
      }
    }
    setShowBulkDeleteDialog(false);
    if (deletedCount > 0) {
      toast.success(`${deletedCount} file(s) deleted successfully!`);
    }
    if (failedCount > 0) {
      toast.error(`${failedCount} file(s) failed to delete.`);
    }
    // Optionally reload to refresh the list (for pagination, etc.)
    router.reload({ only: ['media'] });
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Media Library', href: route('admin.media.index') },
  ];

  // Handler to open modal with selected media
  const handleMediaClick = (media: MediaItem) => {
    setSelectedMedia(media);
    setIsModalOpen(true);
  };

  // Handler to update media item from modal
  const handleUpdateMedia = async (id: number, data: Partial<Pick<MediaItem, 'name' | 'alt' | 'title' | 'caption'>>, done?: () => void) => {
    try {
      await axios.put(route('admin.media.update', id), data);
      toast.success('Media updated successfully!');
      setIsModalOpen(false);
      if (done) done();
      router.reload();
    } catch (error: any) {
      toast.error('Failed to update media.');
      if (done) done();
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setSearching(true);
    setTimeout(() => {
      handleSearch();
      setSearching(false);
    }, 10);
  };

  // Folders row (if any)
  const foldersRow = folders.length > 0 && (
    <div className={viewMode === 'grid'
      ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-6'
      : 'space-y-2 mb-6'}>
      <AnimatePresence>
        {folders.map((folder, idx) => (
          <motion.div
            key={`folder-${folder.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.3, delay: idx * 0.06 }}
          >
            <Card
              className="cursor-pointer hover:shadow-2xl transition-shadow rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur py-0"
              onClick={() => handleFolderNavigation(folder.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <Folder className="h-8 w-8 text-blue-500" />
                  <div className="flex-1 min-w-0">
                    <p className="font-normal truncate text-primary">{folder.name}</p>
                    <p className="text-xs text-gray-500">{folder.media_count} files</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  // Files row (if any)
  const filesRow = filteredFiles.length > 0 && (
    <div className={viewMode === 'grid'
      ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4'
      : 'space-y-2'}>
      <AnimatePresence>
        {filteredFiles.map((item, idx) => (
          <motion.div
            key={`file-${item.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.06 }}
          >
            <ImagePreview
              image={item}
              selected={selectedItems.includes(item.id)}
              onSelect={checked => {
                if (checked) {
                  setSelectedItems([...selectedItems, item.id]);
                } else {
                  setSelectedItems(selectedItems.filter(id => id !== item.id));
                }
              }}
              dropdownOptions={[
                {
                  label: 'Download',
                  icon: <Download className="h-4 w-4" />,
                  onClick: () => window.open(item.url, '_blank'),
                },
                {
                  label: 'Delete',
                  icon: <Trash2 className="h-4 w-4" />,
                  onClick: () => {
                    setDeleteTarget({ type: 'media', id: item.id });
                    setShowDeleteDialog(true);
                  },
                  className: 'text-red-600',
                },
              ]}
              onClick={() => {
                setSelectedMedia(item);
                setIsModalOpen(true);
              }}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  return (
    <AppLayout auth={auth as any} breadcrumbs={breadcrumbs}>
      <Head title="Media Library" />

      <motion.div className="flex flex-col gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Title/Description/Actions Row */}
        <motion.div
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 px-2 pt-2 pb-0"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="space-y-1">
            <h2 className="text-3xl font-bold tracking-tight text-primary">Media Library</h2>
            <p className="text-xs text-muted-foreground">Manage your media files and folders</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            >
              {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid3x3 className="h-4 w-4" />}
            </Button>
            <Dialog open={showFolderDialog} onOpenChange={setShowFolderDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <FolderPlus className="h-4 w-4 mr-2" />
                  New Folder
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Folder</DialogTitle>
                </DialogHeader>
                <CreateFolderForm
                  currentFolder={currentFolder}
                  onSuccess={() => setShowFolderDialog(false)}
                />
              </DialogContent>
            </Dialog>
            <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Files
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Upload Files</DialogTitle>
                </DialogHeader>
                <FileUploader
                  uploadUrl={route('admin.media.store')}
                  folderId={currentFolder?.id}
                  maxSize={maxUploadBytes}
                  maxSizeLabel={`${maxUploadMb}MB`}
                  accept={dropzoneAccept}
                  allowedExtensions={allowedExtensions}
                  onComplete={({ successCount, errorCount }) => {
                    if (successCount > 0 && errorCount === 0) {
                      toast.success(
                        successCount === 1
                          ? 'File uploaded successfully!'
                          : `${successCount} file(s) uploaded successfully!`,
                      );
                    } else if (successCount > 0 && errorCount > 0) {
                      toast.success(`${successCount} file(s) uploaded. ${errorCount} failed.`);
                    }
                  }}
                  onFileUploaded={() => {
                    router.reload({ only: ['media'] });
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

        {/* Selection Bar - Shows when items are selected */}
        <AnimatePresence>
          {selectedItems.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    {selectedItems.length} file{selectedItems.length !== 1 ? 's' : ''} selected
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedItems([])}
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
                  >
                    Clear selection
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(selectedItems.map(id => {
                      const item = media.data.find(m => m.id === id);
                      return item?.url;
                    }).filter(Boolean).join('\n'), '_blank')}
                    disabled={selectedItems.length === 0}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download Selected
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowBulkDeleteDialog(true)}
                    disabled={selectedItems.length === 0}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Selected
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search, Filters, File Type, and Select All Row */}
        <div className="flex items-center gap-4 mt-2 flex-wrap">
          <div className="flex-1 max-w-md min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none z-10" />
              <Input
                placeholder="Search media files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-10"
                autoComplete="off"
              />
              {searchQuery && !searching && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20"
                  aria-label="Clear search"
                >
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6 6L14 14M6 14L14 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              )}
              {searching && (
                <Spinner />
              )}
            </div>
          </div>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm min-w-[120px]"
          >
            <option value="">All types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="application">Documents</option>
          </select>

          {/* File Type Filter */}
          <label htmlFor="file-type-filter" className="text-sm font-medium text-gray-700 dark:text-gray-300 ml-2">File Type:</label>
          <select
            id="file-type-filter"
            value={fileTypeFilter}
            onChange={e => {
              setFileTypeFilter(e.target.value);
              setSelectedItems([]);
            }}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm min-w-[120px] dark:bg-gray-800 dark:text-gray-100"
          >
            <option value="all">All</option>
            <option value="image">Images (incl. SVG)</option>
            <option value="video">Videos</option>
            <option value="pdf">PDFs</option>
            <option value="svg">SVGs</option>
            <option value="document">Documents</option>
            <option value="other">Other</option>
          </select>

          <Button variant="outline" onClick={handleSearch}>
            <Filter className="h-4 w-4 mr-2" />
            Apply
          </Button>

          {/* Select All Section - Only show when there are files */}
          {filteredFiles.length > 0 && (
            <div className="flex items-center gap-3 ml-4 pl-4 border-l border-gray-200 dark:border-gray-700">
              <button
                onClick={handleSelectAll}
                className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100"
              >
                {allFilteredFilesSelected ? (
                  <CheckSquare className="h-4 w-4 text-blue-600" />
                ) : someFilteredFilesSelected ? (
                  <div className="h-4 w-4 border-2 border-blue-600 rounded bg-blue-600 relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-2 h-0.5 bg-white"></div>
                    </div>
                  </div>
                ) : (
                  <Square className="h-4 w-4 text-gray-400" />
                )}
                {allFilteredFilesSelected ? 'Deselect All' : 'Select All'}
              </button>
              {someFilteredFilesSelected && (
                <span className="text-sm text-gray-500">
                  {filteredFiles.filter(item => selectedItems.includes(item.id)).length} of {filteredFiles.length} selected
                </span>
              )}
            </div>
          )}
        </div>

        {/* Breadcrumbs */}
        <nav className="flex items-center space-x-2 text-sm text-gray-500">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleFolderNavigation()}
            className="h-8 px-2"
          >
            <Home className="h-4 w-4" />
          </Button>
          {folderBreadcrumbs.map((crumb) => (
            <React.Fragment key={crumb.id}>
              <ChevronRight className="h-4 w-4" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFolderNavigation(crumb.id)}
                className="h-8 px-2"
              >
                {crumb.name}
              </Button>
            </React.Fragment>
          ))}
        </nav>
      </motion.div>

      <div className="space-y-8 mt-2">
        {foldersRow}
        {filesRow}
        {(!foldersRow && !filesRow) && (
          <div className="text-center py-12 col-span-full">
            <ImageIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No files or folders found</h3>
            <p className="text-gray-500 mb-4">
              {filters.search || filters.type
                ? 'Try adjusting your search or filters'
                : 'Upload your first file or create a folder to get started'}
            </p>
            <Button onClick={() => setShowUploadDialog(true)} className="rounded-full shadow">
              <Upload className="h-4 w-4 mr-2" />
              Upload Files
            </Button>
          </div>
        )}
      </div>

      {/* Pagination */}
      {media.last_page > 1 && (
        <div className="flex items-center justify-between mt-8 px-4">
          <div className="text-sm text-gray-700 dark:text-gray-300">
            Showing {media.from} to {media.to} of {media.total} results
          </div>
          <div className="flex items-center space-x-2">
            {/* Previous Page */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (media.current_page > 1) {
                  router.get(route('admin.media.index'), {
                    page: media.current_page - 1,
                    search: searchQuery,
                    type: typeFilter,
                    folder: currentFolder?.id,
                  }, { preserveState: true });
                }
              }}
              disabled={media.current_page === 1}
            >
              Previous
            </Button>

            {/* Page Numbers */}
            <div className="flex items-center space-x-1">
              {media.links.slice(1, -1).map((link, index) => (
                <Button
                  key={index}
                  variant={link.active ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    if (link.url) {
                      const url = new URL(link.url);
                      const page = url.searchParams.get('page') || '1';
                      router.get(route('admin.media.index'), {
                        page: parseInt(page),
                        search: searchQuery,
                        type: typeFilter,
                        folder: currentFolder?.id,
                      }, { preserveState: true });
                    }
                  }}
                  disabled={!link.url}
                  className="min-w-[40px]"
                >
                  {link.label}
                </Button>
              ))}
            </div>

            {/* Next Page */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (media.current_page < media.last_page) {
                  router.get(route('admin.media.index'), {
                    page: media.current_page + 1,
                    search: searchQuery,
                    type: typeFilter,
                    folder: currentFolder?.id,
                  }, { preserveState: true });
                }
              }}
              disabled={media.current_page === media.last_page}
            >
              Next
            </Button>
          </div>
          
          {/* Page Info */}
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Page {media.current_page} of {media.last_page}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the selected {
                deleteTarget?.type === 'folder' ? 'folder' : 'file'
              }.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  if (deleteTarget.type === 'media') {
                    try {
                      await axios.delete(route('admin.media.destroy', deleteTarget.id));
                      toast.success('Media deleted successfully!');
                      router.reload();
                    } catch (error) {
                      toast.error('Failed to delete media.');
                    }
                  } else {
                    router.delete(route('admin.media.deleteFolder', deleteTarget.id));
                  }
                }
                setShowDeleteDialog(false);
                setDeleteTarget(null);
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Confirmation Dialog */}
      <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Multiple Files</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete {selectedItems.length} selected file{selectedItems.length !== 1 ? 's' : ''}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete {selectedItems.length} File{selectedItems.length !== 1 ? 's' : ''}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Media Detail Modal */}
      <MediaDetailModal
        mediaItem={selectedMedia}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdate={handleUpdateMedia}
      />
    </AppLayout>
  );
}

// Media Item Component
interface MediaItemProps {
  item: MediaItem;
  viewMode: 'grid' | 'list';
  isSelected: boolean;
  onSelect: (selected: boolean) => void;
  onDelete: () => void;
  onMediaClick: (media: MediaItem) => void;
}

function MediaItem({
  item,
  viewMode,
  isSelected,
  onSelect,
  onDelete,
  onMediaClick
}: MediaItemProps) {
  if (viewMode === 'grid') {
    return (
      <Card className={`group cursor-pointer hover:shadow-md transition-all ${
        isSelected ? 'ring-2 ring-blue-500' : ''
      }`}
        onClick={() => onMediaClick(item)}
      >
        <CardContent className="p-0">
          <div className="relative aspect-square w-full h-full">
            {item.mime_type.startsWith('image/') ? (
              <img
                src={item.url}
                alt={item.alt || item.name}
                className="w-full h-full object-cover rounded-2xl"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-2xl">
                {getFileIcon(item.mime_type)}
              </div>
            )}

            {/* Overlay */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
              <div className="flex justify-between p-2">
                <div className="pointer-events-auto">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => onSelect(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                </div>
                <div className="pointer-events-auto">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="secondary" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => window.open(item.url, '_blank')}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-red-600">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`group cursor-pointer hover:shadow-sm transition-all ${
      isSelected ? 'ring-2 ring-blue-500' : ''
    }`}
      onClick={() => onMediaClick(item)}
    >
      <CardContent className="p-4">
        <div className="flex items-center space-x-4">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(e.target.checked)}
            className="rounded border-gray-300"
          />

          <div className="flex-shrink-0">
            {item.mime_type.startsWith('image/') ? (
              <img
                src={item.url}
                alt={item.alt || item.name}
                className="w-12 h-12 object-cover rounded"
                loading="lazy"
              />
            ) : (
              <div className="w-12 h-12 flex items-center justify-center bg-gray-100 rounded">
                {getFileIcon(item.mime_type)}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{item.name}</p>
            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
              <Badge variant="secondary" className={`text-xs ${getFileTypeColor(item.mime_type)}`}>
                {item.mime_type.split('/')[1]?.toUpperCase()}
              </Badge>
              <span>{item.size_readable}</span>
              {item.width && item.height && (
                <span>{item.width} × {item.height}</span>
              )}
              <span>{new Date(item.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="flex-shrink-0">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => window.open(item.url, '_blank')}>
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-red-600">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Create Folder Form Component
function CreateFolderForm({
  currentFolder,
  onSuccess
}: {
  currentFolder?: MediaFolder;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
      const response = await axios.post(route('admin.media.storeFolder'), {
        ...formData,
        parent_id: currentFolder?.id,
      }, {
        headers: {
          'X-CSRF-TOKEN': csrfToken,
        },
      });

      const result = response.data;

      if (result.success) {
        toast.success('Folder created successfully!');
        onSuccess();
        router.reload();
      } else {
        toast.error('Failed to create folder.');
        console.error('Failed to create folder:', result.errors);
      }
    } catch (error) {
      toast.error('Error creating folder.');
      console.error('Error creating folder:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Folder Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Enter folder name"
          required
        />
      </div>

      <div>
        <Label htmlFor="description">Description (Optional)</Label>
        <Input
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Enter folder description"
        />
      </div>

      {currentFolder && (
        <p className="text-sm text-gray-500">
          This folder will be created inside "{currentFolder.name}"
        </p>
      )}

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onSuccess}>
          Cancel
        </Button>
        <Button type="submit">Create Folder</Button>
      </div>
    </form>
  );
}
