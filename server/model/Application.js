const mongoose = require("mongoose");
const { Schema } = mongoose;

const applicationSchema = new Schema(
    {
        user_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        company: { type: String, required: true },
        role: { type: String, required: true },
        appliedDate: { type: String }, // ISO date string
        location: { type: String },
        salaryType: { type: String, enum: ["fixed", "range"], default: "fixed" },
        salary: { type: String },      // if fixed
        salaryMin: { type: String },   // if range
        salaryMax: { type: String },   // if range
        encryptedResume: { type: Buffer },
        status: {
            type: String,
            enum: ["Applied", "Interview", "Offer", "Rejected"],
            default: "Applied"
        },
        description: { type: String }, // job description text
    },
    { timestamps: true } // adds createdAt & updatedAt
);

module.exports = mongoose.model("Application", applicationSchema);
