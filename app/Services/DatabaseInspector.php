<?php

namespace App\Services;

use App\Models\SystemUpdateRun;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * Read-only view of the database for Admin › Database updates: every migration and seeder
 * file with its status, run history, and drift between the migration files and the live schema.
 *
 * The expected schema is worked out by reading each migration's up() method in order
 * (Schema::create/table/drop/rename and the Blueprint column calls inside them). It does not
 * execute anything, so changes made with raw SQL show up as "not in any migration".
 */
class DatabaseInspector
{
    /** Blueprint methods whose first argument is the name of one new column. */
    private const COLUMN_METHODS = [
        'bigIncrements', 'bigInteger', 'binary', 'boolean', 'char', 'date', 'dateTime', 'dateTimeTz', 'decimal',
        'double', 'enum', 'float', 'foreignId', 'foreignUlid', 'foreignUuid', 'geography', 'geometry', 'increments',
        'integer', 'ipAddress', 'json', 'jsonb', 'longText', 'macAddress', 'mediumIncrements', 'mediumInteger',
        'mediumText', 'set', 'smallIncrements', 'smallInteger', 'string', 'text', 'time', 'timeTz', 'timestamp',
        'timestampTz', 'tinyIncrements', 'tinyInteger', 'tinyText', 'unsignedBigInteger', 'unsignedDecimal',
        'unsignedInteger', 'unsignedMediumInteger', 'unsignedSmallInteger', 'unsignedTinyInteger', 'ulid', 'uuid',
        'vector', 'year', 'point', 'lineString', 'polygon', 'multiPoint', 'multiPolygon',
    ];

    public function __construct(private Migrator $migrator) {}

    /**
     * Every migration file plus every migration recorded in the database whose file is gone.
     *
     * @return list<array<string, mixed>>
     */
    public function migrations(): array
    {
        $files = $this->migrationFiles();
        $ran = $this->ranMigrations();
        $appliedAt = $this->appliedAtByMigration();

        $rows = [];
        foreach ($files as $name => $path) {
            $rows[] = [
                'name' => $name,
                'file' => $this->relative($path),
                'status' => isset($ran[$name]) ? 'ran' : 'pending',
                'batch' => $ran[$name] ?? null,
                'applied_at' => $appliedAt[$name] ?? null,
                'size' => File::size($path),
                'modified_at' => date(DATE_ATOM, File::lastModified($path)),
                'operations' => $this->summarize($this->operations($path)),
            ];
        }

        // Recorded as run, but the file no longer exists in this version of the site.
        foreach (array_diff_key($ran, $files) as $name => $batch) {
            $rows[] = [
                'name' => $name,
                'file' => null,
                'status' => 'orphaned',
                'batch' => $batch,
                'applied_at' => $appliedAt[$name] ?? null,
                'size' => null,
                'modified_at' => null,
                'operations' => [],
            ];
        }

        usort($rows, fn ($a, $b) => strcmp($a['name'], $b['name']));

        return $rows;
    }

    /**
     * Seeder classes in database/seeders, marked with whether the page may run them.
     *
     * @return list<array<string, mixed>>
     */
    public function seeders(): array
    {
        $runnable = collect(config('system-update.seeders', []))
            ->mapWithKeys(fn (array $seeder, string $key) => [class_basename($seeder['class']) => ['_key' => $key] + $seeder]);
        $runs = $this->hasRunTable()
            ? SystemUpdateRun::where('type', 'seed')->orderByDesc('id')->get(['target', 'status', 'finished_at'])->groupBy('target')
            : collect();

        return collect(File::files(database_path('seeders')))
            ->filter(fn ($file) => $file->getExtension() === 'php')
            ->map(function ($file) use ($runnable, $runs) {
                $class = $file->getFilenameWithoutExtension();
                $config = $runnable[$class] ?? null;
                $history = $config ? ($runs[$config['_key']] ?? collect()) : collect();

                return [
                    'name' => $class,
                    'file' => $this->relative($file->getPathname()),
                    'size' => $file->getSize(),
                    'modified_at' => date(DATE_ATOM, $file->getMTime()),
                    'key' => $config['_key'] ?? null,
                    'mode' => $config['mode'] ?? null,
                    'runs' => $history->count(),
                    'last_run_at' => $history->first()?->finished_at?->toIso8601String(),
                    'last_status' => $history->first()?->status,
                ];
            })
            ->sortBy('name')
            ->values()
            ->all();
    }

