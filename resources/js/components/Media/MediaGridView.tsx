import React, { useState } from 'react';
import { MediaItem } from '@/pages/Admin/Media/Index';
import MediaDetailModal from './MediaDetailModal';

interface MediaGridItemProps {
    mediaItem: MediaItem;
    onDelete: (id: number) => void;
    onClick: (mediaItem: MediaItem) => void;
}

const MediaGridItem: React.FC<MediaGridItemProps> = ({ mediaItem, onDelete, onClick }) => {
    const handleDownloadClick = (event: React.MouseEvent) => {
        event.stopPropagation();
        if (mediaItem.url) {
            window.open(mediaItem.url, '_blank');
        } else {
            console.warn('Download URL not available for this item.');
        }
    };

    const handleDeleteClick = (event: React.MouseEvent) => {
        event.stopPropagation();
        onDelete(mediaItem.id);
    };

    const handleEditClick = (event: React.MouseEvent) => {
        event.stopPropagation();
        onClick(mediaItem);
    };

    return (
        <div
            className="border rounded-lg p-3 shadow hover:shadow-md transition-shadow cursor-pointer dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700 flex flex-col justify-between"
            onClick={() => {
                onClick(mediaItem);
            }}
        >
            <div>
                <div className="mb-2 flex aspect-square w-full items-center justify-center rounded bg-gray-100 p-1 dark:bg-gray-700">
                    {mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') ? (
                        <img src={mediaItem.url} alt={mediaItem.alt || mediaItem.name} className="max-h-full max-w-full object-contain rounded" />
                    ) : mediaItem.mime_type && mediaItem.mime_type.startsWith('video/') ? (
                        <video
                            src={mediaItem.url}
                            className="max-h-full max-w-full object-contain rounded"
                            muted
                            playsInline
                            preload="metadata"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center rounded bg-gray-200 dark:bg-gray-600">
                            <span className="text-gray-500 dark:text-gray-400 text-2xl font-bold">{mediaItem.extension?.toUpperCase()}</span>
                        </div>
                    )}
                </div>
                <h3 className="text-sm font-semibold truncate dark:text-white" title={mediaItem.name}>{mediaItem.name}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">{mediaItem.size_readable}</p>
                {mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') && mediaItem.width && mediaItem.height && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">{mediaItem.width}x{mediaItem.height}</p>
                )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 justify-start">
                <button
                    onClick={handleEditClick}
                    className="text-xs bg-blue-500 hover:bg-blue-600 text-white py-1 px-2 rounded grow sm:grow-0"
                >
                    Edit
                </button>
                <button
                    onClick={handleDownloadClick}
                    className="text-xs bg-green-500 hover:bg-green-600 text-white py-1 px-2 rounded grow sm:grow-0"
                >
                    Download
                </button>
                <button
                    onClick={handleDeleteClick}
                    className="text-xs bg-red-500 hover:bg-red-600 text-white py-1 px-2 rounded grow sm:grow-0"
                >
                    Delete
                </button>
            </div>
        </div>
    );
};

interface MediaGridViewProps {
    mediaItems: MediaItem[];
    onDelete: (id: number) => void;
    onUpdate: (id: number, data: Partial<Pick<MediaItem, 'name' | 'alt' | 'title' | 'caption'>>) => void;
}

const MediaGridView: React.FC<MediaGridViewProps> = ({ mediaItems, onDelete, onUpdate }) => {
    const [selectedMediaItem, setSelectedMediaItem] = useState<MediaItem | null>(null);

    const handleItemClick = (mediaItem: MediaItem) => {
        setSelectedMediaItem(mediaItem);
    };

    const handleCloseModal = () => {
        setSelectedMediaItem(null);
    };

    if (!mediaItems || mediaItems.length === 0) {
        return <p className="text-gray-700 dark:text-gray-300">No media items found.</p>;
    }

    return (
        <>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
                {mediaItems.map(item => (
                    <MediaGridItem
                        key={item.uuid}
                        mediaItem={item}
                        onDelete={onDelete}
                        onClick={handleItemClick}
                    />
                ))}
            </div>
            {selectedMediaItem && (
                <MediaDetailModal
                    isOpen={true}
                    onClose={handleCloseModal}
                    mediaItem={selectedMediaItem}
                    onUpdate={onUpdate}
                />
            )}
        </>
    );
};

export default MediaGridView;
