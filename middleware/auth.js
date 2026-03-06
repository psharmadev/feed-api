const authMiddleware = (req, res, next) => {
    const header = req.headers.authorization;

    // Checking header for mock auth token
    if(!header || !header.startsWith('Bearer mock-')) {
        return res.status(401).json({error: "Invalid or missing token"});
    }

    // Getting userid from token
    const headerArr = header.split('mock-');
    req.userId = headerArr[1];

    next();
};

module.exports = authMiddleware;