    /**
     * Differences between what the migration files describe and the live database.
     *
     * @return array{missing_tables: list<array>, untracked_tables: list<array>, missing_columns: list<array>, untracked_columns: list<array>}
     */
    public function schemaDrift(): array
    {
        $expected = $this->expectedSchema();
        $schema = Schema::getCurrentSchemaName();
        $actualTables = collect(Schema::getTables($schema))->pluck('name')->all();

        $report = ['missing_tables' => [], 'untracked_tables' => [], 'missing_columns' => [], 'untracked_columns' => []];

        foreach ($expected as $table => $definition) {
            if (! in_array($table, $actualTables, true)) {
                if ($definition['created_by']) {
                    $report['missing_tables'][] = ['table' => $table, 'migration' => $definition['created_by']];
                }

                continue;
            }

            $actualColumns = Schema::getColumnListing($table);
            foreach ($definition['columns'] as $column => $migration) {
                if (! in_array($column, $actualColumns, true)) {
                    $report['missing_columns'][] = ['table' => $table, 'column' => $column, 'migration' => $migration];
                }
            }

            // Only judge extra columns when a migration created the table and so describes all of it.
            if ($definition['created_by']) {
                foreach (array_diff($actualColumns, array_keys($definition['columns'])) as $column) {
                    $report['untracked_columns'][] = ['table' => $table, 'column' => $column];
                }
            }
        }

        // Content-Type Builder creates one table per content type at runtime; those are expected.
        $contentTypeTables = Schema::hasTable('content_types')
            ? DB::table('content_types')->get(['api_id', 'table_name'])->map(fn ($type) => $type->table_name ?: 'content_'.$type->api_id)->all()
            : [];

        foreach (array_diff($actualTables, array_keys($expected), ['migrations']) as $table) {
            $report['untracked_tables'][] = [
                'table' => $table,
                'columns' => count(Schema::getColumnListing($table)),
                'content_type' => in_array($table, $contentTypeTables, true),
            ];
        }

        return array_map('array_values', $report);
    }

    /**
     * Latest runs from the history table, newest first.
     *
     * @return list<array<string, mixed>>
     */
    public function history(int $limit = 50): array
    {
        if (! $this->hasRunTable()) {
            return [];
        }

        return SystemUpdateRun::with('user:id,name')->orderByDesc('id')->limit($limit)->get()
            ->map(fn (SystemUpdateRun $run) => [
                'id' => $run->id,
                'type' => $run->type,
                'target' => $run->target,
                'status' => $run->status,
                'source' => $run->source,
                'migrations' => $run->migrations ?? [],
                'output' => $run->output,
                'duration_ms' => $run->duration_ms,
                'user' => $run->user?->name,
                'started_at' => $run->started_at?->toIso8601String(),
                'finished_at' => $run->finished_at?->toIso8601String(),
            ])
            ->all();
    }

    /**
     * Source of one migration or seeder file, looked up by name (never by a client-supplied path).
     */
    public function source(string $type, string $name): ?array
    {
        $path = match ($type) {
            'migration' => $this->migrationFiles()[$name] ?? null,
            'seeder' => preg_match('/^[A-Za-z0-9_]+$/', $name) && is_file($file = database_path("seeders/{$name}.php")) ? $file : null,
            default => null,
        };

        if (! $path) {
            return null;
        }

        return ['file' => $this->relative($path), 'source' => Str::limit(File::get($path), 200_000, "\n…")];
    }

    public function hasRunTable(): bool
    {
        return Schema::hasTable('system_update_runs');
    }

    /**
     * Tables and columns the migration files produce when applied in order.
     *
     * @return array<string, array{created_by: ?string, columns: array<string, string>}>
     */
    private function expectedSchema(): array
    {
        $tables = [];

        foreach ($this->migrationFiles() as $name => $path) {
            foreach ($this->operations($path) as $op) {
                $table = $op['table'];
                switch ($op['op']) {
                    case 'create':
                        // A second create is the `if (! Schema::hasTable(...))` pattern: keep what is known.
                        $tables[$table] = ['created_by' => $tables[$table]['created_by'] ?? $name, 'columns' => $tables[$table]['columns'] ?? []];
                        break;
                    case 'add':
                        $tables[$table] ??= ['created_by' => null, 'columns' => []];
                        $tables[$table]['columns'][$op['column']] = $name;
                        break;
                    case 'drop_column':
                        unset($tables[$table]['columns'][$op['column']]);
                        break;
                    case 'rename_column':
                        if (isset($tables[$table]['columns'][$op['column']])) {
                            unset($tables[$table]['columns'][$op['column']]);
                            $tables[$table]['columns'][$op['to']] = $name;
                        }
                        break;
                    case 'drop_table':
                        unset($tables[$table]);
                        break;
                    case 'rename_table':
                        if (isset($tables[$table])) {
                            $tables[$op['to']] = $tables[$table];
                            unset($tables[$table]);
                        }
                        break;
                }
            }
        }

        return $tables;
    }

