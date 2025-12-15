import React, { useState, useEffect } from 'react';
import Modal from '@/components/ui/modal'; // Assuming this is the path to your Modal component
import { toast } from 'sonner';
import CustomVideoPlayer from '@/components/ui/CustomVideoPlayer';

// Define a type for the keys of editable fields
type EditableMediaFieldKeys = 'name' | 'alt' | 'title' | 'caption';

// Define the structure of the editable fields
interface EditableFieldsState {
    name: string;
    alt: string;
    title: string;
    caption: string;
}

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
  folder?: any;
  preview_url?: string;
  extension?: string;
  storage_disk?: string;
  updated_at?: string;
  custom_properties?: any;
}

interface MediaDetailModalProps {
    mediaItem: MediaItem | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: (id: number, data: Partial<Pick<MediaItem, 'name' | 'alt' | 'title' | 'caption'>>) => void;
}

const MediaDetailModal: React.FC<MediaDetailModalProps> = ({
    mediaItem,
    isOpen,
    onClose,
    onUpdate,
}) => {
    const [editableFields, setEditableFields] = useState<EditableFieldsState>({
        name: '',
        alt: '',
        title: '',
        caption: '',
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        // Diagnostic log for onUpdate prop
        // if (isOpen && typeof onUpdate !== 'function') { // This check can be removed or kept for debugging
        //     console.warn('[MediaDetailModal] useEffect check: onUpdate prop is not a function. Type:', typeof onUpdate, 'Value:', onUpdate);
        // }

        if (mediaItem) {
            setEditableFields({
                name: mediaItem.name || '',
                alt: mediaItem.alt || '',
                title: mediaItem.title || '',
                caption: mediaItem.caption || '',
            });
        } else {
            setEditableFields({ name: '', alt: '', title: '', caption: '' });
        }
    }, [mediaItem, isOpen]); // Removed onUpdate from dependency array

    if (!mediaItem) {
        return null;
    }

    const handleCopyUrl = () => {
        if (mediaItem.url) {
            navigator.clipboard.writeText(mediaItem.url)
                .then(() => {
                    toast.success('URL copied to clipboard!');
                })
                .catch(err => {
                    toast.error('Failed to copy URL.');
                    console.error('Failed to copy URL: ', err);
                });
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target as { name: EditableMediaFieldKeys, value: string };
        setEditableFields(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveChanges = () => {
        console.log(`[MediaDetailModal] handleSaveChanges called. typeof onUpdate: ${typeof onUpdate}. Value:`, onUpdate);
        if (mediaItem) {
            if (typeof onUpdate === 'function') {
                setIsSaving(true);
                onUpdate(mediaItem.id, editableFields);
                setIsSaving(false);
                // If the parent (Index.tsx) doesn't close the modal automatically on success,
                // and you want it to close, you could call onClose() here.
                // However, typically Inertia redirects/refreshes will cause the parent to get new props,
                // and the modal closure is handled there or by the parent list view.
            } else {
                console.error('[MediaDetailModal] CRITICAL: onUpdate is NOT a function inside handleSaveChanges just before call. Value:', onUpdate);
                toast.error('Error: Could not save changes. Update handler is missing or invalid.');
                setIsSaving(false);
            }
        }
    };

    return (
        <Modal show={isOpen} onClose={onClose} title={`Media Details: ${mediaItem.name}`} maxWidth="full">
            <div className="bg-white dark:bg-gray-800 h-full flex flex-col">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 h-full flex-grow">
                    {/* Column 1: Preview */}
                    <div className="md:col-span-1 flex flex-col items-center justify-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg overflow-y-auto">
                        {mediaItem.mime_type && mediaItem.mime_type.startsWith('video/') && mediaItem.url ? (
                            <div className="w-full max-w-2xl">
                                <CustomVideoPlayer
                                    src={mediaItem.url}
                                    poster={mediaItem.preview_url}
                                    title={mediaItem.name}
                                    className="w-full min-h-[320px] max-h-[60vh]"
                                />
                            </div>
                        ) : mediaItem.mime_type === 'application/pdf' && mediaItem.url ? (
                            <iframe
                                src={mediaItem.url}
                                title={mediaItem.name}
                                className="w-full h-full min-h-[500px] rounded-md border border-gray-300 dark:border-gray-600"
                            />
                        ) : mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') ? (
                            <img
                                src={mediaItem.url}
                                alt={mediaItem.alt || mediaItem.name}
                                className="max-w-full max-h-full object-contain rounded-md shadow-lg"
                            />
                        ) : (
                            <div className="w-full h-64 bg-gray-200 dark:bg-gray-600 flex flex-col items-center justify-center rounded-md text-center p-4">
                                <svg className="w-16 h-16 text-gray-400 dark:text-gray-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
                                <span className="text-lg font-semibold text-gray-700 dark:text-gray-300 break-all">{mediaItem.name}</span>
                                <span className="text-sm text-gray-500 dark:text-gray-400">{mediaItem.extension?.toUpperCase()} File</span>
                            </div>
                        )}
                        {mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') && (mediaItem.width && mediaItem.height) && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                                Dimensions: {mediaItem.width} x {mediaItem.height} px
                            </p>
                        )}
                    </div>

                    {/* Column 2: Details & Actions */}
                    <div className="md:col-span-1 space-y-4 overflow-y-auto flex flex-col">
                        <div className="flex-grow space-y-4 pr-2"> {/* Added pr-2 for scrollbar spacing */}
                            <div>
                                {/* Name - Editable */}
                                <label htmlFor="media-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    id="media-name"
                                    value={editableFields.name}
                                    onChange={handleInputChange}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-sky-500 dark:focus:border-sky-500"
                                    title={editableFields.name}
                                />
                                {mediaItem.original_name && mediaItem.original_name !== mediaItem.name && (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1 break-all" title={mediaItem.original_name}>
                                        Original: {mediaItem.original_name}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-3 text-sm">
                                {/* Title - Editable */}
                                <EditableField label="Title" name="title" value={editableFields.title} onChange={handleInputChange} />
                                {/* Alt Text - Editable */}
                                <EditableField label="Alt Text" name="alt" value={editableFields.alt} onChange={handleInputChange} />
                                {/* Caption - Editable */}
                                <EditableField label="Caption" name="caption" value={editableFields.caption} onChange={handleInputChange} type="textarea" />

                                <hr className="dark:border-gray-600"/>
                                <DetailItem label="MIME Type" value={mediaItem.mime_type} />
                                <DetailItem label="Size" value={mediaItem.size_readable} />
                                {mediaItem.mime_type && mediaItem.mime_type.startsWith('image/') && mediaItem.width && mediaItem.height && (
                                    <DetailItem label="Dimensions" value={`${mediaItem.width} x ${mediaItem.height} px`} />
                                )}
                                <DetailItem label="Storage Disk" value={mediaItem.storage_disk} className="capitalize" />
                                <DetailItem
                                    label="URL"
                                    value={mediaItem.url}
                                    renderAs="readonlyInput"
                                    isPath={true}
                                    onCopyButtonClick={handleCopyUrl} // Pass the copy handler
                                />
                                <DetailItem label="Uploaded At" value={new Date(mediaItem.created_at || '').toLocaleString()} />
                                <DetailItem label="Last Modified" value={new Date(mediaItem.updated_at || '').toLocaleString()} />
                            </div>
                        </div>

                        <div className="mt-auto pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-end sm:space-x-3 space-y-3 sm:space-y-0 sticky bottom-0 bg-white dark:bg-gray-800 pb-4 pr-2"> {/* Made buttons sticky */}
                            <button
                                type="button"
                                onClick={handleSaveChanges}
                                className="w-full sm:w-auto inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800 disabled:opacity-50"
                                disabled={isSaving} // Disable button when saving
                            >
                                {isSaving ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-5 h-5 mr-2 -ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};

interface DetailItemProps {
    label: string;
    value?: string | number | null;
    isPath?: boolean;
    className?: string;
    renderAs?: 'text' | 'readonlyInput';
    onCopyButtonClick?: () => void; // Added prop for copy button click
}

// Props for the EditableField component
interface EditableFieldProps {
    label: string;
    name: EditableMediaFieldKeys; // Use the specific string literal type
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    type?: 'text' | 'textarea';
    className?: string;
}

const EditableField: React.FC<EditableFieldProps> = ({ label, name, value, onChange, type = 'text', className }) => {
    const commonInputProps = {
        name,
        id: `media-${name}`, // name is now guaranteed to be a string
        value: value || '', // Ensure value is not null/undefined for controlled components
        onChange,
        className: `mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-sky-500 dark:focus:border-sky-500 ${className || ''}`,
    };

    // Explicitly type props for textarea to avoid type conflicts
    const textAreaSpecificProps = {
        ...commonInputProps,
        rows: 3,
    };

    return (
        <div className="grid grid-cols-3 gap-2 items-center">
            <label htmlFor={`media-${name}`} className="font-medium text-gray-600 dark:text-gray-400">{label}:</label>
            <div className="sm:col-span-2">
                {type === 'textarea' ? (
                    <textarea {...textAreaSpecificProps} />
                ) : (
                    <input type="text" {...commonInputProps} />
                )}
            </div>
        </div>
    );
};

const DetailItem: React.FC<DetailItemProps> = ({ label, value, isPath = false, className, renderAs = 'text', onCopyButtonClick }) => {
    const stringValue = (value === null || typeof value === 'undefined') ? '' : String(value);

    if (stringValue === '' && !onCopyButtonClick) { // Also check onCopyButtonClick to ensure URL field always renders if it has a copy button
        return (
             <div className="grid grid-cols-3 gap-2 items-center">
                <dt className="font-medium text-gray-600 dark:text-gray-400">{label}:</dt>
                <dd className={`mt-1 text-gray-900 dark:text-gray-100 sm:mt-0 sm:col-span-2 ${className || ''}`}>-</dd>
            </div>
        );
    }
    return (
        <div className="grid grid-cols-3 gap-2 items-center">
            <dt className="font-medium text-gray-600 dark:text-gray-400">{label}:</dt>
            <dd className={`sm:col-span-2 ${className || ''}`}>
                {renderAs === 'readonlyInput' ? (
                    <div className="flex items-center space-x-2"> {/* Flex container for input and button */}
                        <input
                            type="text"
                            readOnly
                            value={stringValue}
                            className={`block w-full px-3 py-2 border border-gray-300 rounded-l-md shadow-sm sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-300 focus:ring-sky-500 focus:border-sky-500 ${isPath ? 'break-all' : ''}`}
                            onClick={(e) => (e.target as HTMLInputElement).select()} // Select text on click
                            title={stringValue} // Show full value on hover
                        />
                        {onCopyButtonClick && (
                            <button
                                type="button"
                                onClick={onCopyButtonClick}
                                className="inline-flex items-center justify-center px-3 py-2 border border-l-0 border-gray-300 rounded-r-md shadow-sm text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-200 dark:border-gray-500"
                                title="Copy URL"
                            >
                                <svg className="w-5 h-5 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                            </button>
                        )}
                    </div>
                ) : (
                    <span className={`text-gray-900 dark:text-gray-100 ${isPath ? 'break-all' : ''}`}>{stringValue}</span>
                )}
            </dd>
        </div>
    );
};

export default MediaDetailModal;

