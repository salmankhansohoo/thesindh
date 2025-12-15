<?php

namespace App\Enums;

enum StorageDiskType: string
{
    case LOCAL = 'local';
    case S3 = 's3';
    case DIGITALOCEAN_SPACES = 'digitalocean';
    case BACKBLAZE_B2 = 'backblaze';
    case AZURE_BLOB = 'azure';
    case GOOGLE_CLOUD_STORAGE = 'gcs';
    // Add other storage types here
    // case CUSTOM = 'custom'; // If you plan to allow fully custom named disks

    public function label(): string
    {
        return match ($this) {
            self::LOCAL => 'Local Storage',
            self::S3 => 'Amazon S3',
            self::DIGITALOCEAN_SPACES => 'DigitalOcean Spaces',
            self::BACKBLAZE_B2 => 'Backblaze B2',
            self::AZURE_BLOB => 'Azure Blob Storage',
            self::GOOGLE_CLOUD_STORAGE => 'Google Cloud Storage',
            // self::CUSTOM => 'Custom Disk',
        };
    }

    public static function toArray(): array
    {
        return array_column(self::cases(), 'value');
    }

    public static function forSelect(): array
    {
        return array_map(fn($case) => ['value' => $case->value, 'label' => $case->label()], self::cases());
    }
}
