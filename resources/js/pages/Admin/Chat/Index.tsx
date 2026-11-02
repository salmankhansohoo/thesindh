import { useState, useEffect, useRef, useCallback } from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { MessageCircle, Send, Loader2, CheckCircle2, Clock, User, X, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';
import { route } from 'ziggy-js';
import { toast } from 'sonner';

interface Message {
    id: number;
    message: string;
    sender_type: 'user' | 'admin';
    sender_name: string;
    created_at: string;
}

interface Conversation {
    id: number;
    name: string;
    email: string;
    status: string;
    assigned_to: { id: number; name: string } | null;
    unread_count: number;
    last_message: { message: string; created_at: string } | null;
    last_message_at: string | null;
}

interface ChatIndexProps {
    conversations: Conversation[];
}

export default function ChatIndex({ conversations: initialConversations }: ChatIndexProps) {
    const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [showEndConfirm, setShowEndConfirm] = useState(false);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const isLoadingRef = useRef(false);
    const selectedConversationIdRef = useRef<number | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const lastMessageIdsRef = useRef<Set<number>>(new Set());

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Chat', href: route('admin.chat.index') },
    ];

    // Initialize audio for notification sound
    useEffect(() => {
        // Create audio element for notification sound
        audioRef.current = new Audio('/sounds/notification.mp3');
        audioRef.current.volume = 0.5; // Set volume to 50%
        
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);

    // Play notification sound when new messages arrive
    const playNotificationSound = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.play().catch((error) => {
                // Silently fail if audio can't play (user interaction required, etc.)
                console.log('Could not play notification sound:', error);
            });
        }
    }, []);

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        
        // Check for new messages and play sound
        if (messages.length > 0 && lastMessageIdsRef.current.size > 0) {
            const currentMessageIds = new Set(messages.map(m => m.id));
            const hasNewMessages = Array.from(currentMessageIds).some(id => !lastMessageIdsRef.current.has(id));
            
            if (hasNewMessages) {
                // Check if any new message is from user (not admin)
                const newUserMessages = messages.filter(m => 
                    !lastMessageIdsRef.current.has(m.id) && m.sender_type === 'user'
                );
                
                if (newUserMessages.length > 0) {
                    playNotificationSound();
                }
            }
        }
        
        // Update last known message IDs
        lastMessageIdsRef.current = new Set(messages.map(m => m.id));
    }, [messages, playNotificationSound]);

    // Memoize loadMessages to prevent unnecessary re-renders
    const loadMessages = useCallback(async (conversationId: number) => {
        // Prevent duplicate calls
        if (isLoadingRef.current || selectedConversationIdRef.current === conversationId) {
            return;
        }

        try {
            isLoadingRef.current = true;
            selectedConversationIdRef.current = conversationId;
            setIsLoading(true);
            const response = await axios.get(`/admin/chat/${conversationId}/messages`);
            if (response.data.success) {
                setMessages(response.data.data.messages || []);
                // Update conversation unread count
                setConversations((prev) =>
                    prev.map((conv) =>
                        conv.id === conversationId ? { ...conv, unread_count: 0 } : conv
                    )
                );
            }
        } catch (error) {
            console.error('Failed to load messages:', error);
        } finally {
            setIsLoading(false);
            isLoadingRef.current = false;
        }
    }, []);

    // Don't poll conversation list automatically - only poll when a conversation is selected
    // This prevents unnecessary requests when admin panel is just open

    // Load messages when conversation is selected (initial load only)
    useEffect(() => {
        if (selectedConversation && selectedConversation.id !== selectedConversationIdRef.current) {
            loadMessages(selectedConversation.id);
            // Reset last known message IDs when switching conversations
            lastMessageIdsRef.current = new Set();
        }
    }, [selectedConversation?.id, loadMessages]);

    // Poll for new messages (only when conversation is selected)
    useEffect(() => {
        if (!selectedConversation) return;

        let intervalId: NodeJS.Timeout | null = null;

        const pollMessages = () => {
            axios.get(`/admin/chat/${selectedConversation.id}/messages`)
                .then((response) => {
                    if (response.data.success && response.data.data.messages) {
                        const newMessages = response.data.data.messages;
                        setMessages((prev) => {
                            // Merge messages, avoiding duplicates
                            const existingIds = new Set(prev.map(m => m.id));
                            const uniqueNewMessages = newMessages.filter((m: Message) => !existingIds.has(m.id));
                            
                            if (uniqueNewMessages.length > 0) {
                                // Check if any new message is from user (not admin)
                                const hasNewUserMessages = uniqueNewMessages.some((m: Message) => m.sender_type === 'user');
                                
                                if (hasNewUserMessages) {
                                    // Play notification sound for new user messages
                                    if (audioRef.current) {
                                        audioRef.current.play().catch((error: any) => {
                                            // Silently fail if audio can't play
                                            console.log('Could not play notification sound:', error);
                                        });
                                    }
                                    
                                    setConversations((prev) =>
                                        prev.map((conv) =>
                                            conv.id === selectedConversation.id ? { ...conv, unread_count: 0 } : conv
                                        )
                                    );
                                    // Mark as read on server
                                    axios.post(`/admin/chat/${selectedConversation.id}/mark-read`).catch(() => {});
                                }
                                return [...prev, ...uniqueNewMessages];
                            }
                            return prev;
                        });
                    }
                })
                .catch((error) => {
                    console.error('Failed to poll messages:', error);
                });
        };

        // Get polling interval from environment or use default (5 seconds)
        const envInterval = import.meta.env.VITE_CHAT_POLLING_INTERVAL;
        const intervalSeconds = envInterval ? parseInt(String(envInterval), 10) : 5;
        const pollingInterval = (isNaN(intervalSeconds) || intervalSeconds < 1 ? 5 : intervalSeconds) * 1000;
        const safeInterval = Math.max(pollingInterval, 1000); // Minimum 1 second
        
        console.log('Admin Chat Polling Interval:', safeInterval, 'ms (from env:', envInterval, ')');
        
        // Don't poll immediately - wait for the interval to avoid duplicate requests with loadMessages
        // Start polling after initial load
        intervalId = setInterval(pollMessages, safeInterval);

        return () => {
            if (intervalId) {
                clearInterval(intervalId);
            }
        };
    }, [selectedConversation?.id]); // Only depend on conversation ID


    const handleSendMessage = async () => {
        if (!message.trim() || !selectedConversation || isSending) return;

        const messageText = message.trim();
        setMessage('');

        try {
            setIsSending(true);
            const response = await axios.post(
                `/admin/chat/${selectedConversation.id}/reply`,
                { message: messageText }
            );

            if (response.data.success) {
                const newMessage: Message = {
                    id: response.data.data.id,
                    message: messageText,
                    sender_type: 'admin',
                    sender_name: response.data.data.sender_name,
                    created_at: response.data.data.created_at,
                };
                
                // Add message immediately (don't wait for broadcast)
                setMessages((prev) => {
                    // Check if already exists (prevent duplicates)
                    if (prev.some((msg) => msg.id === newMessage.id)) {
                        return prev;
                    }
                    return [...prev, newMessage];
                });

                // Update conversation last message
                setConversations((prev) =>
                    prev.map((conv) =>
                        conv.id === selectedConversation.id
                            ? {
                                  ...conv,
                                  last_message: {
                                      message: messageText,
                                      created_at: response.data.data.created_at,
                                  },
                                  last_message_at: response.data.data.created_at,
                              }
                            : conv
                    )
                );
            }
        } catch (error: any) {
            console.error('Failed to send message:', error);
            toast.error(error.response?.data?.message || 'Failed to send message. Please try again.');
            setMessage(messageText);
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleEndConversation = async () => {
        if (!selectedConversation) return;

        try {
            const response = await axios.post(`/admin/chat/${selectedConversation.id}/end`);
            if (response.data.success) {
                // Update conversation status
                setConversations((prev) =>
                    prev.map((conv) =>
                        conv.id === selectedConversation.id
                            ? { ...conv, status: 'closed' }
                            : conv
                    )
                );
                setSelectedConversation((prev) =>
                    prev ? { ...prev, status: 'closed' } : null
                );
                setShowEndConfirm(false);
                // Show review modal
                setShowReviewModal(true);
            }
        } catch (error) {
            console.error('Failed to end conversation:', error);
        }
    };

    const handleSubmitReview = async () => {
        if (!selectedConversation || rating === 0) return;

        try {
            setIsSubmittingReview(true);
            const response = await axios.post(`/admin/chat/${selectedConversation.id}/review`, {
                rating,
                review: review.trim() || null,
            });

            if (response.data.success) {
                setShowReviewModal(false);
                setRating(0);
                setReview('');
                // Optionally show success message
            }
        } catch (error) {
            console.error('Failed to submit review:', error);
        } finally {
            setIsSubmittingReview(false);
        }
    };

    const handleSkipReview = () => {
        setShowReviewModal(false);
        setRating(0);
        setReview('');
    };


    const getStatusBadge = (status: string) => {
        const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
            open: 'default',
            pending: 'secondary',
            closed: 'destructive',
        };
        return (
            <Badge variant={variants[status] || 'secondary'} className="text-[10px] px-1.5 py-0 h-5">
                {status}
            </Badge>
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Chat Management" />
            <div className="flex flex-col gap-4 h-[calc(100vh-8rem)]">
                <div className="flex items-center justify-between flex-shrink-0">
                    <div>
                        <h1 className="text-2xl font-bold">Chat Management</h1>
                        <p className="text-muted-foreground">Manage customer conversations</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-0 overflow-hidden">
                    {/* Conversations List */}
                    <Card className="lg:col-span-1 flex flex-col h-full overflow-hidden">
                        <CardHeader className="flex-shrink-0">
                            <CardTitle>Conversations</CardTitle>
                        </CardHeader>
                        <CardContent className="flex-1 overflow-y-auto space-y-1 min-h-0 p-2">
                            {conversations.length === 0 ? (
                                <div className="text-center text-muted-foreground py-8">
                                    <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                    <p>No conversations yet</p>
                                </div>
                            ) : (
                                conversations.map((conv) => (
                                    <div
                                        key={conv.id}
                                        onClick={() => {
                                            // Reset loading state when switching conversations
                                            selectedConversationIdRef.current = null;
                                            setSelectedConversation(conv);
                                        }}
                                        className={`p-2 rounded-md border cursor-pointer transition-all ${
                                            selectedConversation?.id === conv.id
                                                ? 'bg-primary/10 border-primary shadow-sm'
                                                : 'hover:bg-muted/50 border-border'
                                        }`}
                                    >
                                        <div className="flex items-start gap-2">
                                            <div className="flex-shrink-0">
                                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <User className="h-3.5 w-3.5 text-primary" />
                                                </div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                                    <span className="font-medium text-xs truncate">
                                                        {conv.name} ({conv.email})
                                                    </span>
                                                    {getStatusBadge(conv.status)}
                                                    {conv.unread_count > 0 && (
                                                        <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4 min-w-[18px]">
                                                            {conv.unread_count > 99 ? '99+' : conv.unread_count}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="flex items-end justify-between gap-2">
                                                    {conv.last_message && (
                                                        <p className="text-[11px] text-muted-foreground truncate line-clamp-1 flex-1">
                                                            {conv.last_message.message}
                                                        </p>
                                                    )}
                                                    {conv.last_message_at && (
                                                        <span className="text-[10px] text-muted-foreground whitespace-nowrap flex-shrink-0">
                                                            {new Date(conv.last_message_at).toLocaleDateString([], {
                                                                month: 'short',
                                                                day: 'numeric',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    {/* Chat Area */}
                    <Card className="lg:col-span-2 flex flex-col h-full overflow-hidden py-0">
                        {selectedConversation ? (
                            <>
                                <CardHeader className="border-b flex-shrink-0 p-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle>{selectedConversation.name}</CardTitle>
                                            <p className="text-sm text-muted-foreground">
                                                {selectedConversation.email}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {getStatusBadge(selectedConversation.status)}
                                            {selectedConversation.status !== 'closed' && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setShowEndConfirm(true)}
                                                    className="gap-2"
                                                >
                                                    <X className="h-4 w-4" />
                                                    End Chat
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-1 flex flex-col min-h-0 overflow-hidden p-0">
                                    {/* Messages */}
                                    <div className="flex-1 overflow-y-auto p-3 space-y-3" style={{ maxHeight: '100%' }}>
                                        {isLoading ? (
                                            <div className="flex justify-center py-8">
                                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                            </div>
                                        ) : messages.length === 0 ? (
                                            <div className="text-center text-muted-foreground py-8">
                                                <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                                <p>No messages yet</p>
                                            </div>
                                        ) : (
                                            <>
                                                {messages.map((msg) => (
                                                <div
                                                    key={msg.id}
                                                    className={`flex ${
                                                        msg.sender_type === 'admin'
                                                            ? 'justify-end'
                                                            : 'justify-start'
                                                    }`}
                                                >
                                                    <div
                                                        className={`max-w-[80%] rounded-lg px-4 py-2 ${
                                                            msg.sender_type === 'admin'
                                                                ? 'bg-primary text-primary-foreground'
                                                                : 'bg-muted text-foreground'
                                                        }`}
                                                    >
                                                        {msg.sender_type === 'user' && (
                                                            <p className="text-xs font-semibold mb-1 opacity-80">
                                                                {msg.sender_name}
                                                            </p>
                                                        )}
                                                        <p className="text-sm whitespace-pre-wrap">
                                                            {msg.message}
                                                        </p>
                                                        <p className="text-xs opacity-70 mt-1">
                                                            {new Date(msg.created_at).toLocaleTimeString([], {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                                ))}
                                            </>
                                        )}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {/* Input Area */}
                                    <div className="border-t p-3 flex-shrink-0">
                                        {selectedConversation.status === 'closed' ? (
                                            <div className="text-center text-muted-foreground py-3">
                                                <p className="text-sm">This conversation has been ended.</p>
                                                <p className="text-xs mt-1">You cannot send messages to a closed conversation.</p>
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <Textarea
                                                    placeholder="Type your reply..."
                                                    value={message}
                                                    onChange={(e) => setMessage(e.target.value)}
                                                    onKeyPress={handleKeyPress}
                                                    disabled={isSending}
                                                    className="resize-none min-h-[60px]"
                                                    rows={2}
                                                />
                                                <Button
                                                    onClick={handleSendMessage}
                                                    disabled={isSending || !message.trim()}
                                                    size="icon"
                                                    className="self-end"
                                                >
                                                    {isSending ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Send className="h-4 w-4" />
                                                    )}
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </>
                        ) : (
                            <CardContent className="flex-1 flex items-center justify-center">
                                <div className="text-center text-muted-foreground">
                                    <MessageCircle className="h-16 w-16 mx-auto mb-4 opacity-50" />
                                    <p className="text-lg">Select a conversation to start chatting</p>
                                </div>
                            </CardContent>
                        )}
                    </Card>
                </div>
            </div>
            {/* End Conversation Confirmation Modal */}
            {showEndConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-md mx-4">
                        <CardHeader>
                            <CardTitle>End Conversation</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground mb-4">
                                Are you sure you want to end this conversation? This action cannot be undone.
                            </p>
                            <div className="flex gap-2 justify-end">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowEndConfirm(false)}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={handleEndConversation}
                                >
                                    End Conversation
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Review Modal */}
            {showReviewModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-md mx-4">
                        <CardHeader>
                            <CardTitle>Rate Your Experience</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <label className="text-sm font-medium mb-2 block">
                                    Rating <span className="text-destructive">*</span>
                                </label>
                                <div className="flex gap-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setRating(star)}
                                            className="focus:outline-none"
                                        >
                                            <Star
                                                className={`h-8 w-8 ${
                                                    star <= rating
                                                        ? 'fill-yellow-400 text-yellow-400'
                                                        : 'text-gray-300'
                                                } transition-colors`}
                                            />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-medium mb-2 block">
                                    Review (Optional)
                                </label>
                                <Textarea
                                    placeholder="Share your feedback..."
                                    value={review}
                                    onChange={(e) => setReview(e.target.value)}
                                    rows={4}
                                    maxLength={1000}
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    {review.length}/1000 characters
                                </p>
                            </div>
                            <div className="flex gap-2 justify-end">
                                <Button
                                    variant="outline"
                                    onClick={handleSkipReview}
                                    disabled={isSubmittingReview}
                                >
                                    Skip
                                </Button>
                                <Button
                                    onClick={handleSubmitReview}
                                    disabled={isSubmittingReview || rating === 0}
                                >
                                    {isSubmittingReview ? (
                                        <>
                                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                            Submitting...
                                        </>
                                    ) : (
                                        'Submit Review'
                                    )}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </AppLayout>
    );
}

