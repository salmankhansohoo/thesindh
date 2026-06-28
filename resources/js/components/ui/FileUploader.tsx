import React, { useCallback, useState } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Upload, X, CheckCircle, File as FileIcon, Image as ImageIcon } from 'lucide-react';
import axios, { isAxiosError } from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface FileUploaderProps {
  uploadUrl: string;
  folderId?: number;
  accept?: Record<string, string[]>;
  allowedExtensions?: string[];
  maxSize?: number;
  maxSizeLabel?: string;
  onComplete?: (result: { successCount: number; errorCount: number }) => void;
  onFileUploaded?: () => void;
}

interface UploadingFile {
  id: string;
  file: File;
  previewUrl?: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error' | 'canceled';
  error?: string;
  abortController?: AbortController;
}

export default function FileUploader({
  uploadUrl,
  folderId,
  accept,
  allowedExtensions = [],
  maxSize = 10 * 1024 * 1024,
  maxSizeLabel,
  onComplete,
  onFileUploaded,
}: FileUploaderProps) {
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const uploadingCount = files.filter(f => f.status === 'uploading').length;
  const displayMaxSize = maxSizeLabel ?? `${(maxSize / 1024 / 1024).toFixed(0)}MB`;
  const allowedTypesLabel = allowedExtensions.length > 0
    ? allowedExtensions.map((ext) => ext.toUpperCase()).join(', ')
    : 'images, videos, and documents';

  const resolveUploadError = useCallback((error: unknown, fileName?: string): string => {
    if (isAxiosError(error)) {
      const status = error.response?.status;
      const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;

      if (status === 413) {
        return data?.message || `File is too large. Maximum upload size is ${displayMaxSize}.`;
      }

      if (status === 422 && data?.errors) {
        const messages = Object.values(data.errors).flat().filter(Boolean);
        if (messages.length > 0) {
          return messages.join(' ');
        }
      }

      if (typeof data?.message === 'string' && data.message) {
        return data.message;
      }
    }

    if (fileName) {
      return `"${fileName}" could not be uploaded. Please try again.`;
    }

    return 'Upload failed. Please try again.';
  }, [displayMaxSize]);

  const onDropRejected = useCallback((rejections: FileRejection[]) => {
    rejections.forEach(({ file, errors }) => {
      const tooLarge = errors.some((entry) => entry.code === 'file-too-large');
      const invalidType = errors.some((entry) => entry.code === 'file-invalid-type');

      if (tooLarge) {
        toast.error(`"${file.name}" is too large. Maximum upload size is ${displayMaxSize}.`);
        return;
      }

      if (invalidType) {
        toast.error(`"${file.name}" is not an allowed file type. Allowed types: ${allowedTypesLabel}.`);
        return;
      }

      toast.error(`"${file.name}" could not be uploaded.`);
    });
  }, [allowedTypesLabel, displayMaxSize]);

  // Generate preview for images
  const createPreview = (file: File) => {
    if (file.type.startsWith('image/')) {
      return URL.createObjectURL(file);
    }
    return undefined;
  };

  // Remove file (before upload or after error/success/cancel)
  const removeFile = (fileId: string) => {
    setFiles(prev => {
      const file = prev.find(f => f.id === fileId);
      if (file && file.abortController) {
        file.abortController.abort();
      }
      return prev.filter(f => f.id !== fileId);
    });
  };

  // Clear all files
  const clearAll = () => {
    setFiles(prev => {
      prev.forEach(f => f.abortController?.abort());
      return [];
    });
  };

  // Upload files sequentially
  const uploadFilesSequentially = useCallback(async (fileObjs: UploadingFile[]) => {
    let successCount = 0;
    let errorCount = 0;

    for (const fileObj of fileObjs) {
      // Skip already uploaded or canceled files
      if (fileObj.status !== 'pending') continue;
      await new Promise<void>((resolve) => {
        const abortController = new AbortController();
        setFiles(prev => prev.map(f => f.id === fileObj.id ? { ...f, status: 'uploading', progress: 0, abortController } : f));
        const formData = new FormData();
        formData.append('media[]', fileObj.file);
        if (folderId) {
          formData.append('folder_id', folderId.toString());
        }
        axios.post(uploadUrl, formData, {
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
          signal: abortController.signal,
          onUploadProgress: (progressEvent) => {
            const percent = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
            setFiles(prev => prev.map(f => f.id === fileObj.id ? { ...f, progress: percent } : f));
          },
        })
          .then(() => {
            successCount += 1;
            setFiles(prev => prev.map(f => f.id === fileObj.id ? { ...f, progress: 100, status: 'success' } : f));
            if (onFileUploaded) onFileUploaded();
            resolve();
          })
          .catch((e) => {
            errorCount += 1;
            const errorMsg = resolveUploadError(e, fileObj.file.name);
            setFiles(prev => prev.map(f => f.id === fileObj.id ? { ...f, status: 'error', error: errorMsg } : f));
            toast.error(errorMsg);
            resolve();
          });
      });
    }
    if (onComplete) onComplete({ successCount, errorCount });
  }, [uploadUrl, folderId, onComplete, onFileUploaded, resolveUploadError]);

  // Dropzone logic
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadingFile[] = acceptedFiles.map(file => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      previewUrl: createPreview(file),
      progress: 0,
      status: 'pending',
    }));
    setFiles(prev => {
      const allFiles = [...prev, ...newFiles];
      // Start sequential upload for new files
      uploadFilesSequentially(newFiles);
      return allFiles;
    });
  }, [uploadFilesSequentially]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept,
    maxSize,
    multiple: true,
    disabled: uploadingCount > 0,
  });

  // File card animation variants
  const cardVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 20 },
  };

  return (
    <div>
      {/* Drop area */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors bg-white/70 dark:bg-neutral-900/70 shadow-xl backdrop-blur-md ${
          isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
        } ${uploadingCount > 0 ? 'opacity-60 pointer-events-none' : ''}`}
        style={{ minHeight: 180 }}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        {isDragActive ? (
          <motion.p className="text-lg" initial={{ scale: 0.95 }} animate={{ scale: 1.05 }}>
            Drop files here...
          </motion.p>
        ) : (
          <div>
            <p className="text-lg mb-2">Drag & drop files here, or click to browse</p>
            <p className="text-sm text-gray-500">Allowed types: {allowedTypesLabel} — up to {displayMaxSize}</p>
          </div>
        )}
      </div>

      {/* File cards */}
      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-6 max-h-[300px] overflow-y-auto pr-2"
            style={{ minHeight: 0 }}
          >
            {files.map(({ id, file, previewUrl, progress, status, error }, idx) => (
              <motion.div
                key={id}
                variants={cardVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                layout
                className={`relative bg-white/90 dark:bg-neutral-900/90 rounded-xl shadow-lg p-2 flex flex-col items-center border border-neutral-200 dark:border-neutral-800 transition-all ${status === 'error' ? 'border-red-400' : status === 'success' ? 'border-green-400' : status === 'canceled' ? 'border-yellow-400' : ''}`}
                style={{ minHeight: 80 }}
              >
                {/* Remove/cancel button */}
                <button
                  type="button"
                  className="absolute top-1 right-1 bg-white/80 dark:bg-neutral-900/80 rounded-full p-1 shadow hover:bg-red-100 hover:text-red-600 transition-colors z-10 cursor-pointer disabled:cursor-not-allowed"
                  onClick={() => removeFile(id)}
                  aria-label={status === 'uploading' ? 'Cancel upload' : 'Remove file'}
                  disabled={status === 'success'}
                >
                  <X className="h-4 w-4" />
                </button>
                {/* Preview or icon */}
                <div className="w-12 h-12 mb-1 flex items-center justify-center rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                  {previewUrl ? (
                    <img src={previewUrl} alt={file.name} className="w-full h-full object-cover" />
                  ) : file.type.startsWith('image/') ? (
                    <ImageIcon className="h-6 w-6 text-neutral-400" />
                  ) : (
                    <FileIcon className="h-6 w-6 text-neutral-400" />
                  )}
                </div>
                <div className="w-full text-center">
                  <div className="font-medium text-xs truncate" title={file.name}>{file.name}</div>
                  <div className="text-xs text-neutral-500 mb-1">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                </div>
                {/* Progress bar */}
                <div className="w-full mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className={`h-2 rounded-full ${status === 'error' ? 'bg-red-500' : status === 'success' ? 'bg-green-500' : status === 'canceled' ? 'bg-yellow-500' : 'bg-blue-600'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.4 }}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className={status === 'error' ? 'text-red-500' : status === 'success' ? 'text-green-600' : status === 'canceled' ? 'text-yellow-600' : 'text-neutral-500'}>
                      {status === 'success' && <><CheckCircle className="inline h-4 w-4 mr-1" />Uploaded</>}
                      {status === 'error' && <>{error || 'Error'}</>}
                      {status === 'uploading' && 'Uploading...'}
                      {status === 'pending' && 'Queued'}
                      {status === 'canceled' && 'Canceled'}
                    </span>
                    <span>{progress}%</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear All button */}
      {files.length > 0 && (
        <div className="flex gap-2 mt-6 justify-end">
          <button
            type="button"
            className="px-4 py-2 rounded-lg bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-semibold shadow hover:bg-neutral-300 dark:hover:bg-neutral-700 transition cursor-pointer disabled:cursor-not-allowed"
            onClick={clearAll}
            disabled={uploadingCount > 0}
          >
            Clear All
          </button>
        </div>
      )}
    </div>
  );
} 