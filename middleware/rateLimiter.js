const userRequests = new Map(); // Key: userId, Value: Array of timestamps

const postRateLimiter = (req, res, next) => {
    const userId = req.userId; // Populated by your auth middleware
    const now = Date.now();
    const WINDOW_MS = 60 * 1000; // 1 minute
    const MAX_POSTS = 5;

    if (!userRequests.has(userId)) {
        userRequests.set(userId, []);
    }

    let timestamps = userRequests.get(userId);

    // Filter out timestamps older than 1 minute (Slide the window)
    timestamps = timestamps.filter(timestamp => now - timestamp < WINDOW_MS);
    
    if (timestamps.length >= MAX_POSTS) {
        return res.status(429).json({ error: "Rate limit exceeded" });
    }

    // Record current request and update map
    timestamps.push(now);
    userRequests.set(userId, timestamps);
    
    next();
};

module.exports = postRateLimiter;