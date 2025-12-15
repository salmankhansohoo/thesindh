# Chat Polling Configuration

## Environment Variable

Add this to your `.env` file to configure the polling interval:

```env
# Chat polling interval in seconds (default: 5 seconds)
VITE_CHAT_POLLING_INTERVAL=5
```

## How It Works

- The polling interval is configurable via `VITE_CHAT_POLLING_INTERVAL` in `.env`
- Value is in **seconds** (will be converted to milliseconds internally)
- Default is **5 seconds** if not set
- Minimum value: 1 second (for performance reasons)

## Examples

```env
# Poll every 5 seconds (default)
VITE_CHAT_POLLING_INTERVAL=5

# Poll every 3 seconds
VITE_CHAT_POLLING_INTERVAL=3

# Poll every 10 seconds
VITE_CHAT_POLLING_INTERVAL=10
```

## Important Notes

1. **VITE_ prefix is required** - This makes the variable available to the frontend
2. **Restart Vite** after changing `.env`:
   ```bash
   npm run dev
   ```
3. **Value is in seconds** - The system automatically converts to milliseconds
4. **Applies to all polling** - Both admin panel and frontend chat widget use this interval

## Where It's Used

- Admin panel: Polls messages when a conversation is selected
- Frontend chat widget: Polls messages when chat is open and active

Both use the same interval for consistency.

