import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label'; // Assuming Label component exists or can be created
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Assuming Shadcn UI Select
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { router } from '@inertiajs/react';
import Modal from '@/components/ui/Modal'; // Corrected import casing
import FileUploader from '@/components/ui/file-uploader';
import { MediaFolder } from '@/types'; // Import MediaFolder type

interface UploadMediaModalProps {
    show: boolean;
    onClose: () => void;
    onUploadSuccess: () => void;
    folders: MediaFolder[]; // Add folders prop
    defaultFolderId: number | string; // Add defaultFolderId prop
}

const UploadMediaModal: React.FC<UploadMediaModalProps> = ({ show, onClose, onUploadSuccess, folders, defaultFolderId }) => {
    const [activeTab, setActiveTab] = useState<'computer' | 'url'>('computer');
    const [urlInput, setUrlInput] = useState('');
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedFolderId, setSelectedFolderId] = useState<string>(String(defaultFolderId));

    useEffect(() => {
        if (defaultFolderId) {
            setSelectedFolderId(String(defaultFolderId));
        }
    }, [defaultFolderId]);

    const handleFileUpload = useCallback((files: FileList | null) => {
        if (!files || files.length === 0) return;
        setUploading(true);
        setError(null);

        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
            formData.append('media[]', files[i]);
        }
        formData.append('folder_id', selectedFolderId); // Add selected folder ID

        router.post(route('admin.media.store'), formData, {
            onSuccess: () => {
                setUploading(false);
                onUploadSuccess();
                onClose();
            },
            onError: (errors) => {
                setUploading(false);
                const firstError = Object.values(errors)[0];
                setError(typeof firstError === 'string' ? firstError : 'Upload failed. Please try again.');
                console.error('Upload error:', errors);
            },
            onFinish: () => {
                setUploading(false);
            }
        });
    }, [onUploadSuccess, onClose, selectedFolderId]);

    const handleUrlUpload = () => {
        if (!urlInput.trim()) return;
        setUploading(true);
        setError(null);

        router.post(route('admin.media.store'), { url: urlInput.trim(), folder_id: selectedFolderId }, { // Add selected folder ID
            onSuccess: () => {
                setUploading(false);
                setUrlInput('');
                onUploadSuccess();
                onClose();
            },
            onError: (errors) => {
                setUploading(false);
                const firstError = Object.values(errors)[0];
                setError(typeof firstError === 'string' ? firstError : 'URL upload failed. Please try again.');
                console.error('URL Upload error:', errors);
            },
            onFinish: () => {
                setUploading(false);
            }
        });
    };

    return (
        <Modal
            show={show}
            onClose={onClose}
            title="Add new assets"
            maxWidth='3xl'
            closeable={!uploading}
        >
            <div className="pt-0">
                {error && (
                    <div className="mb-4 p-3 bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 rounded-md text-sm">
                        {error}
                    </div>
                )}

                <div className="mb-4">
                    <Label htmlFor="folder-select" className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Select Folder</Label>
                    <Select value={selectedFolderId} onValueChange={setSelectedFolderId} disabled={uploading}>
                        <SelectTrigger id="folder-select" className="w-full">
                            <SelectValue placeholder="Select a folder" />
                        </SelectTrigger>
                        <SelectContent>
                            {folders.map((folder) => (
                                <SelectItem key={folder.id} value={String(folder.id)}>
                                    {folder.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <Tabs defaultValue="computer" onValueChange={(value: string) => setActiveTab(value as 'computer' | 'url')}>
                    <TabsList className="grid w-full grid-cols-2 border-b border-gray-200 dark:border-gray-700">
                        <TabsTrigger
                            value="computer"
                            disabled={uploading}
                            className="px-4 py-2.5 text-sm font-medium text-center
                                       text-gray-500 hover:text-gray-700
                                       dark:text-gray-400 dark:hover:text-gray-200
                                       data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600
                                       dark:data-[state=active]:text-blue-400 dark:data-[state=active]:border-blue-400
                                       focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-blue-400
                                       disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            From Computer
                        </TabsTrigger>
                        <TabsTrigger
                            value="url"
                            disabled={uploading}
                            className="px-4 py-2.5 text-sm font-medium text-center
                                       text-gray-500 hover:text-gray-700
                                       dark:text-gray-400 dark:hover:text-gray-200
                                       data-[state=active]:text-blue-600 data-[state=active]:border-b-2 data-[state=active]:border-blue-600
                                       dark:data-[state=active]:text-blue-400 dark:data-[state=active]:border-blue-400
                                       focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-blue-400
                                       disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            From URL
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="computer" className="pt-4 focus:outline-none">
                        <FileUploader
                            onFilesSelected={handleFileUpload}
                            uploading={uploading}
                        />
                    </TabsContent>
                    <TabsContent value="url" className="pt-4 focus:outline-none">
                        <div className="mt-4 space-y-4">
                            <Input
                                type="url"
                                placeholder="Enter file URL (e.g., https://example.com/image.jpg)"
                                value={urlInput}
                                onChange={(e) => setUrlInput(e.target.value)}
                                className="w-full"
                                disabled={uploading}
                            />
                            <Button onClick={handleUrlUpload} className="w-full" disabled={!urlInput.trim() || uploading}>
                                {uploading && activeTab === 'url' ? 'Uploading...' : 'Upload from URL'}
                            </Button>
                        </div>
                    </TabsContent>
                </Tabs>

                <div className="mt-6 text-left">
                    <Button variant="outline" onClick={onClose} disabled={uploading}>
                        Cancel
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

export default UploadMediaModal;
