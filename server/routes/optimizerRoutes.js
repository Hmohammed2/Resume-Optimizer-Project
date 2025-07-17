const express = require('express');
const rateLimit = require("express-rate-limit");
const multer = require('multer')
const { createOptimization, importResume, exportDocx, exportPdfResume, exportPdfCoverLetter } = require("../controllers/optimizeController");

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

router.post("/create", limiter, express.json(), createOptimization);
router.post("/import", upload.single("resume"), importResume);
router.post("/export/pdfResume", express.json(), exportPdfResume);
router.post("/export/pdfCoverLetter", express.json(), exportPdfCoverLetter);
router.post("/export/docx", express.json(), exportDocx);

module.exports = router
