# Custom Polling System for Chat

## Overview

We've replaced WebSocket (Pusher/Reverb) with a **custom polling system** that:
- ✅ **100% Free** - No third-party services required
- ✅ **Works on shared hosting** - No server processes needed
- ✅ **Efficient** - Only polls when chat is active
- ✅ **Automatic cleanup** - Stops polling when chat is closed

## Architecture

### Frontend Components

1. **`useChatPolling` Hook** (`resources/js/hooks/useChatPolling.ts`)
   - Reusable React hook for polling any endpoint
   - Automatically starts/stops based on `enabled` flag
   - Handles cleanup and prevents duplicate requests
   - Configurable polling interval (default: 1 second)

2. **Admin Chat** (`resources/js/pages/Admin/Chat/Index.tsx`)
   - Polls conversation list every **2 seconds** (when admin panel is open)
   - Polls messages every **1 second** (when a conversation is selected)
   - Automatically stops polling when conversation is deselected

3. **Frontend Chat Widget** (`resources/js/components/Chat/ChatWidget.tsx`)
   - Polls messages every **1 second** (when chat is open and active)
   - Automatically stops polling when chat is closed

### Backend Endpoints

All endpoints are optimized for frequent polling:

1. **`GET /admin/chat`** - Returns conversation list
2. **`GET /admin/chat/{id}/messages`** - Returns messages for a conversation
3. **`GET /api/chat/conversation?conversation_id={id}`** - Returns conversation with messages (frontend)

## How It Works

### Polling Lifecycle

1. **Start Polling**: When chat becomes active (opened, conversation selected)
   - Hook checks `enabled` flag
   - Immediately makes first request
   - Sets up interval for subsequent requests

2. **During Polling**: 
   - Requests are made at specified intervals
   - Previous requests are cancelled if still pending (prevents duplicate requests)
   - New data is merged with existing data (prevents duplicates)

3. **Stop Polling**: When chat becomes inactive (closed, conversation deselected)
   - Hook detects `enabled` is false
   - Clears interval
   - Cancels any pending requests
   - Cleans up resources

### Performance Optimizations

1. **Duplicate Prevention**: Messages/conversations are checked by ID before adding
2. **Request Cancellation**: Previous requests are aborted if new one starts
3. **Conditional Polling**: Only polls when actually needed
4. **Efficient Merging**: Only adds new items, doesn't replace entire lists

## Usage Examples

### Basic Polling Hook

```typescript
import { useChatPolling } from '@/hooks/useChatPolling';

const { isPolling, lastUpdate, manualPoll } = useChatPolling('/api/endpoint', {
    enabled: isActive, // Only poll when active
    interval: 1000,    // Poll every 1 second
    onUpdate: (data) => {
        // Handle new data
        console.log('New data:', data);
    },
    onError: (error) => {
        // Handle errors
        console.error('Polling error:', error);
    },
});
```

### Conversation List Polling

```typescript
import { useConversationListPolling } from '@/hooks/useChatPolling';

const { isPolling } = useConversationListPolling(true); // Always poll when admin panel is open
```

### Message Polling

```typescript
import { useConversationMessagesPolling } from '@/hooks/useChatPolling';

const { isPolling } = useConversationMessagesPolling(
    conversationId,  // Conversation ID or null
    !!conversationId // Only poll when conversation is selected
);
```

## Benefits Over WebSocket

1. **No Setup Required**: Works immediately, no configuration needed
2. **Works Everywhere**: Works on shared hosting, localhost, production
3. **No Dependencies**: No need for Pusher, Reverb, or any external services
4. **Simple Debugging**: Easy to debug with browser DevTools
5. **Automatic Fallback**: If one request fails, next one will retry

## Trade-offs

- **Slight Delay**: Messages appear within 1 second (vs instant with WebSocket)
- **More Requests**: More HTTP requests (but only when chat is active)
- **Server Load**: Slightly more server load (but minimal with proper caching)

## Future Improvements

- Add response caching to reduce database queries
- Implement exponential backoff on errors
- Add request deduplication at backend level
- Consider WebSocket as optional enhancement (not replacement)

