import React, { useState, useCallback, DragEvent, ChangeEvent } from 'react';

interface FileUploaderProps {
    onFilesSelected: (files: FileList) => void;
    uploading: boolean;
    accept?: string;
    multiple?: boolean;
    id?: string;
    className?: string;
    dragAreaClassName?: string;
    textClassName?: string;
    browseButtonText?: string;
    dragDropText?: string;
    uploadingText?: string;
}

const FileUploader: React.FC<FileUploaderProps> = ({
    onFilesSelected,
    uploading,
    accept = "image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt",
    multiple = true,
    id = "fileUploadInput",
    className = "",
    dragAreaClassName = "mt-4 px-8 py-20 border-2 border-dashed rounded-md text-center cursor-pointer",
    textClassName = "text-gray-500 dark:text-gray-400",
    browseButtonText = "Browse files",
    dragDropText = "Drag & Drop here or",
    uploadingText = "Uploading...",
}) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            onFilesSelected(event.target.files);
        }
    };

    const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (!uploading && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFilesSelected(e.dataTransfer.files);
            e.dataTransfer.clearData();
        }
    }, [uploading, onFilesSelected]);

    const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!uploading) {
            setIsDragging(true);
        }
    };

    const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!uploading) {
            setIsDragging(false);
        }
    };

    const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleClick = () => {
        if (!uploading) {
            document.getElementById(id)?.click();
        }
    };

    const baseDragAreaStyle = isDragging
        ? 'border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-slate-700'
        : 'border-gray-300 hover:border-gray-400 dark:border-gray-600 dark:hover:border-gray-500';

    const finalDragAreaClassName = `${dragAreaClassName} ${baseDragAreaStyle} ${uploading ? 'opacity-50 cursor-not-allowed' : ''} ${className}`;

    return (
        <div
            className={finalDragAreaClassName}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick();}}
            aria-disabled={uploading}
            aria-label={dragDropText}
        >
            <input
                type="file"
                id={id}
                multiple={multiple}
                className="hidden"
                onChange={handleFileChange}
                accept={accept}
                disabled={uploading}
            />
            {uploading ? (
                <p className={`${textClassName} flex items-center justify-center`}>
                    <svg className="animate-spin h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {uploadingText}
                </p>
            ) : (
                <p className={textClassName}>
                    {dragDropText}{' '}
                    <span className="text-blue-500 dark:text-blue-400 font-semibold">
                        {browseButtonText}
                    </span>
                </p>
            )}
        </div>
    );
};

export default FileUploader;
