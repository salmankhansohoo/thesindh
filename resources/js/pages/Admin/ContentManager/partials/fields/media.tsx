import React from 'react';
import { FilePond, registerPlugin } from 'react-filepond';
import 'filepond/dist/filepond.min.css';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import 'filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css';

registerPlugin(FilePondPluginImagePreview);

interface MediaFieldProps {
  value: string | string[] | null | undefined;
  onChange: (files: string[]) => void;
  label?: string;
  error?: string;
  allowMultiple?: boolean;
  acceptedFileTypes?: string[];
  maxFileSize?: string;
}

const MediaField: React.FC<MediaFieldProps> = ({ value, onChange, label, error, allowMultiple = true, acceptedFileTypes, maxFileSize }) => {
  const [files, setFiles] = React.useState<any[]>([]);

  // Normalize value to always be an array
  const normalizedValue = React.useMemo(() => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') return [value];
    return [];
  }, [value]);

  React.useEffect(() => {
    // If value changes externally, update FilePond files
    setFiles(normalizedValue.map((url: string) => ({ source: url, options: { type: 'local' } })));
  }, [normalizedValue]);

  const handleUpdate = (fileItems: any[]) => {
    // Only keep uploaded file URLs
    const urls = fileItems
      .filter(item => item.serverId || item.source)
      .map(item => item.serverId || item.source);
    onChange(urls);
    setFiles(fileItems);
  };

  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-medium mb-1">{label}</label>}
      <FilePond
        files={files}
        onupdatefiles={handleUpdate}
        allowMultiple={allowMultiple}
        acceptedFileTypes={acceptedFileTypes}
        maxFileSize={maxFileSize}
        server={{
          // Configure your backend upload endpoint here
          process: {
            url: '/api/upload',
            method: 'POST',
            withCredentials: false,
            headers: {},
            timeout: 7000,
            onload: (response) => {
              // Return uploaded file URL from server response
              const res = JSON.parse(response);
              return res.url;
            },
            onerror: (response) => response.data,
          },
          revert: null,
        }}
        labelIdle='Drag & Drop your files or <span class="filepond--label-action">Browse</span>'
      />
      {normalizedValue.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {normalizedValue.map((url: string, idx: number) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="block">
              <img src={url} alt={`media-${idx}`} className="w-16 h-16 object-cover rounded border" />
            </a>
          ))}
        </div>
      )}
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </div>
  );
};

export default MediaField;
