<?php

namespace App\Services;

use App\Exceptions\SchemaChangeBlocked;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use RuntimeException;
use Throwable;

/**
 * Shows what a default-data seeder would change, without changing anything.
 *
 * The seeder runs inside a transaction that is always rolled back. Every record it would create,
 * update or delete is captured from Eloquent events (plain query-builder writes are counted per
 * table). Schema changes cannot be rolled back on MySQL, so they are blocked before they execute
 * and the preview reports that it stopped there. Jobs, mail and notifications are faked.
 */
class SeederPreview
{
    /** Bookkeeping tables written as a side effect of saving models; not part of the defaults. */
    private const IGNORED_TABLES = ['audits', 'cache', 'cache_locks', 'sessions', 'jobs', 'system_update_runs'];

    private const LABEL_ATTRIBUTES = ['display_name', 'name', 'title', 'label', 'key', 'slug', 'code', 'api_id', 'email'];

    public function __construct(private SystemUpdateService $updates) {}

    /**
     * `stopped` is null, or a code the page translates: schema_change (detail: the blocked SQL) or error (detail: the message).
     *
     * @return array{created: list<array>, updated: list<array>, deleted: list<array>, writes: list<array>, stopped: ?array{code: string, detail: string}}
     */
    public function preview(string $key): array
    {
        $seeder = $this->updates->seeders()[$key] ?? throw new RuntimeException("Unknown seeder [{$key}].");

        $lock = Cache::lock('system-update', 120);
        if (! $lock->get()) {
            throw new RuntimeException('An update is running right now. Try the preview again in a moment.');
        }

        $result = ['created' => [], 'updated' => [], 'deleted' => [], 'writes' => [], 'stopped' => null];
        $writes = [];
        $capturing = true;

        Bus::fake();
        Mail::fake();
        Notification::fake();

        $connection = DB::connection();
        $connection->beforeExecuting(function (string $query) use (&$capturing, &$writes) {
            if (! $capturing) {
                return;
            }
            if (preg_match('/^\s*(create|alter|drop|truncate|rename)\b/i', $query)) {
                throw new SchemaChangeBlocked($query);
            }
            if (preg_match('/^\s*(insert|update|delete)\s+(?:ignore\s+)?(?:into\s+|from\s+)?[`"]?(\w+)/i', $query, $m)
                && ! in_array($m[2], self::IGNORED_TABLES, true)) {
                $verb = strtolower($m[1]);
                $writes[$m[2]][$verb] = ($writes[$m[2]][$verb] ?? 0) + 1;
            }
        });

        $modelTables = [];
        $listener = function (string $event, array $payload) use (&$result, &$capturing, &$modelTables) {
            $model = $payload[0] ?? null;
            if (! $capturing || ! $model instanceof Model || in_array($model->getTable(), self::IGNORED_TABLES, true)) {
                return;
            }
            $modelTables[$model->getTable()] = true;
            $item = ['model' => class_basename($model), 'label' => $this->label($model)];

            if (str_starts_with($event, 'eloquent.created')) {
                $result['created'][] = $item;
            } elseif (str_starts_with($event, 'eloquent.updated')) {
                // Eloquent flags "1" → true or reordered JSON as dirty; only report real differences.
                $changes = collect($model->getChanges())->except(['updated_at', 'created_at'])
                    ->reject(fn ($new, $field) => $this->normalize($model->getRawOriginal($field)) === $this->normalize($new))
                    ->map(fn ($new, $field) => ['field' => $field, 'from' => $this->display($model->getRawOriginal($field)), 'to' => $this->display($new)])
                    ->values()->all();
                if ($changes) {
                    $result['updated'][] = $item + ['changes' => $changes];
                }
            } else {
                $result['deleted'][] = $item;
            }
        };
        foreach (['created', 'updated', 'deleted'] as $event) {
            Event::listen("eloquent.{$event}: *", $listener);
        }

        $connection->beginTransaction();
        try {
            Artisan::call('db:seed', ['--class' => $seeder['class'], '--force' => true]);
        } catch (SchemaChangeBlocked $e) {
            $result['stopped'] = ['code' => 'schema_change', 'detail' => $e->statement()];
        } catch (Throwable $e) {
            $result['stopped'] = ['code' => 'error', 'detail' => $e->getMessage()];
        } finally {
            $capturing = false;
            while ($connection->transactionLevel() > 0) {
                $connection->rollBack();
            }
            $lock->release();
        }

        // Query-builder writes have no model events; report them per table so nothing is hidden.
        foreach ($writes as $table => $counts) {
            if (! isset($modelTables[$table])) {
                $result['writes'][] = ['table' => $table] + $counts;
            }
        }

        return $result;
    }

    private function label(Model $model): string
    {
        foreach (self::LABEL_ATTRIBUTES as $attribute) {
            $value = $model->getAttribute($attribute);
            if (is_scalar($value) && $value !== '') {
                return (string) $value;
            }
        }

        // Pivot-like records: identify them by their key columns, e.g. "user_id=3, team_id=2".
        $keys = collect($model->getAttributes())
            ->filter(fn ($value, $attribute) => str_ends_with($attribute, '_id') && is_scalar($value))
            ->take(3)
            ->map(fn ($value, $attribute) => "{$attribute}={$value}");

        return $keys->isNotEmpty() ? $keys->implode(', ') : '#'.($model->getKey() ?? '?');
    }

    /**
     * Comparable form of a stored value: booleans as 0/1, JSON decoded with sorted keys.
     */
    private function normalize(mixed $value): mixed
    {
        if (is_bool($value)) {
            return $value ? '1' : '0';
        }
        if (is_string($value) && $value !== '' && in_array($value[0], ['{', '['], true)) {
            $decoded = json_decode($value, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $value = $decoded;
            }
        }
        if (is_array($value)) {
            $value = array_map(fn ($item) => $this->normalize($item), $value);
            if (array_is_list($value) === false) {
                ksort($value);
            }

            return json_encode($value);
        }

        return $value === null ? null : (string) $value;
    }

    private function display(mixed $value): string
    {
        $text = is_scalar($value) || $value === null ? var_export($value, true) : json_encode($value);

        return mb_strimwidth(trim((string) $text, "'"), 0, 120, '…');
    }
}
