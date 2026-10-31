<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Route groups
    |--------------------------------------------------------------------------
    |
    | Visitors who aren't signed in get the "public" group: every route name
    | except the admin, page-builder and admin-API ones, so the public site
    | doesn't publish a map of the back office. Signed-in users get all routes.
    |
    */

    'groups' => [
        'public' => [
            '!admin.*',
            '!pagebuilder.*',
            '!api.media.*',
            '!api.relations.*',
            '!api.icons.sync',
            '!api.icons.check-and-sync',
            '!profile.*',
            '!password.edit',
            '!password.update',
            '!appearance',
        ],
    ],

];
