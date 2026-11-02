<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GlobalSetting;
use App\Services\BackupDestinations;
use App\Traits\HasPermissionChecking;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Throwable;

use function Illuminate\Support\defer;

/**
 * Backups of the database and uploaded files (spatie/laravel-backup) to this server, Google Drive
 * and S3. The schedule runs them daily (routes/console.php); this screen runs one on demand, lists,
 * downloads and deletes them, and chooses the destinations.
 */
class AdminBackupController extends Controller
{
    use HasPermissionChecking;

    protected string $permissionResourceName = 'backups';

    public function __construct(private BackupDestinations $destinations) {}

    public function index()
    {
        $this->checkPermission(['manage-backups']);

        $enabled = $this->destinations->enabled();

        return Inertia::render('Admin/Backup/Index', [
            'destinations' => array_values(array_map(fn (array $destination) => $destination + [
                'enabled' => in_array($destination['disk'], $enabled, true),
            ], $this->destinations->all())),
            'backupInfo' => array_map(fn (string $disk) => $this->diskInfo($disk), $enabled),
            'lastResult' => json_decode((string) GlobalSetting::getSetting(BackupDestinations::LAST_RESULT, ''), true),
        ]);
    }

    public function createBackup(Request $request)
    {
        $this->checkPermission(['manage-backups']);

        $onlyDatabase = $request->boolean('only_db');
        $this->destinations->apply();

        // Runs after the response, so a large backup doesn't hold the page or hit the request timeout.
        defer(function () use ($onlyDatabase) {
            @set_time_limit(0);
            Artisan::call('backup:run', $onlyDatabase ? ['--only-db' => true] : []);
        });

        return redirect()->back()->with('success', $onlyDatabase
            ? 'Database backup started. It appears below when it has finished; refresh the page in a minute.'
            : 'Backup started. It appears below when it has finished; large media folders can take several minutes.');
    }

    public function saveDestinations(Request $request)
    {
        $this->checkPermission(['manage-backups']);

        $destinations = $this->destinations->all();
        $validated = $request->validate([
            'disks' => ['required', 'array', 'min:1'],
            'disks.*' => ['string', Rule::in(array_keys($destinations))],
        ]);

        $notSetUp = array_values(array_filter($validated['disks'], fn (string $disk) => ! $destinations[$disk]['configured']));
        if ($notSetUp !== []) {
            return redirect()->back()->with('error', 'Add the missing .env settings before switching on: '.implode(', ', $notSetUp).'.');
        }

        $this->destinations->save($validated['disks']);

        return redirect()->back()->with('success', 'Backup destinations saved.');
    }

    public function download(Request $request, string $file)
    {
        $this->checkPermission(['manage-backups']);

        $disk = $this->disk($request);
        $path = $this->backupPath($file);

        if (! $disk->exists($path)) {
            return redirect()->back()->with('error', 'Unable to locate backup file.');
        }

        return response()->streamDownload(function () use ($disk, $path) {
            $stream = $disk->readStream($path);
            fpassthru($stream);
            fclose($stream);
        }, basename($path));
    }

    public function delete(Request $request, string $file)
    {
        $this->checkPermission(['manage-backups']);

        $disk = $this->disk($request);
        $path = $this->backupPath($file);

        if (! $disk->exists($path)) {
            return redirect()->back()->with('error', 'Backup file not found.');
        }

        $disk->delete($path);

        return redirect()->back()->with('success', 'Backup deleted.');
    }

    /**
     * The destination named by ?disk= (this server when omitted); only the supported ones.
     */
    private function disk(Request $request): Filesystem
    {
        $name = (string) $request->query('disk', BackupDestinations::DEFAULT);
        abort_unless(array_key_exists($name, $this->destinations->all()), 404);

        return Storage::disk($name);
    }

    /**
     * The archive's path from its file name: only .zip names, always inside the backup folder.
     * (A full path with encoded slashes doesn't survive web servers or routing.)
     */
    private function backupPath(string $file): string
    {
        $file = basename(urldecode($file));
        abort_unless(preg_match('/^[\w.-]+\.zip$/', $file) === 1, 404);

        return config('backup.backup.name').'/'.$file;
    }

    /**
     * @return array{disk: string, reachable: bool, count: int, storageSpace: string, backups: list<array{path: string, date: string, size: string}>}
     */
    private function diskInfo(string $diskName): array
    {
        try {
            $disk = Storage::disk($diskName);
            $backups = collect($disk->allFiles((string) config('backup.backup.name')))
                ->filter(fn (string $file) => str_ends_with($file, '.zip'))
                ->map(fn (string $file) => ['path' => $file, 'modified' => $disk->lastModified($file), 'bytes' => $disk->size($file)])
                ->sortByDesc('modified')
                ->values();
        } catch (Throwable $e) {
            report($e);

            return ['disk' => $diskName, 'reachable' => false, 'count' => 0, 'storageSpace' => '0 bytes', 'backups' => []];
        }

        return [
            'disk' => $diskName,
            'reachable' => true,
            'count' => $backups->count(),
            'storageSpace' => $this->formatBytes($backups->sum('bytes')),
            'backups' => $backups->map(fn (array $backup) => [
                'path' => $backup['path'],
                'date' => date('M d, Y g:i A', $backup['modified']),
                'size' => $this->formatBytes($backup['bytes']),
            ])->all(),
        ];
    }

    private function formatBytes(int|float $bytes): string
    {
        return match (true) {
            $bytes >= 1073741824 => number_format($bytes / 1073741824, 2).' GB',
            $bytes >= 1048576 => number_format($bytes / 1048576, 2).' MB',
            $bytes >= 1024 => number_format($bytes / 1024, 2).' KB',
            default => ((int) $bytes).' bytes',
        };
    }
}
