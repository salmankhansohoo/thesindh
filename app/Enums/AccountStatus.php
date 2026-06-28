<?php

namespace App\Enums;

enum AccountStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Suspended = 'suspended';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pending approval',
            self::Approved => 'Approved',
            self::Rejected => 'Rejected',
            self::Suspended => 'Suspended',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Pending => 'Awaiting administrator approval before CMS access.',
            self::Approved => 'Full account access is enabled.',
            self::Rejected => 'Registration was not approved for CMS access.',
            self::Suspended => 'Account access is temporarily disabled by an administrator.',
        };
    }

    public function colorClass(): string
    {
        return match ($this) {
            self::Pending => 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
            self::Approved => 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
            self::Rejected => 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
            self::Suspended => 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
        };
    }

    public function canAccessAdmin(): bool
    {
        return $this === self::Approved;
    }

    public function restrictsContentVisibility(): bool
    {
        return in_array($this, [self::Suspended, self::Rejected], true);
    }

    public function requiresStatusPage(): bool
    {
        return in_array($this, [self::Pending, self::Rejected, self::Suspended], true);
    }

    public function statusRouteName(): ?string
    {
        return match ($this) {
            self::Pending => 'account.pending',
            self::Rejected => 'account.rejected',
            self::Suspended => 'account.suspended',
            default => null,
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /**
     * Statuses where public content visibility may be restricted.
     *
     * @return list<string>
     */
    public static function contentVisibilityRestrictedValues(): array
    {
        return [
            self::Suspended->value,
            self::Rejected->value,
        ];
    }

    /**
     * @return list<array{value: string, label: string, description: string, colorClass: string}>
     */
    public static function toSelectOptions(): array
    {
        return array_map(
            fn (self $status) => [
                'value' => $status->value,
                'label' => $status->label(),
                'description' => $status->description(),
                'colorClass' => $status->colorClass(),
            ],
            self::cases()
        );
    }

    public static function tryFromValue(?string $value): self
    {
        if ($value === null || $value === '') {
            return self::Approved;
        }

        return self::tryFrom($value) ?? self::Approved;
    }
}
