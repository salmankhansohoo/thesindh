import React, { useState, useCallback } from 'react';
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
import { useDropzone } from 'react-dropzone';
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
  Home
} from 'lucide-react';
import toastr from '@/toastr';
import MediaDetailModal from '@/components/Media/MediaDetailModal';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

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
  };
  folders: MediaFolder[];
  currentFolder?: MediaFolder;
  folderBreadcrumbs: Breadcrumb[];
  filters: {
    search?: string;
    type?: string;
    folder?: number;
  };
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
}

export default function MediaLibrary({
  media = { data: [], current_page: 1, last_page: 1, per_page: 20, total: 0 },
  folders = [],
  currentFolder,
  folderBreadcrumbs = [],
  filters = {},
  auth
}: MediaLibraryProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'media' | 'folder', id: number } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState(filters.search || '');
  const [typeFilter, setTypeFilter] = useState(filters.type || '');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Handle file upload
  const onDrop = useCallback((acceptedFiles: File[]) => {
    for (const file of acceptedFiles) {
      const formData = new FormData();
      formData.append('file', file);
      if (currentFolder) {
        formData.append('folder_id', currentFolder.id.toString());
      }
      setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
      router.post(route('admin.media.store'), formData, {
        forceFormData: true,
        onSuccess: () => {
          setUploadProgress(prev => ({ ...prev, [file.name]: 100 }));
          setTimeout(() => {
            setUploadProgress(prev => {
              const newProgress = { ...prev };
              delete newProgress[file.name];
              return newProgress;
            });
          }, 2000);
          toastr.success('File uploaded successfully!');
          router.reload();
        },
        onError: (errors) => {
          setTimeout(() => {
            setUploadProgress(prev => {
              const newProgress = { ...prev };
              delete newProgress[file.name];
              return newProgress;
            });
          }, 2000);
          console.error('Upload failed:', errors);
        },
      });
    }
    setShowUploadDialog(false);
  }, [currentFolder]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp', '.svg'],
      'video/*': ['.mp4', '.mov', '.avi', '.webm'],
      'application/pdf': ['.pdf'],
      'text/*': ['.txt', '.md'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 20 * 1024 * 1024, // 20MB
  });

  const handleSearch = () => {
    router.get(route('admin.media.index'), {
      search: searchQuery,
      type: typeFilter,
      folder: currentFolder?.id,
    }, { preserveState: true });
  };

  const handleFolderNavigation = (folderId?: number) => {
    router.get(route('admin.media.index'), {
      folder: folderId,
      search: searchQuery,
      type: typeFilter,
    });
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
      toastr.success('Media updated successfully!');
      setIsModalOpen(false);
      if (done) done();
      router.reload();
    } catch (error: any) {
      toastr.error('Failed to update media.');
      if (done) done();
    }
  };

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
                <div
                  {...getRootProps()}
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  {isDragActive ? (
                    <p className="text-lg">Drop files here...</p>
                  ) : (
                    <div>
                      <p className="text-lg mb-2">Drag & drop files here, or click to browse</p>
                      <p className="text-sm text-gray-500">
                        Support for images, videos, documents up to 20MB
                      </p>
                    </div>
                  )}
                </div>
                {Object.keys(uploadProgress).length > 0 && (
                  <div className="space-y-2">
                    {Object.entries(uploadProgress).map(([fileName, progress]) => (
                      <div key={fileName} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{fileName}</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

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

        {/* Search and Filters */}
        <div className="flex items-center gap-4">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search media files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="">All types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="application">Documents</option>
          </select>
          <Button variant="outline" onClick={handleSearch}>
            <Filter className="h-4 w-4 mr-2" />
            Apply
          </Button>
        </div>
      </motion.div>

      <div className="space-y-8 mt-2">
        {/* Folders */}
        {folders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="rounded-2xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur shadow-xl border border-neutral-200 dark:border-neutral-800 p-6"
          >
            <h3 className="text-lg font-semibold mb-4 text-primary">Folders</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              <AnimatePresence>
                {folders.map((folder, idx) => (
                  <motion.div
                    key={folder.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.3, delay: idx * 0.07 }}
                  >
                    <Card
                      className="cursor-pointer hover:shadow-2xl transition-shadow rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur"
                      onClick={() => handleFolderNavigation(folder.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <Folder className="h-8 w-8 text-blue-500" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate text-primary">{folder.name}</p>
                            <p className="text-xs text-gray-500">{folder.media_count} files</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <Separator className="my-6" />
          </motion.div>
        )}

        {/* Media Files */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="rounded-2xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur shadow-xl border border-neutral-200 dark:border-neutral-800 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-primary">
              Files ({media.total} {media.total === 1 ? 'item' : 'items'})
            </h3>
            {selectedItems.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">
                  {selectedItems.length} selected
                </span>
                <Button
                  variant="destructive"
                  size="sm"
                  className="rounded-full shadow"
                  onClick={() => {
                    setDeleteTarget({ type: 'media', id: selectedItems[0] });
                    setShowDeleteDialog(true);
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            )}
          </div>

          {media.data.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No files found</h3>
              <p className="text-gray-500 mb-4">
                {filters.search || filters.type
                  ? 'Try adjusting your search or filters'
                  : 'Upload your first file to get started'}
              </p>
              <Button onClick={() => setShowUploadDialog(true)} className="rounded-full shadow">
                <Upload className="h-4 w-4 mr-2" />
                Upload Files
              </Button>
            </div>
          ) : (
            <div className={viewMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4'
              : 'space-y-2'
            }>
              <AnimatePresence>
                {media.data.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                  >
                    <Card
                      className={`group cursor-pointer hover:shadow-2xl transition-all rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur ${selectedItems.includes(item.id) ? 'ring-2 ring-blue-500' : ''}`}
                      onClick={() => handleMediaClick(item)}
                    >
                      <CardContent className="p-0">
                        <div className="aspect-square relative">
                          {item.mime_type.startsWith('image/') ? (
                            <img
                              src={item.url}
                              alt={item.alt || item.name}
                              className="w-full h-full object-cover rounded-t-2xl"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-t-2xl">
                              {getFileIcon(item.mime_type)}
                            </div>
                          )}

                          {/* Overlay */}
                          <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-50 transition-opacity rounded-t-2xl">
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
                            <div className="absolute top-2 left-2">
                              <input
                                type="checkbox"
                                checked={selectedItems.includes(item.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedItems([...selectedItems, item.id]);
                                  } else {
                                    setSelectedItems(selectedItems.filter(id => id !== item.id));
                                  }
                                }}
                                className="rounded border-gray-300"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="p-3">
                          <p className="font-medium text-sm truncate text-primary" title={item.name}>
                            {item.name}
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <Badge variant="secondary" className={`text-xs ${getFileTypeColor(item.mime_type)}`}>{item.mime_type.split('/')[1]?.toUpperCase()}</Badge>
                            <span className="text-xs text-gray-500">{item.size_readable}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Pagination */}
          {media.last_page > 1 && (
            <div className="flex justify-center mt-8">
              <div className="flex items-center space-x-2">
                {Array.from({ length: media.last_page }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={page === media.current_page ? 'default' : 'outline'}
                    size="sm"
                    className="rounded-full"
                    onClick={() => router.get(route('admin.media.index'), {
                      ...filters,
                      page,
                    })}
                  >
                    {page}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>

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
                      toastr.success('Media deleted successfully!');
                      router.reload();
                    } catch (error) {
                      toastr.error('Failed to delete media.');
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

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <ImageIcon className="h-4 w-4" />;
    if (mimeType.startsWith('video/')) return <Video className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const getFileTypeColor = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return 'bg-green-100 text-green-800';
    if (mimeType.startsWith('video/')) return 'bg-blue-100 text-blue-800';
    if (mimeType.includes('pdf')) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  if (viewMode === 'grid') {
    return (
      <Card className={`group cursor-pointer hover:shadow-md transition-all ${
        isSelected ? 'ring-2 ring-blue-500' : ''
      }`}
        onClick={() => onMediaClick(item)}
      >
        <CardContent className="p-0">
          <div className="aspect-square relative">
            {item.mime_type.startsWith('image/') ? (
              <img
                src={item.url}
                alt={item.alt || item.name}
                className="w-full h-full object-cover rounded-t-lg"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-t-lg">
                {getFileIcon(item.mime_type)}
              </div>
            )}

            {/* Overlay */}
            <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-50 transition-opacity rounded-t-lg">
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
              <div className="absolute top-2 left-2">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={(e) => onSelect(e.target.checked)}
                  className="rounded border-gray-300"
                />
              </div>
            </div>
          </div>

          <div className="p-3">
            <p className="font-medium text-sm truncate" title={item.name}>
              {item.name}
            </p>
            <div className="flex items-center justify-between mt-2">
              <Badge variant="secondary" className={`text-xs ${getFileTypeColor(item.mime_type)}`}>
                {item.mime_type.split('/')[1]?.toUpperCase()}
              </Badge>
              <span className="text-xs text-gray-500">{item.size_readable}</span>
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
        toastr.success('Folder created successfully!');
        onSuccess();
        router.reload();
      } else {
        toastr.error('Failed to create folder.');
        console.error('Failed to create folder:', result.errors);
      }
    } catch (error) {
      toastr.error('Error creating folder.');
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
