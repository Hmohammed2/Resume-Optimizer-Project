const express = require('express');
const rateLimit = require("express-rate-limit");
const multer = require('multer');
const { createOptimization, extractKeywords, improvementSuggestions, analyzeInitial, saveResume, getResumes, deleteResume } = require("../controllers/resumeController");
const { optionalAuth, authMiddleware, ensureSelfParam } = require('../middleware/authMiddleware');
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
router.use(express.json())

router.post("/create", optionalAuth, limiter, createOptimization);
router.post("/analyze-initial", optionalAuth, limiter, analyzeInitial);
router.post("/improvement-suggestions", optionalAuth, limiter, improvementSuggestions)
router.post("/extract-keywords", optionalAuth, limiter, extractKeywords);
router.post("/import", upload.single("resume"), importResume);
router.post("/export/pdfResume", limiter, exportPdfResume);
router.post("/export/pdfCoverLetter", limiter, exportPdfCoverLetter);
router.post("/export/docx", limiter, exportDocx);
router.get("/", authMiddleware, getResumes);
router.delete("/:id", authMiddleware, deleteResume)
router.post("/save", authMiddleware, saveResume);

module.exports = router
