<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Settings\SystemSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Admin › Settings › Integrations and system: the settings that used to need a .env edit
 * (backup destinations, media protection, AI defaults, chat polling). See SystemSettings.
 */
class SystemSettingsController extends Controller
{
    public function index(): Response
    {
        $fields = collect(SystemSettings::FIELDS)->map(function (array $field, string $key) {
            $saved = SystemSettings::isSaved($key);
            $value = config($field['config']);
            $isSecret = $field['type'] === 'secret';

            return [
                'key' => $key,
                'group' => $field['group'],
                'type' => $field['type'],
                'env' => $field['env'],
                'min' => $field['min'] ?? null,
                'max' => $field['max'] ?? null,
                // database: saved here; file: from .env or the built-in default; none: not set.
                'source' => $saved ? 'database' : (blank($value) && $value !== false ? 'none' : 'file'),
                // Secrets never leave the server: the screen only learns whether one is set.
                'value' => $isSecret ? null : $value,
                'is_set' => ! blank($value),
            ];
        })->values();

        return Inertia::render('Admin/Settings/System', [
            'fields' => $fields,
            'groups' => array_values(array_unique(array_column(SystemSettings::FIELDS, 'group'))),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $rules = ['clear' => 'array', 'clear.*' => ['string', 'in:'.implode(',', array_keys(SystemSettings::FIELDS))]];
        foreach (SystemSettings::FIELDS as $key => $field) {
            $rules["values.{$key}"] = match ($field['type']) {
                'secret' => ['nullable', 'string', 'max:2048'],
                'email' => ['nullable', 'email', 'max:255'],
                'url' => ['nullable', 'url', 'max:255'],
                'int' => ['nullable', 'integer', 'min:'.($field['min'] ?? 0), 'max:'.($field['max'] ?? PHP_INT_MAX)],
                'bool' => ['nullable', 'boolean'],
                default => ['nullable', 'string', 'max:'.($field['max'] ?? 255)],
            };
        }
        $validated = $request->validate($rules);
        $values = $validated['values'] ?? [];
        $clear = $validated['clear'] ?? [];

        DB::transaction(function () use ($values, $clear) {
            foreach (SystemSettings::FIELDS as $key => $field) {
                if (in_array($key, $clear, true)) {
                    SystemSettings::forget($key);

                    continue;
                }
                if (! array_key_exists($key, $values)) {
                    continue;
                }

                $value = $values[$key];
                if ($field['type'] === 'secret') {
                    // An empty secret field means "keep what is saved".
                    if (filled($value)) {
                        SystemSettings::save($key, $value);
                    }
                } elseif ($value === null || $value === '') {
                    SystemSettings::forget($key);
                } else {
                    SystemSettings::save($key, $value);
                }
            }
        });

        return redirect()->route('admin.settings.system')
            ->with('success', __('admin.system_settings.saved'));
    }

    /**
     * Copy every value that still comes from .env into the database, secrets included, without
     * sending them to the browser. After this, those lines can be removed from .env.
     */
    public function import(): RedirectResponse
    {
        $copied = 0;
        foreach (SystemSettings::FIELDS as $key => $field) {
            $value = config($field['config']);
            if (! SystemSettings::isSaved($key) && (filled($value) || $value === false)) {
                SystemSettings::save($key, $value);
                $copied++;
            }
        }

        return redirect()->route('admin.settings.system')
            ->with('success', trans_choice('admin.system_settings.imported', $copied, ['count' => $copied]));
    }
}
