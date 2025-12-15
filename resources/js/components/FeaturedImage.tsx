import React, { useRef } from 'react';
import { FilePond, registerPlugin } from 'react-filepond';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import FilePondPluginFileValidateType from 'filepond-plugin-file-validate-type';
import FilePondPluginFileValidateSize from 'filepond-plugin-file-validate-size';
import 'filepond/dist/filepond.min.css';
import 'filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Image, Upload, X, Eye } from 'lucide-react';

registerPlugin(
  FilePondPluginImagePreview,
  FilePondPluginFileValidateType,
  FilePondPluginFileValidateSize
);

interface FeaturedImageProps {
  value: string | null;
  onChange: (value: string | null) => void;
  required?: boolean;
  error?: string;
}

export default function FeaturedImage({ value, onChange, required = false, error }: FeaturedImageProps) {
  const pondRef = useRef<any>(null);

  const files = value
    ? [
        {
          source: value,
          options: {
            type: 'local' as const,
          },
        },
      ]
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <div className="p-2 bg-blue-500 rounded-lg">
            <Image className="h-5 w-5 text-white" />
          </div>
          <span>Featured Image</span>
          {required && (
            <Badge variant="destructive" className="text-xs">
              Required
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <FilePond
          ref={pondRef}
          files={files}
          allowMultiple={false}
          allowImagePreview={true}
          acceptedFileTypes={["image/*"]}
          maxFileSize="5MB"
          labelIdle={
            '<div class="flex flex-col items-center justify-center text-center h-full">' +
            '<div class="text-lg font-medium">Drop image here</div>' +
            '<span class="text-sm text-gray-500 mt-1">or click to browse</span>' +
            '<div class="text-xs text-gray-400 mt-2">JPG, PNG • Max 5MB</div>' +
            '</div>'
          }
          onupdatefiles={fileItems => {
            if (fileItems.length > 0) {
              const file = fileItems[0].file as File;
              if (file) {
                const url = URL.createObjectURL(file);
                onChange(url);
              }
            } else {
              onChange(null);
            }
          }}
          onremovefile={() => {
            onChange(null);
          }}
          stylePanelAspectRatio="1"
          imagePreviewHeight={200}
          className="rounded-lg border-2 border-dashed border-blue-300 hover:border-blue-400 transition-colors bg-blue-50"
          required={required}
          credits={false}
          name="featured_image"
          server={{
            process: {
              url: '/api/media/upload',
              method: 'POST',
              headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
              },
              onload: (response) => {
                onChange(response);
                return response;
              },
              onerror: (response) => {
                console.error('Upload error:', response);
                return response;
              },
            },
          }}
        />

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium mb-2">Image Guidelines</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• High resolution (1200×1200px minimum)</li>
            <li>• Square format recommended</li>
            <li>• Keep file size under 5MB</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
} 