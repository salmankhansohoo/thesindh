import { useEffect, useRef, useState, useCallback } from 'react';
import axios from 'axios';
import { usePage } from '@inertiajs/react';

interface PollingOptions {
    enabled: boolean;
    interval?: number; // milliseconds, default 1000 (1 second)
    onUpdate?: (data: any) => void;
    onError?: (error: any) => void;
}

/**
 * Custom hook for polling chat messages
 * Only polls when enabled (chat is active)
 * Automatically cleans up when disabled or component unmounts
 */
export function useChatPolling(
    endpoint: string,
    options: PollingOptions
) {
    const { enabled, interval = 1000, onUpdate, onError } = options;
    const [isPolling, setIsPolling] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const isMountedRef = useRef(true);
    const abortControllerRef = useRef<AbortController | null>(null);

    const poll = useCallback(async () => {
        if (!enabled || !isMountedRef.current) {
            return;
        }

        try {
            // Cancel previous request if still pending
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }

            // Create new abort controller for this request
            abortControllerRef.current = new AbortController();

            const response = await axios.get(endpoint, {
                signal: abortControllerRef.current.signal,
                headers: {
                    'Cache-Control': 'no-cache',
                },
            });

            if (isMountedRef.current && enabled) {
                setLastUpdate(new Date());
                if (onUpdate && response.data) {
                    onUpdate(response.data);
                }
            }
        } catch (error: any) {
            // Ignore abort errors
            if (error.name === 'AbortController' || error.name === 'CanceledError') {
                return;
            }

            if (isMountedRef.current && enabled) {
                if (onError) {
                    onError(error);
                } else {
                    console.error('Chat polling error:', error);
                }
            }
        }
    }, [endpoint, enabled, onUpdate, onError]);

    // Start/stop polling based on enabled state
    useEffect(() => {
        isMountedRef.current = true;

        if (enabled) {
            setIsPolling(true);
            
            // Poll immediately on enable
            poll();

            // Then poll at intervals
            intervalRef.current = setInterval(() => {
                if (isMountedRef.current && enabled) {
                    poll();
                }
            }, interval);
        } else {
            setIsPolling(false);
            
            // Stop polling
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }

            // Cancel any pending requests
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
                abortControllerRef.current = null;
            }
        }

        return () => {
            isMountedRef.current = false;
            
            // Cleanup on unmount
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }

            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
                abortControllerRef.current = null;
            }
        };
    }, [enabled, interval, poll]);

    // Manual poll function (can be called externally)
    const manualPoll = useCallback(() => {
        if (enabled) {
            poll();
        }
    }, [enabled, poll]);

    return {
        isPolling,
        lastUpdate,
        manualPoll,
    };
}

/**
 * Seconds between polls, from Admin › Settings › Integrations and system (shared by the server).
 */
function usePollingInterval(): number {
    const seconds = Number(usePage<{ chatPollingInterval?: number }>().props.chatPollingInterval);

    return (Number.isFinite(seconds) && seconds > 0 ? seconds : 5) * 1000;
}

/**
 * Hook specifically for polling conversation list (admin panel)
 */
export function useConversationListPolling(enabled: boolean) {
    return useChatPolling('/admin/chat', {
        enabled,
        interval: usePollingInterval(),
        onUpdate: (data: any) => {
            // This will be handled by the component
            return data;
        },
    });
}

/**
 * Hook specifically for polling messages in a conversation
 */
export function useConversationMessagesPolling(
    conversationId: number | null,
    enabled: boolean
) {
    const endpoint = conversationId ? `/admin/chat/${conversationId}/messages` : '';
    
    return useChatPolling(endpoint, {
        enabled: enabled && !!conversationId,
        interval: usePollingInterval(),
        onUpdate: (data: any) => {
            // This will be handled by the component
            return data;
        },
    });
}

/**
 * Hook for frontend chat widget to poll for new messages
 */
export function useFrontendChatPolling(
    conversationId: number | null,
    email: string | null,
    enabled: boolean
) {
    const endpoint = conversationId && email
        ? `/api/chat/conversation/${conversationId}?email=${encodeURIComponent(email)}`
        : '';
    
    return useChatPolling(endpoint, {
        enabled: enabled && !!conversationId && !!email,
        interval: usePollingInterval(),
        onUpdate: (data: any) => {
            // This will be handled by the component
            return data;
        },
    });
}

