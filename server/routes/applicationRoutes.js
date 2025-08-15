const express = require("express");
const cookieParser = require('cookie-parser');
const {
    getApplications,
    createApplication,
    updateApplication,
    deleteApplication,
} = require("../controllers/applicationController");
const { ensureSelfParam, authMiddleware } = require('../middleware/authMiddleware')

const router = express.Router();

router.use(cookieParser());
router.use(express.json());

router.use(authMiddleware)

router.get("/", getApplications);
router.post("/", createApplication);
router.put("/:id", ensureSelfParam, updateApplication);
router.delete("/:id", ensureSelfParam, deleteApplication);

module.exports = router;
