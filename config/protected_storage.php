<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Protect media library files
    |--------------------------------------------------------------------------
    |
    | When enabled, /media/* URLs require authentication, a valid signature,
    | or an authorized session. Unsigned URLs will not work for guests.
    |
    */
    'protect_media' => env('PROTECT_MEDIA_STORAGE', true),

    /*
    |--------------------------------------------------------------------------
    | Signed URL lifetime (days)
    |--------------------------------------------------------------------------
    */
    'signed_url_days' => (int) env('MEDIA_SIGNED_URL_DAYS', 30),

    /*
    |--------------------------------------------------------------------------
    | Public storage prefixes
    |--------------------------------------------------------------------------
    |
    | Files under these paths inside storage/app/public may be served without
    | authentication (e.g. site branding, web fonts).
    |
    */
    'public_prefixes' => [
        'fonts/',
        'personalisation/',
    ],

    /*
    |--------------------------------------------------------------------------
    | Protected storage prefixes
    |--------------------------------------------------------------------------
    |
    | Files under these paths require authentication and permission.
    |
    */
    'protected_prefixes' => [
        'media/',
        'uploads/',
    ],

];
