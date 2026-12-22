<?php

namespace App\Services\Entries;

use App\Models\ContentType;
use App\Models\Entries\Entry;
use App\Models\Entries\EntryLocalization;
use App\Services\Content\RichText;
use Illuminate\Support\Facades\DB;

/**
 * Field changes on shared entries are data changes, never schema changes (D-01, D-02): renaming a
 * field key moves its values, removing a field keeps its values unless asked to purge them, and a
 * type change converts values with a dry run that lists what would fail.
 */
class SchemaService
{
    /**
     * Move every entry's value from one field key to another (shared and translated values).
     */
    public function renameKey(ContentType $type, string $from, string $to): int
    {
        return DB::transaction(fn () => $this->eachValue($type, function (array $values) use ($from, $to) {
            if (! array_key_exists($from, $values)) {
                return null;
            }
            $values[$to] = $values[$from];
            unset($values[$from]);

            return $values;
        }));
    }

    /**
     * Remove a field's values from every entry. Without $purge nothing changes (the values stay,
     * hidden, so re-adding the field brings them back).
     */
    public function removeKey(ContentType $type, string $key, bool $purge = false): int
    {
        if (! $purge) {
            return 0;
        }

        return DB::transaction(fn () => $this->eachValue($type, function (array $values) use ($key) {
            if (! array_key_exists($key, $values)) {
                return null;
            }
            unset($values[$key]);

            return $values;
        }));
    }

    /**
     * Convert a field's values to another type. With $dryRun nothing is saved and the result lists
     * the values that could not be converted.
     *
     * @return array{converted: int, failures: list<array{entry_id: int, locale: string|null, value: mixed}>}
     */
    public function convertType(ContentType $type, string $key, string $toType, bool $dryRun = true): array
    {
        $converted = 0;
        $failures = [];

        $apply = function () use ($type, $key, $toType, $dryRun, &$converted, &$failures) {
            $this->eachValue($type, function (array $values, int $entryId, ?string $locale) use ($key, $toType, $dryRun, &$converted, &$failures) {
                if (! array_key_exists($key, $values) || $values[$key] === null) {
                    return null;
                }
                [$ok, $value] = $this->convert($values[$key], $toType);
                if (! $ok) {
                    $failures[] = ['entry_id' => $entryId, 'locale' => $locale, 'value' => $values[$key]];

                    return null;
                }
                $converted++;
                $values[$key] = $value;

                return $dryRun ? null : $values;
            });
        };

        $dryRun ? $apply() : DB::transaction($apply);

        return ['converted' => $converted, 'failures' => $failures];
    }

    /**
     * @return array{0: bool, 1: mixed}
     */
    private function convert(mixed $value, string $toType): array
    {
        return match ($toType) {
            'number', 'integer' => is_numeric($value) && (int) $value == $value ? [true, (int) $value] : [false, null],
            'decimal', 'float' => is_numeric($value) ? [true, (float) $value] : [false, null],
            'boolean' => in_array($value, [true, false, 0, 1, '0', '1', 'true', 'false'], true) ? [true, filter_var($value, FILTER_VALIDATE_BOOLEAN)] : [false, null],
            'date', 'datetime' => strtotime((string) $value) !== false ? [true, date($toType === 'date' ? 'Y-m-d' : 'Y-m-d H:i:s', strtotime((string) $value))] : [false, null],
            'richtext', 'markdown' => is_scalar($value) ? [true, RichText::clean((string) $value)] : [false, null],
            'text', 'textarea', 'email', 'url', 'slug' => is_scalar($value) ? [true, (string) $value] : [false, null],
            'json', 'gallery' => [true, is_string($value) ? (json_decode($value, true) ?? [$value]) : $value],
            default => [true, $value],
        };
    }

    /**
     * Run $change over every entry's shared values and every localisation's values of a type;
     * a returned array replaces the values, null leaves them. Returns how many rows changed.
     *
     * @param  callable(array<string, mixed>, int, string|null): (array<string, mixed>|null)  $change
     */
    private function eachValue(ContentType $type, callable $change): int
    {
        $changed = 0;
        Entry::withTrashed()->where('content_type_id', $type->id)->chunkById(200, function ($entries) use ($change, &$changed) {
            foreach ($entries as $entry) {
                $new = $change($entry->data ?? [], $entry->id, null);
                if ($new !== null) {
                    $entry->forceFill(['data' => $new])->saveQuietly();
                    $changed++;
                }
            }
        });
        EntryLocalization::where('content_type_id', $type->id)->chunkById(200, function ($localizations) use ($change, &$changed) {
            foreach ($localizations as $localization) {
                $new = $change($localization->data ?? [], $localization->entry_id, $localization->locale);
                if ($new !== null) {
                    $localization->forceFill(['data' => $new])->saveQuietly();
                    $changed++;
                }
            }
        });

        return $changed;
    }
}
