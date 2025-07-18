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
    logger.info(`authMiddleware – token verified; userId: ${userId}; role: ${role}`);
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


module.exports = { authMiddleware, ensureSelfParam };
