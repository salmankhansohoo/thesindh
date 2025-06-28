/**
 * Conversion status enum - matches the PHP ConversionStatus enum
 * Centralizes conversion status constants across the frontend
 */
export enum ConversionStatus {
    IDLE = 'idle',
    QUEUED = 'queued',
    PROCESSING = 'processing',
    COMPLETED = 'completed',
    FAILED = 'failed',
}

/**
 * ConversionStatus utility class with helper methods
 */
export class ConversionStatusUtils {
    /**
     * Get status display name
     */
    static getDisplayName(status: ConversionStatus): string {
        const displayNames: Record<ConversionStatus, string> = {
            [ConversionStatus.IDLE]: 'Ready',
            [ConversionStatus.QUEUED]: 'Queued',
            [ConversionStatus.PROCESSING]: 'Converting',
            [ConversionStatus.COMPLETED]: 'Completed',
            [ConversionStatus.FAILED]: 'Failed',
        };
        return displayNames[status];
    }

    /**
     * Get status icon
     */
    static getIcon(status: ConversionStatus): string {
        const icons: Record<ConversionStatus, string> = {
            [ConversionStatus.IDLE]: '⚪',
            [ConversionStatus.QUEUED]: '⏳',
            [ConversionStatus.PROCESSING]: '🔄',
            [ConversionStatus.COMPLETED]: '✅',
            [ConversionStatus.FAILED]: '❌',
        };
        return icons[status];
    }

    /**
     * Get status color class (for Tailwind CSS)
     */
    static getColorClass(status: ConversionStatus): string {
        const colorClasses: Record<ConversionStatus, string> = {
            [ConversionStatus.IDLE]: 'bg-gray-100 text-gray-800',
            [ConversionStatus.QUEUED]: 'bg-yellow-100 text-yellow-800',
            [ConversionStatus.PROCESSING]: 'bg-blue-100 text-blue-800',
            [ConversionStatus.COMPLETED]: 'bg-green-100 text-green-800',
            [ConversionStatus.FAILED]: 'bg-red-100 text-red-800',
        };
        return colorClasses[status];
    }

    /**
     * Check if status is active (in progress)
     */
    static isActive(status: ConversionStatus): boolean {
        return [ConversionStatus.QUEUED, ConversionStatus.PROCESSING].includes(status);
    }

    /**
     * Check if status is terminal (finished)
     */
    static isTerminal(status: ConversionStatus): boolean {
        return [ConversionStatus.COMPLETED, ConversionStatus.FAILED].includes(status);
    }

    /**
     * Check if status is successful
     */
    static isSuccessful(status: ConversionStatus): boolean {
        return status === ConversionStatus.COMPLETED;
    }

    /**
     * Check if status is failed
     */
    static isFailed(status: ConversionStatus): boolean {
        return status === ConversionStatus.FAILED;
    }

    /**
     * Get all status values
     */
    static allStatuses(): ConversionStatus[] {
        return Object.values(ConversionStatus);
    }

    /**
     * Get active status values
     */
    static activeStatuses(): ConversionStatus[] {
        return [ConversionStatus.QUEUED, ConversionStatus.PROCESSING];
    }

    /**
     * Get terminal status values
     */
    static terminalStatuses(): ConversionStatus[] {
        return [ConversionStatus.COMPLETED, ConversionStatus.FAILED];
    }
}

/**
 * Legacy type for backward compatibility
 * @deprecated Use ConversionStatus enum instead
 */
export type ConversionStatusType = 'idle' | 'queued' | 'processing' | 'completed' | 'failed';
