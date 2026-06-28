import React, { useState } from 'react';
import { MediaItem } from '@/pages/Admin/Media/Index';
import MediaDetailModal from './MediaDetailModal';

interface MediaListItemProps {
    mediaItem: MediaItem;
    onDelete: (id: number) => void;
    onEdit: (id: number) => void; // Keep for future use or remove if not planned
    onDownload: (id: number) => void; // Keep for future use or remove if not planned
    onClick: (mediaItem: MediaItem) => void;
}

const MediaListItem: React.FC<MediaListItemProps> = ({ mediaItem, onDelete, /*onEdit, onDownload,*/ onClick }) => {
    const handleDownloadClick = (event: React.MouseEvent) => {
        event.stopPropagation(); // Prevent row click
        if (mediaItem.url) {
            window.open(mediaItem.url, '_blank');
        } else {
            console.warn('Download URL not available for this item.');
        }
    };

    const handleDeleteClick = (event: React.MouseEvent) => {
        event.stopPropagation(); // Prevent row click
        onDelete(mediaItem.id);
    };

    const handleEditClick = (event: React.MouseEvent) => {
        event.stopPropagation(); // Prevent row click
        // router.visit(route('admin.media.edit', mediaItem.id));
        onClick(mediaItem);
        console.log("Edit button clicked for:", mediaItem.id); // Placeholder
    };

    return (
        <tr
            className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
            onClick={() => {
                console.log('[MediaListItem] Row clicked:', mediaItem.name);
                onClick(mediaItem);
            }}
        >
            <td className="p-2">
                {mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') ? (
                    <img src={mediaItem.url} alt={mediaItem.alt || mediaItem.name} className="h-16 w-16 object-contain rounded bg-muted p-0.5" />
                ) : (
                    <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 flex items-center justify-center rounded">
                        <span className="text-gray-500 dark:text-gray-400 text-xs">{mediaItem.extension}</span>
                    </div>
                )}
            </td>
            <td className="p-2 text-sm text-gray-900 dark:text-gray-200">
                <div className="font-semibold truncate" title={mediaItem.name}>{mediaItem.name}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{mediaItem.original_name}</div>
            </td>
            <td className="p-2 text-sm text-gray-700 dark:text-gray-300">{mediaItem.mime_type}</td>
            <td className="p-2 text-sm text-gray-700 dark:text-gray-300">{mediaItem.size_readable}</td>
            {mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') && mediaItem.width && mediaItem.height && (
                <td className="p-2 text-sm text-gray-700 dark:text-gray-300">{mediaItem.width}x{mediaItem.height}</td>
            )}
            {(!mediaItem.mime_type || !mediaItem.mime_type.startsWith('image/') || !mediaItem.width || !mediaItem.height) && (
                 <td className="p-2 text-sm text-gray-700 dark:text-gray-300">-</td>
            )}
            <td className="p-2 text-sm capitalize text-gray-700 dark:text-gray-300">{mediaItem.storage_disk}</td>
            <td className="p-2 text-sm truncate text-gray-700 dark:text-gray-300" title={mediaItem.title || ''}>{mediaItem.title || '-'}</td>
            <td className="p-2 text-sm truncate text-gray-700 dark:text-gray-300" title={mediaItem.alt || ''}>{mediaItem.alt || '-'}</td>
            <td className="p-2 text-sm truncate text-gray-700 dark:text-gray-300" title={mediaItem.caption || ''}>{mediaItem.caption || '-'}</td>
            <td className="p-2 text-sm text-gray-700 dark:text-gray-300">{new Date(mediaItem.created_at).toLocaleDateString()}</td>
            <td className="p-2">
                <div className="flex space-x-2">
                    <button
                        onClick={handleEditClick}
                        className="text-xs bg-blue-500 hover:bg-blue-600 text-white py-1 px-2 rounded"
                    >
                        Edit
                    </button>
                    <button
                        onClick={handleDownloadClick}
                        className="text-xs bg-green-500 hover:bg-green-600 text-white py-1 px-2 rounded"
                    >
                        Download
                    </button>
                    <button
                        onClick={handleDeleteClick}
                        className="text-xs bg-red-500 hover:bg-red-600 text-white py-1 px-2 rounded"
                    >
                        Delete
                    </button>
                </div>
            </td>
        </tr>
    );
};

interface MediaListViewProps {
    mediaItems: MediaItem[];
    onDelete: (id: number) => void;
    onUpdate: (id: number, data: Partial<Pick<MediaItem, 'name' | 'alt' | 'title' | 'caption'>>) => void; // Added onUpdate prop
}

const MediaListView: React.FC<MediaListViewProps> = ({ mediaItems, onDelete, onUpdate }) => {
    const [selectedMediaItem, setSelectedMediaItem] = useState<MediaItem | null>(null);

    const handleItemClick = (mediaItem: MediaItem) => {
        console.log('[MediaListView] handleItemClick called with:', mediaItem.name);
        setSelectedMediaItem(mediaItem);
    };

    const handleCloseModal = () => {
        console.log('[MediaListView] handleCloseModal called');
        setSelectedMediaItem(null);
    };

    if (!mediaItems || mediaItems.length === 0) {
        return <p className="text-gray-700 dark:text-gray-300">No media items found.</p>;
    }

    // console.log('[MediaListView] Rendering. Selected media item:', selectedMediaItem);

    return (
        <div className="overflow-x-auto">
            <table className="min-w-full bg-white dark:bg-gray-800 border dark:border-gray-700">
                <thead className="bg-gray-100 dark:bg-gray-700">
                    <tr>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Preview</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Name</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Type</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Size</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Dimensions</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Storage</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Title</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Alt Text</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Caption</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Uploaded</th>
                        <th className="p-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {mediaItems.map(item => (
                        <MediaListItem
                            key={item.uuid}
                            mediaItem={item}
                            onDelete={onDelete}
                            onEdit={() => { /* Placeholder */}}  // onEdit and onDownload are passed but not used in MediaListItem if edit navigates differently
                            onDownload={() => {/* Placeholder */}}
                            onClick={handleItemClick}
                        />
                    ))}
                </tbody>
            </table>
            {/* Simplified conditional rendering for the modal */}
            {selectedMediaItem && (
                <MediaDetailModal
                    isOpen={true} // If selectedMediaItem exists, modal should be open
                    onClose={handleCloseModal}
                    mediaItem={selectedMediaItem}
                    onUpdate={onUpdate} // Pass onUpdate to MediaDetailModal
                />
            )}
        </div>
    );
};

export default MediaListView;
