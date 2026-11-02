import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Loader2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import axios from 'axios';
import { toast } from 'sonner';
import {
    chatStartRules,
    chatMessageRules,
    createValidationTranslator,
    mapApiErrors,
    validateForm,
} from '@/lib/validation';
import FormFieldError from '@/components/Validation/FormFieldError';

interface Message {
    id: number;
    message: string;
    sender_type: 'user' | 'admin';
    sender_name: string;
    created_at: string;
}

interface ChatWidgetProps {
    email?: string;
    name?: string;
    /** Frontend translation map (`translations.frontend` from Inertia, or coming-soon payload). */
    frontendTranslations?: Record<string, unknown>;
}

function resolveFrontendTranslations(
    prop?: Record<string, unknown>,
): Record<string, unknown> | undefined {
    if (prop && Object.keys(prop).length > 0) {
        return prop;
    }

    if (typeof window !== 'undefined') {
        const fromWindow = (window as { __comingSoonTranslations?: Record<string, unknown> }).__comingSoonTranslations;
        if (fromWindow && Object.keys(fromWindow).length > 0) {
            return fromWindow;
        }
    }

    return undefined;
}

const CHAT_STORAGE_KEY = 'chat_widget_state';

interface ChatStorageState {
    isOpen: boolean;
    email: string;
    name: string;
    messages: Message[];
    conversationId: number | null;
    hasSentMessage: boolean;
    showThankYouMessage: boolean;
    chatStarted: boolean;
}

