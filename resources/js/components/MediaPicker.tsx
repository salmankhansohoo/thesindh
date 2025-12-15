import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { X, Upload, Image, File, Search, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import axios from 'axios';

interface MediaItem {
  id: number;
  name: string;
  url: string;
  mime_type: string;
  size: number;
  alt?: string;
}

interface MediaPickerProps {
  value: MediaItem | MediaItem[] | null;
  onChange: (value: MediaItem | MediaItem[] | null) => void;
  multiple?: boolean;
  allowedTypes?: string[];
  label: string;
  required?: boolean;
  error?: string;
}

export default function MediaPicker({
  value,
  onChange,
  multiple = false,
  label,
  required = false,
  error
}: MediaPickerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [availableMedia, setAvailableMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('');

  const selectedMedia = multiple
    ? (Array.isArray(value) ? value : [])
    : (value && !Array.isArray(value) ? [value] : []);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedFolder) params.append('folder', selectedFolder);
      if (searchTerm) params.append('search', searchTerm);

      const response = await axios.get(`/api/media?${params.toString()}`);
      setAvailableMedia(response.data.data);
    } catch (error) {
      console.error('Failed to fetch media:', error);
      // Fallback to mock data for development
      setAvailableMedia([
        { id: 1, name: 'sample-image.jpg', url: '/placeholder.jpg', mime_type: 'image/jpeg', size: 1024000 },
        { id: 2, name: 'sample-document.pdf', url: '/placeholder.pdf', mime_type: 'application/pdf', size: 2048000 },
      ]);
    } finally {
      setLoading(false);
    }
  }, [selectedFolder, searchTerm]);

  useEffect(() => {
    if (isDialogOpen) {
      fetchMedia();
    }
  }, [isDialogOpen, fetchMedia]);

  const handleMediaSelect = (media: MediaItem) => {
    if (multiple) {
      const currentMedia = Array.isArray(value) ? value : [];
      const exists = currentMedia.find(m => m.id === media.id);

      if (exists) {
        // Remove if already selected
        const newMedia = currentMedia.filter(m => m.id !== media.id);
        onChange(newMedia.length > 0 ? newMedia : null);
      } else {
        // Add to selection
        onChange([...currentMedia, media]);
      }
    } else {
      onChange(media);
      setIsDialogOpen(false);
    }
  };

  const handleRemoveMedia = (mediaId: number) => {
    if (multiple) {
      const currentMedia = Array.isArray(value) ? value : [];
      const newMedia = currentMedia.filter(m => m.id !== mediaId);
      onChange(newMedia.length > 0 ? newMedia : null);
    } else {
      onChange(null);
    }
  };

  const isImage = (mimeType: string) => {
    return mimeType.startsWith('image/');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {label}
        {required && <Badge variant="destructive" className="text-xs">Required</Badge>}
      </Label>

      {/* Selected Media Display */}
      {selectedMedia.length > 0 && (
        <div className="space-y-2">
          {selectedMedia.map((media) => (
            <div key={media.id} className="flex items-center gap-3 p-3 border rounded-lg">
              <div className="flex-shrink-0">
                {isImage(media.mime_type) ? (
                  <img
                    src={media.url}
                    alt={media.alt || media.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                ) : (
                  <div className="w-12 h-12 bg-muted rounded flex items-center justify-center">
                    <File className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{media.name}</p>
                <p className="text-xs text-muted-foreground">
                  {media.mime_type} • {formatFileSize(media.size)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveMedia(media.id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Media Picker Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="w-full">
            <Upload className="h-4 w-4 mr-2" />
            {selectedMedia.length > 0
              ? `${multiple ? 'Add More' : 'Change'} Media`
              : 'Select Media'
            }
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Media</DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-auto">
            {/* Search and Filter */}
            <div className="space-y-4 p-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search media..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={selectedFolder} onValueChange={setSelectedFolder}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All folders" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All folders</SelectItem>
                    <SelectItem value="1">Images</SelectItem>
                    <SelectItem value="2">Documents</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Media Grid */}
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <span className="ml-2">Loading media...</span>
                </div>
              ) : availableMedia.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Image className="h-12 w-12 mx-auto mb-4" />
                  <p>No media found</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {availableMedia.map((media) => {
                    const isSelected = selectedMedia.some(m => m.id === media.id);
                    const isImage = media.mime_type.startsWith('image/');

                    return (
                      <div
                        key={media.id}
                        className={`border-2 rounded-lg p-2 cursor-pointer transition-colors ${
                          isSelected ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => handleMediaSelect(media)}
                      >
                        <div className="aspect-square bg-muted rounded mb-2 flex items-center justify-center overflow-hidden">
                          {isImage ? (
                            <img
                              src={media.url}
                              alt={media.alt || media.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <File className="h-8 w-8 text-muted-foreground" />
                          )}
                        </div>
                        <p className="text-xs font-medium truncate" title={media.name}>
                          {media.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(media.size)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
