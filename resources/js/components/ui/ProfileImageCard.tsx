import React from 'react';
import { motion } from 'framer-motion';
import { Pencil, X } from 'lucide-react';
import ProfileImageUpload from './ProfileImageUpload';

interface ProfileImageCardProps {
  value?: File | string | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  label?: string;
}

const ProfileImageCard: React.FC<ProfileImageCardProps> = ({ value, onChange, disabled, label }) => {
  const [showUpload, setShowUpload] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);

  // For preview
  let previewUrl: string | undefined;
  if (value instanceof File) {
    previewUrl = URL.createObjectURL(value);
  } else if (typeof value === 'string') {
    previewUrl = value;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-xs mx-auto md:mx-0 md:mr-8 mb-6 md:mb-0"
    >
      <div
        className="relative flex flex-col items-center justify-center bg-white/70 dark:bg-neutral-900/70 rounded-2xl shadow-xl p-6 backdrop-blur-md border border-muted-foreground/10"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="relative group mb-2">
          <motion.div
            key={previewUrl}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="overflow-hidden rounded-full border-4 border-white dark:border-neutral-800 shadow-lg"
            style={{ width: 144, height: 144, background: '#f3f4f6' }}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Profile Preview"
                className="object-cover w-full h-full"
                draggable={false}
              />
            ) : (
              <div className="flex items-center justify-center w-full h-full text-4xl text-muted-foreground bg-muted">
                <span role="img" aria-label="avatar">👤</span>
              </div>
            )}
            {/* Edit overlay */}
            <button
              type="button"
              className={`absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer ${disabled ? 'pointer-events-none' : ''}`}
              onClick={() => setShowUpload(true)}
              tabIndex={-1}
              aria-label="Change profile picture"
              disabled={disabled}
            >
              <Pencil className="h-7 w-7 text-white drop-shadow" />
            </button>
          </motion.div>
          {/* Remove button */}
          {previewUrl && !disabled && (
            <button
              type="button"
              className="absolute -top-2 -right-2 bg-white dark:bg-neutral-900 border border-muted-foreground/10 rounded-full p-1 shadow cursor-pointer hover:bg-red-50 hover:text-red-600 transition-colors"
              onClick={() => onChange(null)}
              aria-label="Remove profile picture"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="text-center">
          <div className="font-semibold text-sm mb-1">{label || 'Profile Picture'}</div>
          <div className="text-xs text-muted-foreground">JPG, PNG, GIF up to 2MB</div>
        </div>
        {/* Hidden upload dialog */}
        {showUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-6 max-w-sm w-full relative">
              <button
                type="button"
                className="absolute top-3 right-3 text-muted-foreground hover:text-destructive cursor-pointer"
                onClick={() => setShowUpload(false)}
                aria-label="Close upload dialog"
              >
                <X className="h-5 w-5" />
              </button>
              <ProfileImageUpload
                value={value}
                onChange={file => {
                  onChange(file);
                  setShowUpload(false);
                }}
                disabled={disabled}
              />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ProfileImageCard; 