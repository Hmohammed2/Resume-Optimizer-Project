const express = require('express');
const rateLimit = require("express-rate-limit");
const multer = require('multer')
const { createOptimization, importResume, exportDocx, 
exportPdfResume, exportPdfCoverLetter, extractKeywords, improvementSuggestions, analyzeInitial } = require("../controllers/optimizeController");
const { authMiddleware, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// 🔒 Rate limiting: 10 requests per minute per IP
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10,
    message: {
        error: "Too many requests. Please wait a minute and try again.",
    },
});

router.post("/create", optionalAuth, express.json(), limiter, createOptimization);
router.post("/analyze-initial", optionalAuth, express.json(), limiter, analyzeInitial);
router.post("/improvement-suggestions", optionalAuth, express.json(), limiter, improvementSuggestions)
router.post("/extract-keywords", optionalAuth, express.json(), limiter, extractKeywords);
router.post("/import", upload.single("resume"), importResume);
router.post("/export/pdfResume", express.json(), limiter, exportPdfResume);
router.post("/export/pdfCoverLetter", express.json(), limiter, exportPdfCoverLetter);
router.post("/export/docx", express.json(), limiter, exportDocx);

module.exports = router