export default function ChatWidget({ email: initialEmail, name: initialName, frontendTranslations: frontendTranslationsProp }: ChatWidgetProps) {
    const validationTranslate = createValidationTranslator(
        resolveFrontendTranslations(frontendTranslationsProp),
    );

    // Load persisted state from localStorage
    const loadPersistedState = (): Partial<ChatStorageState> => {
        try {
            const stored = localStorage.getItem(CHAT_STORAGE_KEY);
            if (stored) {
                return JSON.parse(stored);
            }
        } catch (error) {
            console.error('Failed to load chat state from localStorage:', error);
        }
        return {};
    };

    const persistedState = loadPersistedState();
    
    const [isOpen, setIsOpen] = useState(persistedState.isOpen ?? false);
    const [email, setEmail] = useState(initialEmail || persistedState.email || '');
    const [name, setName] = useState(initialName || persistedState.name || '');
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<Message[]>(persistedState.messages || []);
    const [conversationId, setConversationId] = useState<number | null>(persistedState.conversationId || null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isStartingChat, setIsStartingChat] = useState(false);
    const [adminAvailable, setAdminAvailable] = useState<boolean | null>(null);
    const [showThankYouMessage, setShowThankYouMessage] = useState(persistedState.showThankYouMessage ?? false);
    const [emailError, setEmailError] = useState('');
    const [nameError, setNameError] = useState('');
    const [hasSentMessage, setHasSentMessage] = useState(persistedState.hasSentMessage ?? false);
    const [chatStarted, setChatStarted] = useState(
        persistedState.chatStarted ?? 
        (persistedState.conversationId !== null || (persistedState.messages && persistedState.messages.length > 0)) ??
        false
    );
    const [showEndConfirm, setShowEndConfirm] = useState(false);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);
    const [conversationStatus, setConversationStatus] = useState<string>('open');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatBoxRef = useRef<HTMLDivElement>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const lastMessageIdsRef = useRef<Set<number>>(new Set());

    // Save state to localStorage whenever it changes
    useEffect(() => {
        const stateToSave: ChatStorageState = {
            isOpen,
            email,
            name,
            messages,
            conversationId,
            hasSentMessage,
            showThankYouMessage,
            chatStarted,
        };
        
        try {
            localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(stateToSave));
        } catch (error) {
            console.error('Failed to save chat state to localStorage:', error);
        }
    }, [isOpen, email, name, messages, conversationId, hasSentMessage, showThankYouMessage, chatStarted]);

    // Initialize audio for notification sound
    useEffect(() => {
        // Create audio element for notification sound
        try {
            audioRef.current = new Audio('/sounds/notification.mp3');
            audioRef.current.volume = 0.5; // Set volume to 50%
            audioRef.current.preload = 'auto';
            
            // Try to load the audio (this helps with autoplay policies)
            try {
                audioRef.current.load();
            } catch (error) {
                console.log('Could not load notification sound:', error);
            }
        } catch (error) {
            console.error('Failed to create audio element:', error);
        }
        
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        
        // Check for new messages and play sound
        if (messages.length > 0 && lastMessageIdsRef.current.size > 0) {
            const currentMessageIds = new Set(messages.map(m => m.id));
            const hasNewMessages = Array.from(currentMessageIds).some(id => !lastMessageIdsRef.current.has(id));
            
            if (hasNewMessages) {
                // Check if any new message is from admin (not user)
                const newAdminMessages = messages.filter(m => 
                    !lastMessageIdsRef.current.has(m.id) && m.sender_type === 'admin'
                );
                
                if (newAdminMessages.length > 0) {
                    // Play notification sound for new admin messages
                    if (audioRef.current) {
                        audioRef.current.play().catch((error: any) => {
                            // Silently fail if audio can't play
                            console.log('Could not play notification sound:', error);
                        });
                    }
                }
            }
        }
        
        // Update last known message IDs
        lastMessageIdsRef.current = new Set(messages.map(m => m.id));
    }, [messages]);

    // Poll for new messages (only when chat is active and conversation exists)
    const isChatActive = isOpen && chatStarted && !!conversationId;
    
    // Handle updates from polling (using manual polling with env interval)
    useEffect(() => {
        if (!isChatActive || !conversationId) return;

        const pollMessages = () => {
            if (!email) return;

            axios.get(`/api/chat/conversation/${conversationId}`, {
                params: { email },
            })
                .then((response) => {
                    if (response.data.success && response.data.data && response.data.data.messages) {
                        const newMessages = response.data.data.messages;
                        setMessages((prev) => {
                            // Merge messages, avoiding duplicates
                            const existingIds = new Set(prev.map(m => m.id));
                            const uniqueNewMessages = newMessages.filter((m: Message) => !existingIds.has(m.id));
                            
                            if (uniqueNewMessages.length > 0) {
                                // Check if any new message is from admin (not user)
                                const hasAdminMessage = uniqueNewMessages.some((m: Message) => m.sender_type === 'admin');
                                
                                if (hasAdminMessage) {
                                    // Play notification sound for new admin messages
                                    console.log('🔔 New admin message received, attempting to play notification sound', uniqueNewMessages);
                                    
                                    const playSound = () => {
                                        if (audioRef.current) {
                                            try {
                                                // Reset audio to beginning and play
                                                audioRef.current.currentTime = 0;
                                                const playPromise = audioRef.current.play();
                                                if (playPromise !== undefined) {
                                                    playPromise
                                                        .then(() => {
                                                            console.log('✅ Notification sound played successfully');
                                                        })
                                                        .catch((error: any) => {
                                                            console.error('❌ Could not play notification sound:', error);
                                                            // Fallback: Use Web Audio API to generate a beep
                                                            playBeepSound();
                                                        });
                                                }
                                            } catch (error: any) {
                                                console.error('❌ Error playing notification sound:', error);
                                                // Fallback: Use Web Audio API to generate a beep
                                                playBeepSound();
                                            }
                                        } else {
                                            console.warn('⚠️ Audio ref is null, using beep fallback');
                                            playBeepSound();
                                        }
                                    };
                                    
                                    // Helper function to generate a beep sound using Web Audio API
                                    const playBeepSound = () => {
                                        try {
                                            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
                                            const oscillator = audioContext.createOscillator();
                                            const gainNode = audioContext.createGain();
                                            
                                            oscillator.connect(gainNode);
                                            gainNode.connect(audioContext.destination);
                                            
                                            oscillator.frequency.value = 800; // Beep frequency
                                            oscillator.type = 'sine';
                                            
                                            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                                            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                                            
                                            oscillator.start(audioContext.currentTime);
                                            oscillator.stop(audioContext.currentTime + 0.3);
                                        } catch (error: any) {
                                            console.error('❌ Could not play beep sound:', error);
                                        }
                                    };
                                    
                                    playSound();
                                    
                                    // Hide thank you message if admin responds
                                    if (showThankYouMessage) {
                                        setShowThankYouMessage(false);
                                    }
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
        // Make sure to read as string and convert properly
        const envInterval = import.meta.env.VITE_CHAT_POLLING_INTERVAL;
        const intervalSeconds = envInterval ? parseInt(String(envInterval), 10) : 5;
        const pollingInterval = (isNaN(intervalSeconds) || intervalSeconds < 1 ? 5 : intervalSeconds) * 1000;
        
        // Ensure minimum interval of 1 second to prevent too frequent requests
        const safeInterval = Math.max(pollingInterval, 1000);
        
        console.log('Frontend Chat Polling Interval:', safeInterval, 'ms (from env:', envInterval, ')');
        
        // Poll immediately, then at configured interval
        pollMessages();
        const interval = setInterval(pollMessages, safeInterval);

        return () => {
            clearInterval(interval);
        };
    }, [conversationId, email, isChatActive]); // Removed showThankYouMessage from dependencies to prevent constant restarts


    // Validate email format
    const isValidEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const loadConversationByEmail = async (emailToLoad?: string) => {
        const emailToUse = emailToLoad || email || initialEmail;
        if (!emailToUse || !isValidEmail(emailToUse)) return;

        try {
            setIsLoading(true);
            const response = await axios.get('/api/chat/conversation', {
                params: { email: emailToUse },
            });

            if (response.data.success && response.data.data) {
                // Check if the conversation is closed - if so, don't load it
                if (response.data.data.status === 'closed') {
                    // Conversation is closed, reset to allow new conversation
                    setConversationId(null);
                    setMessages([]);
                    setChatStarted(false);
                    setHasSentMessage(false);
                    setConversationStatus('open');
                    return;
                }
                
                setConversationId(response.data.data.id);
                const loadedMessages = response.data.data.messages || [];
                setMessages(loadedMessages);
                // Clear offline banner when we load an active conversation
                setShowThankYouMessage(false);
                setHasSentMessage(loadedMessages.length > 0);
                // Update last known message IDs when loading conversation
                lastMessageIdsRef.current = new Set(loadedMessages.map((m: Message) => m.id));
                setName(response.data.data.name);
                setEmail(emailToUse); // Update email state if loading from initialEmail
                // Update conversation status if available
                if (response.data.data.status) {
                    setConversationStatus(response.data.data.status);
                }
            }
        } catch (error) {
            console.error('Failed to load conversation:', error);
        } finally {
            setIsLoading(false);
            setIsInitialized(true);
        }
    };

    const loadConversationById = async (id: number, ownerEmail?: string) => {
        const emailToVerify = ownerEmail || email;
        if (!emailToVerify) {
            return;
        }

        try {
            setIsLoading(true);
            const response = await axios.get(`/api/chat/conversation/${id}`, {
                params: { email: emailToVerify },
            });
            if (response.data.success && response.data.data) {
                // If closed, reset so user can start fresh
                if (response.data.data.status === 'closed') {
                    setConversationId(null);
                    setMessages([]);
                    setChatStarted(false);
                    setHasSentMessage(false);
                    setConversationStatus('open');
                    return;
                }

                const loadedMessages = response.data.data.messages || [];
                setConversationId(response.data.data.id);
                setMessages(loadedMessages);
                setName(response.data.data.name);
                setEmail(response.data.data.email);
                setShowThankYouMessage(false);
                setHasSentMessage(loadedMessages.length > 0);
                lastMessageIdsRef.current = new Set(loadedMessages.map((m: Message) => m.id));
                if (response.data.data.status) {
                    setConversationStatus(response.data.data.status);
                }
                setChatStarted(true);
            }
        } catch (error) {
            console.error('Failed to load conversation by ID:', error);
        } finally {
            setIsLoading(false);
            setIsInitialized(true);
        }
    };

    // Load conversation when chat opens.
    // Use refs to avoid repeated fetches in the same open session.
    const hasAttemptedLoadByEmail = useRef(false);
    const hasAttemptedLoadById = useRef(false);
    
    useEffect(() => {
        if (!isOpen) {
            hasAttemptedLoadByEmail.current = false;
            hasAttemptedLoadById.current = false;
            return;
        }

        // Prefer loading by existing conversationId if we have one persisted
        if (conversationId && !hasAttemptedLoadById.current) {
            hasAttemptedLoadById.current = true;
            setChatStarted(true); // Ensure UI shows active chat while loading
            loadConversationById(conversationId, email || persistedState.email || undefined);
            return; // avoid double load
        }

        // Fallback: load by email
        if (email && isValidEmail(email) && !hasAttemptedLoadByEmail.current) {
            hasAttemptedLoadByEmail.current = true;
            loadConversationByEmail(email);
        }
    }, [isOpen, conversationId, email]);

    const handleStartChat = async () => {
        setEmailError('');
        setNameError('');

        const result = validateForm(
            { name, email },
            chatStartRules(),
            validationTranslate,
        );

        if (!result.valid) {
            setNameError(result.errors.name ?? '');
            setEmailError(result.errors.email ?? '');
            return;
        }

        if (isStartingChat) return;

        try {
            setIsStartingChat(true);

            // Check if there's an existing conversation for this email
            const checkResponse = await axios.get('/api/chat/conversation', {
                params: { email: email.trim() },
            });
            
            if (checkResponse.data.success && checkResponse.data.data) {
                // Check if the conversation is closed - if so, start a new one instead
                if (checkResponse.data.data.status === 'closed') {
                    // Conversation is closed, start a new chat
                    setChatStarted(true);
                    setMessages([]);
                    setConversationId(null);
                    setConversationStatus('open');
                    setIsInitialized(true);
                } else {
                    // Found existing open conversation, load it
                    setConversationId(checkResponse.data.data.id);
                    const loadedMessages = checkResponse.data.data.messages || [];
                    setMessages(loadedMessages);
                    // Clear offline banner for existing active conversation
                    setShowThankYouMessage(false);
                    setHasSentMessage(loadedMessages.length > 0);
                    // Initialize last known message IDs (don't play sound on initial load)
                    lastMessageIdsRef.current = new Set(loadedMessages.map((m: Message) => m.id));
                    setName(checkResponse.data.data.name);
                    setEmail(checkResponse.data.data.email);
                    setChatStarted(true);
                    // Update conversation status if available
                    if (checkResponse.data.data.status) {
                        setConversationStatus(checkResponse.data.data.status);
                    }
                    setIsInitialized(true);
                    
                    // Scroll to bottom to show latest messages
                    setTimeout(() => {
                        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }, 100);
                }
            } else {
                // No existing conversation, start new chat
                setChatStarted(true);
                setMessages([]);
                setConversationId(null);
                setConversationStatus('open');
                setIsInitialized(true);
            }
        } catch (error) {
            console.error('Failed to check existing conversation:', error);
            toast.error('Failed to start chat. Please try again.');
        } finally {
            setIsStartingChat(false);
        }
    };

    const handleSendMessage = async () => {
        if (isSending) return;

        const messageText = message.trim();
        const result = validateForm(
            { name, email, message: messageText },
            chatMessageRules(),
            validationTranslate,
        );

        if (!result.valid) {
            if (result.errors.name) setNameError(result.errors.name);
            if (result.errors.email) setEmailError(result.errors.email);
            return;
        }

        setMessage('');

        try {
            setIsSending(true);

            const response = await axios.post('/api/chat/send', {
                name: name.trim(),
                email: email.trim(),
                message: messageText,
            });

            if (response.data.success) {
                // Mark that we've successfully sent a message
                setHasSentMessage(true);
                
                // Update conversation ID if this is first message
                if (!conversationId && response.data.data.conversation_id) {
                    setConversationId(response.data.data.conversation_id);
                }

                // Add message to local state immediately (don't reload conversation)
                const newMessage: Message = {
                    id: response.data.data.message_id,
                    message: messageText,
                    sender_type: 'user',
                    sender_name: name.trim(),
                    created_at: new Date().toISOString(),
                };
                
                setMessages((prev) => {
                    // Check if already exists (prevent duplicates)
                    if (prev.some((msg) => msg.id === newMessage.id)) {
                        return prev;
                    }
                    return [...prev, newMessage];
                });

                // Check admin availability
                const adminStatus = response.data.data.admin_available;
                setAdminAvailable(adminStatus);

                if (adminStatus) {
                    // Admin is available, start live chat
                    setIsInitialized(true);
                    // Don't reload conversation - real-time will handle new messages
                } else {
                    // No admin available, show thank you message
                    setShowThankYouMessage(true);
                }
            }
        } catch (error: any) {
            console.error('Failed to send message:', error);

            const mapped = mapApiErrors(error.response?.data);
            if (mapped.fieldErrors.name) setNameError(String(mapped.fieldErrors.name));
            if (mapped.fieldErrors.email) setEmailError(String(mapped.fieldErrors.email));
            if (!mapped.fieldErrors.name && !mapped.fieldErrors.email) {
                toast.error(mapped.formError || 'Failed to send message. Please try again.');
            }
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
        if (!conversationId) return;

        try {
            const response = await axios.post(`/api/chat/conversation/${conversationId}/end`, {
                email,
            });
            if (response.data.success) {
                setConversationStatus('closed');
                setShowEndConfirm(false);
                
                // Clear localStorage when conversation is ended
                try {
                    localStorage.removeItem(CHAT_STORAGE_KEY);
                } catch (error) {
                    console.error('Failed to clear chat state from localStorage:', error);
                }
                
                // Show review modal
                setShowReviewModal(true);
            }
        } catch (error) {
            console.error('Failed to end conversation:', error);
        }
    };

    const handleSubmitReview = async () => {
        if (!conversationId || rating === 0) return;

        try {
            setIsSubmittingReview(true);
            const response = await axios.post(`/api/chat/conversation/${conversationId}/review`, {
                email,
                rating,
                review: review.trim() || null,
            });

            if (response.data.success) {
                setShowReviewModal(false);
                setRating(0);
                setReview('');
                
                // Clear localStorage after review is submitted
                try {
                    localStorage.removeItem(CHAT_STORAGE_KEY);
                } catch (error) {
                    console.error('Failed to clear chat state from localStorage:', error);
                }
                
                // Reset chat state
                setConversationId(null);
                setMessages([]);
                setChatStarted(false);
                setHasSentMessage(false);
                setShowThankYouMessage(false);
                setConversationStatus('open');
                
                // Optionally close the chat widget
                // setIsOpen(false);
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
        
        // Clear localStorage after review is skipped
        try {
            localStorage.removeItem(CHAT_STORAGE_KEY);
        } catch (error) {
            console.error('Failed to clear chat state from localStorage:', error);
        }
        
        // Reset chat state
        setConversationId(null);
        setMessages([]);
        setChatStarted(false);
        setHasSentMessage(false);
        setShowThankYouMessage(false);
        setConversationStatus('open');
    };


    return (
        <div dir="ltr" lang="en" className="chat-en" style={{ direction: 'ltr' }}>
            {/* Floating Chat Button */}
            <button
                onClick={() => {
                    const willOpen = !isOpen;
                    setIsOpen(willOpen);
                    
                    // If closing, clear persisted state (user explicitly closed)
                    if (!willOpen) {
                        try {
                            localStorage.removeItem(CHAT_STORAGE_KEY);
                        } catch (error) {
                            console.error('Failed to clear chat state from localStorage:', error);
                        }
                        // Reset form state when closing
                        setHasSentMessage(false);
                        setShowThankYouMessage(false);
                        setMessages([]);
                        setConversationId(null);
                        setIsInitialized(false);
                    } else {
                        // Reset form state when opening chat (if starting new conversation)
                        if (!conversationId) {
                            setHasSentMessage(false);
                            setShowThankYouMessage(false);
                        }
                    }
                }}
                className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 transition-all duration-300 flex items-center justify-center group"
                aria-label="Open chat"
            >
                {isOpen ? (
                    <X className="h-6 w-6" />
                ) : (
                    <MessageCircle className="h-6 w-6 group-hover:scale-110 transition-transform" />
                )}
            </button>

            {/* Chat Box */}
            {isOpen && (
                <div
                    ref={chatBoxRef}
                    dir="ltr"
                    lang="en"
                    className="fixed bottom-24 right-6 z-40 w-96 h-[600px] bg-background border rounded-lg shadow-2xl flex flex-col"
                    style={{ direction: 'ltr' }}
                >
                    {/* Header */}
                    <div className="bg-primary text-primary-foreground p-4 rounded-t-lg flex items-center justify-between">
                        <div>
                            <h3 className="font-semibold">Chat with us</h3>
                            <p className="text-xs text-primary-foreground/80">We're here to help!</p>
                        </div>
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                // Clear persisted state when user explicitly closes
                                try {
                                    localStorage.removeItem(CHAT_STORAGE_KEY);
                                } catch (error) {
                                    console.error('Failed to clear chat state from localStorage:', error);
                                }
                        // Reset state
                        setHasSentMessage(false);
                        setShowThankYouMessage(false);
                        setMessages([]);
                        setConversationId(null);
                        setIsInitialized(false);
                        setChatStarted(false);
                            }}
                            className="text-primary-foreground hover:text-primary-foreground/80 transition-colors"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {showThankYouMessage && (
                            <div className="chat-thankyou text-center py-8 rounded-lg p-6">
                                <MessageCircle className="h-12 w-12 mx-auto mb-3" />
                                <p className="font-semibold text-base mb-2">Thank you for your message!</p>
                                <p className="text-sm">We will get back to you as soon as possible.</p>
                            </div>
                        )}

                        {messages.length === 0 && !isLoading && !showThankYouMessage && chatStarted && (
                            <div className="text-center text-muted-foreground py-8">
                                <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                <p>Start a conversation with us!</p>
                            </div>
                        )}

                        {!chatStarted && (
                            <div className="text-center text-muted-foreground py-8">
                                <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                <p className="font-semibold mb-1">Welcome!</p>
                                <p className="text-sm">Enter your details below to start chatting with us.</p>
                            </div>
                        )}

                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-lg px-4 py-2 ${
                                        msg.sender_type === 'user'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-foreground'
                                    }`}
                                >
                                    {msg.sender_type === 'admin' && (
                                        <p className="text-xs font-semibold mb-1 opacity-80">{msg.sender_name}</p>
                                    )}
                                    <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                                    <p className="text-xs opacity-70 mt-1">
                                        {new Date(msg.created_at).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </p>
                                </div>
                            </div>
                        ))}

                        {isLoading && messages.length === 0 && (
                            <div className="flex justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                        )}


                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="border-t p-4 space-y-3">
                        {/* Show name and email fields with Start Chat button if chat hasn't started */}
                        {!chatStarted && (
                            <div className="space-y-3">
                                <div>
                                    <Input
                                        type="text"
                                        placeholder="Your name"
                                        value={name}
                                        onChange={(e) => {
                                            setName(e.target.value);
                                            setNameError('');
                                        }}
                                        disabled={isStartingChat || showThankYouMessage}
                                        className={nameError ? 'border-destructive ring-2 ring-destructive/15' : ''}
                                    />
                                    <FormFieldError message={nameError} />
                                </div>
                                <div>
                                    <Input
                                        type="text"
                                        placeholder="Your email"
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            setEmailError('');
                                        }}
                                        disabled={isStartingChat || showThankYouMessage}
                                        className={emailError ? 'border-destructive ring-2 ring-destructive/15' : ''}
                                    />
                                    <FormFieldError message={emailError} />
                                </div>
                                <Button
                                    onClick={handleStartChat}
                                    disabled={isStartingChat || !name.trim() || !email.trim()}
                                    className="w-full"
                                >
                                    {isStartingChat ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                            Starting Chat...
                                        </>
                                    ) : (
                                        'Start Chat'
                                    )}
                                </Button>
                            </div>
                        )}

                        {/* Show message input only if chat has started and conversation is not closed */}
                        {chatStarted && !showThankYouMessage && conversationStatus !== 'closed' && (
                            <div className="space-y-2">
                                <div className="flex gap-2">
                                    <Textarea
                                        placeholder="Type your message..."
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                        disabled={isSending}
                                        className="resize-none min-h-[60px]"
                                        rows={2}
                                    />
                                    <div className="flex flex-col gap-2">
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
                                        {/* Only show End Conversation button if there's an active conversation */}
                                        {conversationId && (
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setShowEndConfirm(true)}
                                                className="self-end end-chat-btn"
                                                title="End Chat"
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                {/* Only show End Conversation button if there's an active conversation */}
                                {conversationId && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setShowEndConfirm(true)}
                                        className="w-full text-xs text-muted-foreground end-chat-btn"
                                    >
                                        End Conversation
                                    </Button>
                                )}
                            </div>
                        )}
                        {conversationStatus === 'closed' && (
                            <div className="text-center text-muted-foreground py-4">
                                <p className="text-sm">This conversation has been ended.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* End Conversation Confirmation Modal */}
            {showEndConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" dir="ltr" lang="en" style={{ direction: 'ltr', textAlign: 'left' }}>
                    <div className="end-chat-modal bg-background rounded-lg shadow-lg w-full max-w-md mx-4 p-6" dir="ltr" lang="en" style={{ direction: 'ltr', textAlign: 'left' }}>
                        <h3 className="end-chat-modal__title text-lg font-semibold mb-4" style={{ textAlign: 'left' }}>End Conversation</h3>
                        <p className="end-chat-modal__body text-muted-foreground mb-4" style={{ textAlign: 'left' }}>
                            Are you sure you want to end this conversation? This action cannot be undone.
                        </p>
                        <div className="flex gap-2 justify-end" style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                            <Button
                                variant="outline"
                                onClick={() => setShowEndConfirm(false)}
                                style={{ order: 1 }}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleEndConversation}
                                style={{ order: 2 }}
                            >
                                End Conversation
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Review Modal */}
            {showReviewModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" dir="ltr" lang="en" style={{ direction: 'ltr', textAlign: 'left' }}>
                    <div className="bg-background rounded-lg shadow-lg w-full max-w-md mx-4 p-6 space-y-4" dir="ltr" lang="en" style={{ direction: 'ltr', textAlign: 'left' }}>
                        <h3 className="text-lg font-semibold" style={{ textAlign: 'left' }}>Rate Your Experience</h3>
                        <div style={{ textAlign: 'left' }}>
                            <label className="text-sm font-medium mb-2 block" style={{ textAlign: 'left' }}>
                                Rating <span className="text-destructive">*</span>
                            </label>
                            <div className="flex gap-2" style={{ flexDirection: 'row', justifyContent: 'flex-start' }}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setRating(star)}
                                        className="focus:outline-none"
                                        style={{ order: star }}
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
                        <div style={{ textAlign: 'left' }}>
                            <label className="text-sm font-medium mb-2 block" style={{ textAlign: 'left' }}>
                                Review (Optional)
                            </label>
                            <Textarea
                                placeholder="Share your feedback..."
                                value={review}
                                onChange={(e) => setReview(e.target.value)}
                                rows={4}
                                maxLength={1000}
                                dir="ltr"
                                style={{ direction: 'ltr', textAlign: 'left' }}
                            />
                            <p className="text-xs text-muted-foreground mt-1" style={{ textAlign: 'left' }}>
                                {review.length}/1000 characters
                            </p>
                        </div>
                        <div className="flex gap-2 justify-end" style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                            <Button
                                variant="outline"
                                onClick={handleSkipReview}
                                disabled={isSubmittingReview}
                                style={{ order: 1 }}
                            >
                                Skip
                            </Button>
                            <Button
                                onClick={handleSubmitReview}
                                disabled={isSubmittingReview || rating === 0}
                                style={{ order: 2 }}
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
                    </div>
                </div>
            )}
        </div>
    );
}

