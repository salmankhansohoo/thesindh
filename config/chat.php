<?php

return [
    // Seconds between checks for new chat messages (Admin › Settings › Integrations and system).
    // VITE_CHAT_POLLING_INTERVAL is read only as the fallback for older .env files.
    'polling_interval' => (int) env('VITE_CHAT_POLLING_INTERVAL', 5),
];
