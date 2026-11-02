<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [
        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'), // Changed from app to app/private for clarity
            'throw' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => env('APP_URL').'/storage',
            'visibility' => 'public',
            'throw' => false,
        ],

        // Backups kept on this server (Hostinger), outside the public web folder.
        'backups' => [
            'driver' => 'local',
            'root' => storage_path('app/backups'),
            'throw' => false,
        ],

        // Google Drive backups (driver registered in AppServiceProvider). Create an OAuth client in
        // Google Cloud, get a refresh token for the Drive account, and set these in .env.
        'google' => [
            'driver' => 'google',
            'clientId' => env('GOOGLE_DRIVE_CLIENT_ID'),
            'clientSecret' => env('GOOGLE_DRIVE_CLIENT_SECRET'),
            'refreshToken' => env('GOOGLE_DRIVE_REFRESH_TOKEN'),
            'folder' => env('GOOGLE_DRIVE_FOLDER', 'TheSindh backups'),
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
        ],

        'digitalocean' => [
            'driver' => 's3',
            'key' => env('DO_SPACES_KEY'),
            'secret' => env('DO_SPACES_SECRET'),
            'endpoint' => env('DO_SPACES_ENDPOINT'), // e.g., 'https://nyc3.digitaloceanspaces.com'
            'region' => env('DO_SPACES_REGION'),   // e.g., 'nyc3'
            'bucket' => env('DO_SPACES_BUCKET'),
            'visibility' => 'public', // Or 'private'
            'throw' => false,
        ],

        'backblaze' => [
            'driver' => 's3',
            'key' => env('B2_ACCESS_KEY_ID'),
            'secret' => env('B2_APPLICATION_KEY'),
            'region' => env('B2_REGION'), // e.g., 'us-west-001'
            'bucket' => env('B2_BUCKET_NAME'),
            'endpoint' => env('B2_ENDPOINT'), // e.g., 's3.us-west-001.backblazeb2.com'
            'visibility' => 'public',
            'throw' => false,
        ],

        'azure' => [
            'driver' => 'azure-blob-storage', // Placeholder, requires league/flysystem-azure-blob-storage and custom registration or specific driver name from package
            'name' => env('AZURE_STORAGE_NAME'),
            'key' => env('AZURE_STORAGE_KEY'),
            'container' => env('AZURE_STORAGE_CONTAINER'),
            'visibility' => 'public',
            'throw' => false,
        ],

        'gcs' => [
            'driver' => 'gcs', // Placeholder, requires league/flysystem-google-cloud-storage and custom registration or specific driver name from package
            'project_id' => env('GOOGLE_CLOUD_PROJECT_ID'),
            'key_file' => env('GOOGLE_CLOUD_KEY_FILE') ? base_path(env('GOOGLE_CLOUD_KEY_FILE')) : null, // Path to the JSON key file from project root
            'bucket' => env('GOOGLE_CLOUD_STORAGE_BUCKET'),
            'visibility' => 'public',
            'throw' => false,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    /*
    | Symbolic links are optional. For protected storage, files are served via
    | Laravel routes (/media/*, /storage/*). Run `php artisan storage:link` only
    | if you intentionally want direct public disk access (not recommended).
    */
    'links' => [
        // public_path('storage') => storage_path('app/public'),
    ],
];
