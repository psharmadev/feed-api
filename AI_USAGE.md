# AI_USAGE.md - Rate Limiting Implementation

### 1. Prompts Used
"How can I implement a per-user rate limiting middleware in Node.js Express for a specific endpoint without using external libraries like express-rate-limit?"

### 2. AI Response Summary
The AI suggested using an in-memory object to store `userId` as a key and an integer `count` as the value, resetting the entire object every 60 seconds using `setInterval`.

### 3. What I Modified or Improved
* **Sliding Window vs. Fixed Window:** The AI suggested a fixed window (resetting every minute). I improved this to a **Sliding Window** by storing an array of timestamps. This prevents a user from making 5 posts at 0:59 and 5 more at 1:01 (10 posts in 2 seconds).
* **Memory Management:** I ensured the middleware filters out old timestamps on every request to prevent the `Map` from growing indefinitely.
* **Key Strategy:** I explicitly used `req.userId` (from the Auth header) instead of `req.ip` to ensure the limit follows the user across different devices/networks.

### 4. One AI Suggestion I Rejected
**Rejected Suggestion:** Using `setInterval` to clear the global rate limit object every minute.
**Reason:** In a production environment, `setInterval` is unreliable for state clearing and doesn't account for individual user windows. It also creates a "burst" vulnerability at the edge of the reset interval. I opted for a request-time filtering logic which is more accurate for per-user limits.