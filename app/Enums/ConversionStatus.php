<?php

namespace App\Enums;

enum ConversionStatus: string
{
    case IDLE = 'idle';
    case QUEUED = 'queued';
    case PROCESSING = 'processing';
    case COMPLETED = 'completed';
    case FAILED = 'failed';

    /**
     * Get status display name
     */
    public function displayName(): string
    {
        return match($this) {
            self::IDLE => 'Not Converted',
            self::QUEUED => 'Queued',
            self::PROCESSING => 'Converting',
            self::COMPLETED => 'Completed',
            self::FAILED => 'Failed',
        };
    }

    /**
     * Get status description
     */
    public function description(): string
    {
        return match($this) {
            self::IDLE => 'No conversion has been performed yet',
            self::QUEUED => 'Conversion job is queued and waiting to be processed',
            self::PROCESSING => 'Conversion is currently in progress',
            self::COMPLETED => 'Conversion completed successfully',
            self::FAILED => 'Conversion failed with an error',
        };
    }

    /**
     * Get status icon (for UI display)
     */
    public function icon(): string
    {
        return match($this) {
            self::IDLE => '⭕',
            self::QUEUED => '⏳',
            self::PROCESSING => '🔄',
            self::COMPLETED => '✅',
            self::FAILED => '❌',
        };
    }

    /**
     * Get status color class for UI
     */
    public function colorClass(): string
    {
        return match($this) {
            self::IDLE => 'bg-gray-100 text-gray-800',
            self::QUEUED => 'bg-yellow-100 text-yellow-800',
            self::PROCESSING => 'bg-blue-100 text-blue-800',
            self::COMPLETED => 'bg-green-100 text-green-800',
            self::FAILED => 'bg-red-100 text-red-800',
        };
    }

    /**
     * Check if status is in progress (queued or processing)
     */
    public function isInProgress(): bool
    {
        return $this === self::QUEUED || $this === self::PROCESSING;
    }

    /**
     * Check if status is active (alias for isInProgress for consistency with frontend)
     */
    public function isActive(): bool
    {
        return $this->isInProgress();
    }

    /**
     * Check if status is terminal (completed or failed)
     */
    public function isTerminal(): bool
    {
        return $this === self::COMPLETED || $this === self::FAILED;
    }

    /**
     * Check if status indicates success
     */
    public function isSuccessful(): bool
    {
        return $this === self::COMPLETED;
    }

    /**
     * Check if status indicates failure
     */
    public function isFailed(): bool
    {
        return $this === self::FAILED;
    }

    /**
     * Get all statuses as array
     */
    public static function allStatuses(): array
    {
        return [
            self::IDLE->value,
            self::QUEUED->value,
            self::PROCESSING->value,
            self::COMPLETED->value,
            self::FAILED->value,
        ];
    }

    /**
     * Get active statuses (queued or processing)
     */
    public static function activeStatuses(): array
    {
        return [
            self::QUEUED->value,
            self::PROCESSING->value,
        ];
    }

    /**
     * Get terminal statuses (completed or failed)
     */
    public static function terminalStatuses(): array
    {
        return [
            self::COMPLETED->value,
            self::FAILED->value,
        ];
    }
}
