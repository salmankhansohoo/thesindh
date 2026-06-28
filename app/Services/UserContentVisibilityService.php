<?php

namespace App\Services;

use App\Enums\AccountStatus;
use App\Enums\SuspendedContentVisibility;
use App\Models\GlobalSetting;
use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

class UserContentVisibilityService
{
    public const GLOBAL_DEFAULT_KEY = 'default_suspended_content_visibility';

    public function defaultVisibility(): SuspendedContentVisibility
    {
        if (! Schema::hasTable('global_settings')) {
            return SuspendedContentVisibility::Visible;
        }

        $value = GlobalSetting::getSetting(
            self::GLOBAL_DEFAULT_KEY,
            SuspendedContentVisibility::Visible->value
        );

        return SuspendedContentVisibility::tryFromValue($value);
    }

    public function setDefaultVisibility(SuspendedContentVisibility $visibility): void
    {
        GlobalSetting::setSetting(self::GLOBAL_DEFAULT_KEY, $visibility->value);
        $this->flushCache();
    }

    public function resolveVisibilityForUser(User $user): SuspendedContentVisibility
    {
        if (! $user->accountStatus()->restrictsContentVisibility()) {
            return SuspendedContentVisibility::Visible;
        }

        return SuspendedContentVisibility::tryFromValue(
            $user->suspended_content_visibility,
            $this->defaultVisibility()
        );
    }

    public function shouldHideAuthorContent(?int $userId): bool
    {
        if (! $userId || ! Schema::hasColumn('users', 'account_status')) {
            return false;
        }

        $user = User::query()
            ->select(['id', 'account_status', 'suspended_content_visibility'])
            ->find($userId);

        if (! $user) {
            return false;
        }

        return $this->resolveVisibilityForUser($user) === SuspendedContentVisibility::Hidden;
    }

    /**
     * @return list<int>
     */
    public function hiddenAuthorIds(): array
    {
        if (! Schema::hasColumn('users', 'account_status')) {
            return [];
        }

        return Cache::remember('users.hidden_content_author_ids', 300, function () {
            $default = $this->defaultVisibility()->value;

            return User::query()
                ->whereIn('account_status', AccountStatus::contentVisibilityRestrictedValues())
                ->get(['id', 'suspended_content_visibility'])
                ->filter(function (User $user) use ($default) {
                    $visibility = $user->suspended_content_visibility ?? $default;

                    return $visibility === SuspendedContentVisibility::Hidden->value;
                })
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->values()
                ->all();
        });
    }

    public function applyPublicAuthorFilter(Builder $query, string $table, string $column = 'created_by'): void
    {
        if (! Schema::hasColumn($table, $column)) {
            return;
        }

        $hiddenIds = $this->hiddenAuthorIds();
        if ($hiddenIds === []) {
            return;
        }

        $qualifiedColumn = str_contains($column, '.') ? $column : "{$table}.{$column}";

        $query->where(function (Builder $authorQuery) use ($qualifiedColumn, $hiddenIds) {
            $authorQuery->whereNull($qualifiedColumn)
                ->orWhereNotIn($qualifiedColumn, $hiddenIds);
        });
    }

    public function flushCache(): void
    {
        Cache::forget('users.hidden_content_author_ids');
    }
}
