<?php

/*
|--------------------------------------------------------------------------
| System updates (Admin › Settings › Database updates)
|--------------------------------------------------------------------------
|
| Lets a super admin apply database updates from the browser instead of
| running `php artisan migrate` / `db:seed` on the server.
|
| Convention: anything a new release *needs* (new columns, required rows)
| belongs in a migration, so "Run updates" is always enough after deploying.
| Seeders listed here are only for restoring defaults on demand.
|
| Only the seeders below can ever be run from the web. Seeders that create
| users with default passwords or wipe saved settings are deliberately absent.
|
| mode:
|   'add'   – only creates what is missing; safe to run any time
|   'reset' – rewrites existing rows back to defaults; asks for confirmation
|
*/

return [

    'seeders' => [
        'navigation' => [
            'class' => Database\Seeders\NavigationSeeder::class,
            'label' => 'Navigation menus',
            'description' => 'Adds the default header and footer menus if they are missing.',
            'mode' => 'add',
        ],
        'media-folders' => [
            'class' => Database\Seeders\MediaFolderSeeder::class,
            'label' => 'Media folders',
            'description' => 'Creates the default media library folders.',
            'mode' => 'add',
        ],
        'teams' => [
            'class' => Database\Seeders\TeamsSeeder::class,
            'label' => 'Teams',
            'description' => 'Creates the default editorial teams.',
            'mode' => 'add',
        ],
        'fonts' => [
            'class' => Database\Seeders\FontSeeder::class,
            'label' => 'Font library',
            'description' => 'Registers font files found in public/fonts that are not in the library yet.',
            'mode' => 'add',
        ],
        'sindh-content-types' => [
            'class' => Database\Seeders\SindhFoundationContentTypesSeeder::class,
            'label' => 'History, Culture & Geography content types',
            'description' => 'Ensures the Sindh content types exist and adds any missing fields.',
            'mode' => 'add',
        ],
        'roles-permissions' => [
            'class' => Database\Seeders\RolePermissionSeeder::class,
            'label' => 'Roles & permissions',
            'description' => 'Adds new permissions and resets every built-in role back to its default permission set. Custom changes to built-in roles are lost.',
            'mode' => 'reset',
        ],
        'languages' => [
            'class' => Database\Seeders\LanguageSeeder::class,
            'label' => 'Languages',
            'description' => 'Restores the default languages, including which language is the default and which are active.',
            'mode' => 'reset',
        ],
        'cms-settings' => [
            'class' => Database\Seeders\CmsSettingSeeder::class,
            'label' => 'CMS settings',
            'description' => 'Restores CMS settings to their default values.',
            'mode' => 'reset',
        ],
        'required-pages' => [
            'class' => Database\Seeders\RequiredPagesSeeder::class,
            'label' => 'Required pages',
            'description' => 'Recreates required pages (privacy, terms…) and restores their default content.',
            'mode' => 'reset',
        ],
    ],

];