    /**
     * Schema operations in a migration's up() method, in source order.
     *
     * @return list<array{op: string, table: string, column?: string, to?: string}>
     */
    private function operations(string $path): array
    {
        $source = File::get($path);
        $up = $this->methodBody($source, 'up');
        if ($up === null) {
            return [];
        }

        $ops = [];
        $offset = 0;
        // The table is a string literal or a variable such as `$table = config('audit...', 'audits')`.
        $pattern = '/Schema::(?:connection\([^)]*\)->)?(create|table|dropIfExists|drop|rename|dropColumns)\(\s*(?:[\'"]([^\'"]+)[\'"]|\$(\w+))\s*(?:,\s*[\'"]([^\'"]+)[\'"])?/';

        while (preg_match($pattern, $up, $match, PREG_OFFSET_CAPTURE, $offset)) {
            [$whole, $method] = [$match[0][0], $match[1][0]];
            $offset = $match[0][1] + strlen($whole);
            $table = ($match[2][0] ?? '') !== '' ? $match[2][0] : $this->variableValue($up, $match[3][0] ?? '');
            if ($table === null) {
                continue;
            }

            switch ($method) {
                case 'dropIfExists':
                case 'drop':
                    $ops[] = ['op' => 'drop_table', 'table' => $table];
                    break;
                case 'rename':
                    $ops[] = ['op' => 'rename_table', 'table' => $table, 'to' => $match[4][0] ?? $table];
                    break;
                case 'dropColumns':
                    $args = substr($up, $offset, (strpos($up, ')', $offset) ?: $offset) - $offset);
                    foreach ($this->quoted($args) as $column) {
                        $ops[] = ['op' => 'drop_column', 'table' => $table, 'column' => $column];
                    }
                    break;
                default:
                    if ($method === 'create') {
                        $ops[] = ['op' => 'create', 'table' => $table];
                    }
                    $body = $this->closureBody($up, $offset);
                    if ($body !== null) {
                        array_push($ops, ...$this->blueprintOperations($table, $body[0], $body[1], $up));
                        $offset = $body[2];
                    }
            }
        }

        return $ops;
    }

    /**
     * Column operations inside one Schema::create/table closure.
     */
    private function blueprintOperations(string $table, string $variable, string $body, string $scope): array
    {
        $ops = [];
        $var = preg_quote($variable, '/');

        preg_match_all('/\$'.$var.'->(\w+)\(([^;]*?)\)\s*(?:->|;)/', $body, $calls, PREG_SET_ORDER);

        foreach ($calls as [, $method, $args]) {
            $names = $this->quoted($this->resolveVariables($args, $variable, $scope));
            $first = $names[0] ?? null;

            $add = match (true) {
                in_array($method, self::COLUMN_METHODS, true) => $first ? [$first] : [],
                $method === 'id' => [$first ?? 'id'],
                in_array($method, ['timestamps', 'timestampsTz', 'nullableTimestamps'], true) => ['created_at', 'updated_at'],
                in_array($method, ['softDeletes', 'softDeletesTz'], true) => [$first ?? 'deleted_at'],
                $method === 'rememberToken' => ['remember_token'],
                in_array($method, ['morphs', 'nullableMorphs', 'uuidMorphs', 'nullableUuidMorphs', 'ulidMorphs', 'nullableUlidMorphs'], true) => $first ? ["{$first}_type", "{$first}_id"] : [],
                $method === 'foreignIdFor' => [$names[0] ?? (preg_match('/(\w+)::class/', $args, $m) ? Str::snake($m[1]).'_id' : null)],
                default => [],
            };
            foreach (array_filter($add) as $column) {
                $ops[] = ['op' => 'add', 'table' => $table, 'column' => $column];
            }

            $drop = match ($method) {
                'dropColumn', 'dropColumns' => $names,
                'dropConstrainedForeignId' => $first ? [$first] : [],
                'dropTimestamps', 'dropTimestampsTz' => ['created_at', 'updated_at'],
                'dropSoftDeletes', 'dropSoftDeletesTz' => [$first ?? 'deleted_at'],
                'dropRememberToken' => ['remember_token'],
                'dropMorphs' => $first ? ["{$first}_type", "{$first}_id"] : [],
                default => [],
            };
            foreach ($drop as $column) {
                $ops[] = ['op' => 'drop_column', 'table' => $table, 'column' => $column];
            }

            if ($method === 'renameColumn' && count($names) >= 2) {
                $ops[] = ['op' => 'rename_column', 'table' => $table, 'column' => $names[0], 'to' => $names[1]];
            }
        }

        return $ops;
    }

