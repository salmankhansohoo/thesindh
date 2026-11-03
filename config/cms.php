<?php

return [
    // Phase 3: when on, the admin and the public site read and write the shared entries tables
    // instead of the old content_* tables. Switched in Admin › Settings › Integrations and system,
    // after `php artisan cms:migrate-entries` and `cms:verify-entries`.
    'shared_entries' => false,
];
