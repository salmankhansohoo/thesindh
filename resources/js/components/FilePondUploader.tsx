import React from 'react';
import { FilePond, registerPlugin } from 'react-filepond';

// Import FilePond styles
import 'filepond/dist/filepond.min.css';
import 'filepond-plugin-image-preview/dist/filepond-plugin-image-preview.min.css';

// Import FilePond plugins
import FilePondPluginFileValidateType from 'filepond-plugin-file-validate-type';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import FilePondPluginFileValidateSize from 'filepond-plugin-file-validate-size';

// Register plugins
registerPlugin(
  FilePondPluginFileValidateType,
  FilePondPluginImagePreview,
  FilePondPluginFileValidateSize
);

// Define our own types for FilePond
interface FilePondFile {
  id: string;
  serverId?: string;
  origin?: number;
  file?: File;
}

interface FilePondUploaderProps {
  name: string;
  label: string;
  labelIdle?: string;
  acceptedFileTypes?: string[];
  maxFileSize?: string;
  allowMultiple?: boolean;
  maxFiles?: number;
  server: string | object;
  required?: boolean;
  onProcessFile?: (error: Error | null, file: FilePondFile) => void;
  onRemoveFile?: (error: Error | null, file: FilePondFile) => void;
  className?: string;
}

export default function FilePondUploader({
  name,
  label,
  labelIdle = 'Drop files here...',
  acceptedFileTypes = ['image/jpeg', 'image/png', 'application/pdf', 'image/x-icon'],
  maxFileSize = '5MB',
  allowMultiple = false,
  maxFiles = 1,
  server,
  required = false,
  onProcessFile,
  onRemoveFile,
  className = ''
}: FilePondUploaderProps) {
  const getFileTypeLabel = (type: string) => {
    return type.split('/')[1]?.toUpperCase() || type.toUpperCase();
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-gray-600 dark:text-gray-300">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
        <span className="text-xs text-gray-500 ml-2">
          ({acceptedFileTypes.map(getFileTypeLabel).join(', ')}
          {allowMultiple && ` - Max files: ${maxFiles}`})
        </span>
      </label>

      <div className="bg-white dark:bg-gray-800 rounded-lg">
        <FilePond
          name={name}
          allowMultiple={allowMultiple}
          maxFiles={maxFiles}
          acceptedFileTypes={acceptedFileTypes}
          maxFileSize={maxFileSize}
          server={server}
          labelIdle={labelIdle}
          credits={false}
          onprocessfile={onProcessFile}
          onremovefile={onRemoveFile}
          className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
        />
      </div>
    </div>
  );
}
