const express = require('express');
const rateLimit = require("express-rate-limit");
const multer = require('multer')
const { createOptimization, importResume, exportDocx, exportPdfResume, exportPdfCoverLetter } = require("../controllers/optimizeController");
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// 🔒 Rate limiting: 5 requests per minute per IP
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5,
    message: {
        error: "Too many requests. Please wait a minute and try again.",
    },
});
const freeRunLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000,   // 1 day
    max: 1,                          // 1 free run per IP per day
    skip: (req) => !!req.user,       // skip if the user is signed in
    keyGenerator: (req) => req.ip,
    message: {
        error: "You’ve reached the free limit. Please sign up to run again.",
    },
});

router.post("/create", express.json(), limiter, freeRunLimiter, createOptimization);
router.post("/import", upload.single("resume"), importResume);
router.post("/export/pdfResume", express.json(), authMiddleware, exportPdfResume);
router.post("/export/pdfCoverLetter", express.json(), authMiddleware, exportPdfCoverLetter);
router.post("/export/docx", express.json(), authMiddleware, exportDocx);

module.exports = router