    /**
     * Group a file's operations per table for display: created / altered / dropped, with columns.
     */
    private function summarize(array $ops): array
    {
        $tables = [];
        foreach ($ops as $op) {
            $entry = &$tables[$op['table']];
            $entry ??= ['table' => $op['table'], 'action' => 'alter', 'added' => [], 'dropped' => [], 'renamed' => []];
            match ($op['op']) {
                'create' => $entry['action'] = 'create',
                'drop_table' => $entry['action'] = $entry['action'] === 'create' ? 'create' : 'drop',
                'rename_table' => $entry['renamed'][] = "{$op['table']} → {$op['to']}",
                'add' => $entry['added'][] = $op['column'],
                'drop_column' => $entry['dropped'][] = $op['column'],
                'rename_column' => $entry['renamed'][] = "{$op['column']} → {$op['to']}",
            };
            unset($entry);
        }

        return array_values($tables);
    }

    /**
     * Body of a class method, found by brace matching from its opening brace.
     */
    private function methodBody(string $source, string $method): ?string
    {
        if (! preg_match('/function\s+'.$method.'\s*\([^)]*\)[^{]*\{/', $source, $match, PREG_OFFSET_CAPTURE)) {
            return null;
        }

        $start = $match[0][1] + strlen($match[0][0]);
        $end = $this->matchingBrace($source, $start);

        return substr($source, $start, $end - $start);
    }

    /**
     * The closure that follows Schema::create/table: [blueprint variable, body, end offset].
     */
    private function closureBody(string $source, int $offset): ?array
    {
        if (! preg_match('/\G[^;{]*?function\s*\(\s*(?:[\w\\\\]+\s+)?\$(\w+)[^{]*\{/', $source, $match, 0, $offset)) {
            return null;
        }

        $start = $offset + strlen($match[0]);
        $end = $this->matchingBrace($source, $start);

        return [$match[1], substr($source, $start, $end - $start), $end];
    }

    private function matchingBrace(string $source, int $start): int
    {
        $depth = 1;
        $length = strlen($source);
        for ($i = $start; $i < $length; $i++) {
            if ($source[$i] === '{') {
                $depth++;
            } elseif ($source[$i] === '}' && --$depth === 0) {
                return $i;
            }
        }

        return $length;
    }

    /**
     * Replace `$prefix . '_id'` style arguments with their literal result, e.g. 'user_id'.
     */
    private function resolveVariables(string $args, string $blueprintVariable, string $scope): string
    {
        $args = preg_replace_callback('/\$(\w+)/', function ($m) use ($blueprintVariable, $scope) {
            $value = $m[1] === $blueprintVariable ? null : $this->variableValue($scope, $m[1]);

            return $value === null ? $m[0] : "'{$value}'";
        }, $args);

        do {
            $args = preg_replace('/[\'"]([^\'"]*)[\'"]\s*\.\s*[\'"]([^\'"]*)[\'"]/', "'$1$2'", $args, -1, $joined);
        } while ($joined > 0);

        return $args;
    }

    /**
     * Literal value of `$name = ...;` in the method body (the last quoted string, i.e. a config default).
     */
    private function variableValue(string $body, string $name): ?string
    {
        if ($name === '' || ! preg_match('/\$'.preg_quote($name, '/').'\s*=\s*([^;]+);/', $body, $match)) {
            return null;
        }
        $strings = $this->quoted($match[1]);

        return $strings ? end($strings) : null;
    }

    /** @return list<string> */
    private function quoted(string $args): array
    {
        preg_match_all('/[\'"]([A-Za-z0-9_\-\.]+)[\'"]/', $args, $matches);

        return $matches[1];
    }

    /** @return array<string, string> migration name => path */
    private function migrationFiles(): array
    {
        return $this->migrator->getMigrationFiles(array_merge([database_path('migrations')], $this->migrator->paths()));
    }

    /** @return array<string, int> migration name => batch */
    private function ranMigrations(): array
    {
        if (! $this->migrator->repositoryExists()) {
            return [];
        }

        return DB::table(config('database.migrations.table', 'migrations'))->pluck('batch', 'migration')->all();
    }

    /** @return array<string, string> migration name => first time a tracked run applied it */
    private function appliedAtByMigration(): array
    {
        if (! $this->hasRunTable()) {
            return [];
        }

        $applied = [];
        foreach (SystemUpdateRun::where('type', 'migrate')->where('status', 'success')->orderBy('id')->get(['migrations', 'finished_at']) as $run) {
            foreach ($run->migrations ?? [] as $migration) {
                $applied[$migration] ??= $run->finished_at?->toIso8601String();
            }
        }

        return $applied;
    }

    private function relative(string $path): string
    {
        return ltrim(Str::after($path, base_path()), DIRECTORY_SEPARATOR);
    }
}
