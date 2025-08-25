const Application = require("../model/Application");
const logger = require("../logger");
const { encryptResume, decryptResume } = require("../utils/Encryption")

// @desc    Get all applications for the logged-in user
// @route   GET /api/applications
exports.getApplications = async (req, res) => {
    logger.debug("GET /applications – start");
    try {
        const userId = req.user.id;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        // Fetch only applications for this user
        const apps = await Application.find({ user_id: userId });

        // Decrypt resume for each app
        const appsWithResume = apps.map(app => {
            let resumeData = null;
            if (app.encryptedResume) {
                try {
                    const decryptedBuffer = decryptResume(app.encryptedResume);
                    resumeData = JSON.parse(decryptedBuffer.toString());
                } catch (err) {
                    logger.warn(`Failed to decrypt resume for app ${app._id}: ${err.message}`);
                }
            }
            return {
                ...app.toObject(),
                resumeData, // attach decrypted resume
            };
        });

        logger.info(`GET /applications – success; count=${apps.length}`);
        res.status(200).json(appsWithResume);
    } catch (err) {
        logger.error(`GET /applications – error: ${err.message}`);
        res.status(500).json({ message: "Failed to fetch applications" });
    }
};


// @desc    Create new application for logged-in user
// @route   POST /api/applications
exports.createApplication = async (req, res) => {
    logger.debug("POST /applications – start");
    try {
        const userId = req.user.id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const buffer = Buffer.from(JSON.stringify(req.body.resumeText));
        // Encrypt the buffer
        const encryptedBuffer = encryptResume(buffer);
        // Generate a unique filename (optional)

        // Attach userId to the new application
        const newApp = new Application({ user_id: userId, encryptedResume: encryptedBuffer, ...req.body });
        await newApp.save();
        logger.info(`POST /applications – created; id=${newApp._id}`);
        res.status(201).json(newApp);
    } catch (err) {
        logger.error(`POST /applications – error: ${err.message}`);
        res.status(400).json({ message: "Failed to create application" });
    }
};
// @desc    Update application (only by owner)
// @route   PUT /api/applications/:id
exports.updateApplication = async (req, res) => {
    try {
        const userId = req.user.id;
        logger.debug(`PUT /applications/${req.params.id} from user ${userId} – start`);
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        // Find application by ID and userId
        const updated = await Application.findOneAndUpdate(
            { _id: req.params.id, user_id: userId },
            req.body,
            { new: true }
        );

        if (!updated) {
            logger.warn(`PUT /applications/${req.params.id} – not found or unauthorized`);
            return res.status(404).json({ message: "Application not found or not authorized" });
        }

        logger.info(`PUT /applications/${req.params.id} – success`);
        res.json(updated);
    } catch (err) {
        logger.error(`PUT /applications/${req.params.id} – error: ${err.message}`);
        res.status(400).json({ message: "Failed to update application" });
    }
};

// @desc    Delete application (only by owner)
// @route   DELETE /api/applications/:id
exports.deleteApplication = async (req, res) => {
    logger.debug(`DELETE /applications/${req.params.id} – start`);
    try {
        const userId = req.user.id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        // Delete only if the application belongs to the user
        const deleted = await Application.findOneAndDelete({ _id: req.params.id, user_id: userId });

        if (!deleted) {
            logger.warn(`DELETE /applications/${req.params.id} – not found or unauthorized`);
            return res.status(404).json({ message: "Application not found or not authorized" });
        }

        logger.info(`DELETE /applications/${req.params.id} – success`);
        res.json({ success: true });
    } catch (err) {
        logger.error(`DELETE /applications/${req.params.id} – error: ${err.message}`);
        res.status(500).json({ message: "Failed to delete application" });
    }
};
