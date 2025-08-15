const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// AES key for encryption (should come from env in production)
const MASTER_KEY = crypto.randomBytes(32); // Replace with process.env.MASTER_KEY

const RESUME_STORAGE_PATH = path.join(__dirname, "resumes");
if (!fs.existsSync(RESUME_STORAGE_PATH)) {
    fs.mkdirSync(RESUME_STORAGE_PATH);
}

// Encryption helpers
function encryptResume(fileBuffer) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", MASTER_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]);
}

function decryptResume(encryptedBuffer) {
    const iv = encryptedBuffer.slice(0, 12);
    const tag = encryptedBuffer.slice(12, 28);
    const ciphertext = encryptedBuffer.slice(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", MASTER_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

module.exports = { decryptResume, encryptResume }