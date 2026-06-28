import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModernToggle } from '@/components/ui/modern-toggle';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Settings,
  Upload,
  Image,
  Zap,
  RotateCcw,
  Camera,
  Gauge
} from 'lucide-react';

interface MediaSettingsProps {
  uploadSettings: {
    responsive_friendly_upload: boolean;
    max_file_size: number;
    allowed_file_types: string[];
  };
  optimizationSettings: {
    size_optimization: boolean;
    auto_orientation: boolean;
    image_quality: number;
    generate_thumbnails: boolean;
    thumbnail_sizes: {
      small: { width: number; height: number };
      medium: { width: number; height: number };
      large: { width: number; height: number };
    };
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  auth: any;
}

export default function MediaSettings({ uploadSettings, optimizationSettings, auth }: MediaSettingsProps) {
  const [data, setData] = useState({
    ...uploadSettings,
    ...optimizationSettings,
  });
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    router.put(route('admin.media-settings.update'), data as any, {
      onSuccess: () => {
        setProcessing(false);
      },
      onError: (errors) => {
        setProcessing(false);
        setErrors(errors);
      },
    });
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all media settings to defaults?')) {
      setProcessing(true);
      router.post(route('admin.media-settings.reset'), {}, {
        onSuccess: () => {
          setProcessing(false);
        },
        onError: () => {
          setProcessing(false);
        },
      });
    }
  };

  const addFileType = () => {
    const newType = prompt('Enter file extension (e.g., jpg):');
    if (newType && !data.allowed_file_types.includes(newType.toLowerCase())) {
      setData({
        ...data,
        allowed_file_types: [...data.allowed_file_types, newType.toLowerCase()],
      });
    }
  };

  const removeFileType = (type: string) => {
    setData({
      ...data,
      allowed_file_types: data.allowed_file_types.filter(t => t !== type),
    });
  };

  const updateThumbnailSize = (size: string, dimension: 'width' | 'height', value: number) => {
    setData({
      ...data,
      thumbnail_sizes: {
        ...data.thumbnail_sizes,
        [size]: {
          ...data.thumbnail_sizes[size as keyof typeof data.thumbnail_sizes],
          [dimension]: value,
        },
      },
    });
  };

  const breadcrumbs = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Settings', href: route('admin.settings.index') },
    { title: 'Media Settings', href: route('admin.media-settings.index') },
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
      <Head title="Media Settings" />

      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Image className="h-8 w-8" />
              Media Settings
            </h1>
            <p className="text-muted-foreground mt-1">
              Configure media library upload and optimization settings
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleReset} disabled={processing}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Upload Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Responsive Friendly Upload */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="responsive_friendly_upload" className="text-base">
                    Responsive Friendly Upload
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Enable responsive image uploads with automatic resizing
                  </p>
                </div>
                <ModernToggle
                  id="responsive_friendly_upload"
                  checked={data.responsive_friendly_upload}
                  onCheckedChange={(checked) =>
                    setData({ ...data, responsive_friendly_upload: checked })
                  }
                />
              </div>

              <Separator />

              {/* Max File Size */}
              <div className="space-y-2">
                <Label htmlFor="max_file_size">Maximum File Size (MB)</Label>
                <Input
                  id="max_file_size"
                  type="number"
                  min="1"
                  max="100"
                  value={data.max_file_size}
                  onChange={(e) =>
                    setData({ ...data, max_file_size: parseInt(e.target.value) || 10 })
                  }
                  className="max-w-xs"
                />
                {errors.max_file_size && (
                  <p className="text-sm text-red-600">{errors.max_file_size}</p>
                )}
              </div>

              {/* Allowed File Types */}
              <div className="space-y-3">
                <Label>Allowed File Types</Label>
                <div className="flex flex-wrap gap-2">
                  {data.allowed_file_types.map((type) => (
                    <Badge
                      key={type}
                      variant="secondary"
                      className="cursor-pointer hover:bg-red-100 hover:text-red-800"
                      onClick={() => removeFileType(type)}
                    >
                      {type} ×
                    </Badge>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addFileType}
                  >
                    Add Type
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Click on a file type to remove it
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Optimization Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Optimization Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Size Optimization */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="size_optimization" className="text-base flex items-center gap-2">
                    <Zap className="h-4 w-4" />
                    Size Optimization
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically optimize file sizes during upload
                  </p>
                </div>
                <ModernToggle
                  id="size_optimization"
                  checked={data.size_optimization}
                  onCheckedChange={(checked) =>
                    setData({ ...data, size_optimization: checked })
                  }
                />
              </div>

              <Separator />

              {/* Auto Orientation */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="auto_orientation" className="text-base flex items-center gap-2">
                    <Camera className="h-4 w-4" />
                    Auto Orientation
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically correct image orientation based on EXIF data
                  </p>
                </div>
                <ModernToggle
                  id="auto_orientation"
                  checked={data.auto_orientation}
                  onCheckedChange={(checked) =>
                    setData({ ...data, auto_orientation: checked })
                  }
                />
              </div>

              <Separator />

              {/* Image Quality */}
              <div className="space-y-2">
                <Label htmlFor="image_quality" className="flex items-center gap-2">
                  <Gauge className="h-4 w-4" />
                  Image Quality ({data.image_quality}%)
                </Label>
                <Input
                  id="image_quality"
                  type="range"
                  min="1"
                  max="100"
                  value={data.image_quality}
                  onChange={(e) =>
                    setData({ ...data, image_quality: parseInt(e.target.value) })
                  }
                  className="max-w-md"
                />
                <p className="text-sm text-muted-foreground">
                  Higher values mean better quality but larger file sizes
                </p>
                {errors.image_quality && (
                  <p className="text-sm text-red-600">{errors.image_quality}</p>
                )}
              </div>

              <Separator />

              {/* Generate Thumbnails */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="generate_thumbnails" className="text-base">
                    Generate Thumbnails
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically create thumbnail versions of uploaded images
                  </p>
                </div>
                <ModernToggle
                  id="generate_thumbnails"
                  checked={data.generate_thumbnails}
                  onCheckedChange={(checked) =>
                    setData({ ...data, generate_thumbnails: checked })
                  }
                />
              </div>

              {/* Thumbnail Sizes */}
              {data.generate_thumbnails && (
                <div className="space-y-4 pl-4 border-l-2 border-muted">
                  <Label className="text-base">Thumbnail Sizes</Label>
                  {Object.entries(data.thumbnail_sizes).map(([size, dimensions]) => (
                    <div key={size} className="grid grid-cols-3 gap-4 items-center">
                      <Label className="capitalize font-medium">{size}</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          placeholder="Width"
                          value={dimensions.width}
                          onChange={(e) =>
                            updateThumbnailSize(size, 'width', parseInt(e.target.value) || 0)
                          }
                          className="w-20"
                        />
                        <span className="text-muted-foreground">×</span>
                        <Input
                          type="number"
                          placeholder="Height"
                          value={dimensions.height}
                          onChange={(e) =>
                            updateThumbnailSize(size, 'height', parseInt(e.target.value) || 0)
                          }
                          className="w-20"
                        />
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {dimensions.width}×{dimensions.height}px
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button type="submit" disabled={processing}>
              <Settings className="h-4 w-4 mr-2" />
              {processing ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
