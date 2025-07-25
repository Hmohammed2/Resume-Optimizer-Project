const jwt = require("jsonwebtoken");
const logger = require('../logger');

const authMiddleware = (req, res, next) => {
    const token = req.cookies?.token ||
        req.header("Authorization")?.replace(/^Bearer\s+/, "");
    logger.info(`authMiddleware – start; token present: ${!!token}`);

    if (!token) {
        logger.warn(`authMiddleware – no token provided`);
        return res.status(401).json({ status: "error", message: "No access token provided" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET_TOKEN);
        const userId = String(payload.userId || payload.sub); // depending on your setup
        logger.info(`authMiddleware – token verified; userId: ${userId}`);
        req.user = { id: userId };
        next();
    } catch (err) {
        const msg = err.name === "TokenExpiredError"
            ? "Access token expired"
            : "Invalid access token";
        logger.error(`authMiddleware – ${msg}: ${err.message}`);
        res.status(401).json({ status: "error", message: msg });
    }
};

const optionalAuth = (req, res, next) => {
    // 1) Extract token from cookies or Authorization header
    const raw = req.cookies?.token || req.header('Authorization')?.replace(/^Bearer\s+/, '');

    // 2) Determine real client IP (Cloudflare / Proxy aware)
    const realIp = req.headers['cf-connecting-ip']
        || (req.headers['x-forwarded-for']?.split(',')[0]?.trim())
        || req.ip
        || req.connection?.remoteAddress
        || 'unknown';

    // 3) If JWT is present and valid, treat as signed-in user
    if (raw) {
        try {
            const payload = jwt.verify(raw, process.env.JWT_SECRET_TOKEN);
            req.user = { _id: String(payload.userId || payload.sub) };
            logger.info(`optionalAuth – token valid, userId: ${req.user._id}, IP: ${realIp}`);
        } catch (err) {
            logger.warn(`optionalAuth – invalid token, continuing as guest. IP: ${realIp}. Error: ${err.message}`);
        }
    } else {
        logger.info(`optionalAuth – no token, continuing as guest. IP: ${realIp}`);
    }

    // 4) Determine usage key
    if (req.user) {
        req.isSignedIn = true;
        req.usageKey = req.user._id;
    } else {
        req.isSignedIn = false;
        let guestId = req.cookies?.guestUsageId;

        // Generate a fingerprint based on real IP + User-Agent
        const userAgent = req.headers['user-agent'] || 'unknown';
        const ipFingerprint = `${realIp}-${userAgent}`;

        // If no guest cookie exists, use IP fingerprint
        if (!guestId) {
            guestId = ipFingerprint;
            logger.info(`optionalAuth – no guestId cookie, using IP-UA fingerprint: ${guestId}`);

            // Set guest cookie for future requests
            res.cookie('guestUsageId', guestId, {
                maxAge: 365 * 24 * 60 * 60 * 1000,
                httpOnly: true,
                sameSite: 'lax',
            });
        }

        req.usageKey = guestId;
    }

    // Attach real IP for downstream usage
    req.realIp = realIp;

    next();
};

const ensureSelfParam = (paramName = "userId") => (req, res, next) => {
    const ownsResource = req.user.id === req.params[paramName];
    logger.info(`ensureSelfParam – checking ownership; userId: ${req.user.id}; param(${paramName}): ${req.params[paramName]}`);
    if (!ownsResource) {
        logger.warn(`ensureSelfParam – forbidden; userId ${req.user.id} does not match param ${paramName}`);
        return res.status(403).json({ message: "Forbidden" });
    }
    logger.info(`ensureSelfParam – ok`);
    next();
};


module.exports = { authMiddleware, ensureSelfParam, optionalAuth };
