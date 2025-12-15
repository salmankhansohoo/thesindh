import React, { useRef } from 'react';
import { FilePond, registerPlugin } from 'react-filepond';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import 'filepond/dist/filepond.min.css';
import 'filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css';

registerPlugin(FilePondPluginImagePreview);

interface ProfileImageUploadProps {
  value?: File | string | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}

const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({ value, onChange, disabled }) => {
  const pondRef = useRef<any>(null);

  // FilePond expects an array of files or { source, options }
  const files: (File | { source: string; options: { type: 'local' } })[] = value
    ? typeof value === 'string'
      ? [
          {
            source: value,
            options: {
              type: 'local',
            },
          },
        ]
      : [value]
    : [];

  return (
    <div className="w-full max-w-xs mx-auto">
      <FilePond
        ref={pondRef}
        files={files}
        allowMultiple={false}
        allowImagePreview={true}
        acceptedFileTypes={["image/*"]}
        labelIdle='<span class="filepond--label-action">Browse</span> or drag & drop'
        onupdatefiles={fileItems => {
          if (fileItems.length > 0) {
            const file = fileItems[0].file as File;
            onChange(file || null);
          } else {
            onChange(null);
          }
        }}
        disabled={disabled}
        stylePanelAspectRatio="1"
        imagePreviewHeight={120}
        className="rounded-2xl bg-white/80 dark:bg-neutral-900/80 shadow-lg border-none filepond--root-modern"
        required={false}
        credits={false}
        name="profile_image"
      />
    </div>
  );
};

export default ProfileImageUpload; 