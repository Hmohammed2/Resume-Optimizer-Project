const express = require('express');
const rateLimit = require("express-rate-limit");
const multer = require('multer');
const { createOptimization, extractKeywords, improvementSuggestions, analyzeInitial } = require("../controllers/resumeController");
const { optionalAuth } = require('../middleware/authMiddleware');
const { importResume, exportDocx,
    exportPdfResume, exportPdfCoverLetter } = require('../services/resumeExporter');

const router = express.Router();
// 🔒 Rate limiting: 10 requests per minute per IP
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10,
    message: {
        error: "Too many requests. Please wait a minute and try again.",
    },
});

const upload = multer({ dest: "uploads/" });

router.post("/create", optionalAuth, express.json(), limiter, createOptimization);
router.post("/analyze-initial", optionalAuth, express.json(), limiter, analyzeInitial);
router.post("/improvement-suggestions", optionalAuth, express.json(), limiter, improvementSuggestions)
router.post("/extract-keywords", optionalAuth, express.json(), limiter, extractKeywords);
router.post("/import", upload.single("resume"), importResume);
router.post("/export/pdfResume", express.json(), limiter, exportPdfResume);
router.post("/export/pdfCoverLetter", express.json(), limiter, exportPdfCoverLetter);
router.post("/export/docx", express.json(), limiter, exportDocx);

module.exports = router
