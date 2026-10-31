<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

/**
 * Finds route('name') calls in the frontend whose name no Laravel route has.
 * Such a call throws in the browser when the page reaches it.
 */
class CheckRouteNames extends Command
{
    protected $signature = 'app:check-route-names {--path=resources/js : Folder to scan}';

    protected $description = 'Report route() names used in the frontend that no route defines';

    public function handle(): int
    {
        $known = collect(Route::getRoutes()->getRoutesByName())->keys()->flip();
        $unknown = [];

        foreach (File::allFiles(base_path($this->option('path'))) as $file) {
            if (! in_array($file->getExtension(), ['ts', 'tsx', 'js', 'jsx'], true) || $file->getFilename() === 'ziggy.js') {
                continue;
            }

            preg_match_all('/\broute\(\s*[\'"]([A-Za-z0-9_.\-]+)[\'"]/', $file->getContents(), $matches, PREG_OFFSET_CAPTURE);

            $lines = explode("\n", $file->getContents());

            foreach ($matches[1] as [$name, $offset]) {
                $line = substr_count($file->getContents(), "\n", 0, $offset) + 1;
                $isComment = preg_match('#^\s*(//|\*|/\*)#', $lines[$line - 1] ?? '');

                if (! $known->has($name) && ! $isComment) {
                    $unknown[] = [$name, $file->getRelativePathname().':'.$line];
                }
            }
        }

        if ($unknown === []) {
            $this->info('Every route name used in the frontend exists.');

            return self::SUCCESS;
        }

        $this->table(['Unknown route name', 'Used at'], $unknown);
        $this->error(count($unknown).' call(s) to route names that do not exist.');

        return self::FAILURE;
    }
}
