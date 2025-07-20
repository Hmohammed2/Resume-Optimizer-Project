const mongoose = require('mongoose');
const { Schema } = mongoose;

// Main user schema
const UserSchema = new Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    password: { type: String, required: true },
    refreshToken: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    activationToken: { type: String, default: null },
    resetToken: { type: String, default: null },
    resetTokenExpiration: { type: Date },
}, { timestamps: true });

// Virtual field for subscription
UserSchema.virtual("subscription", {
    ref: "Subscription", // Name of the Subscription model
    localField: "_id",   // Field in User model
    foreignField: "user_id", // Field in Subscription model
});

// Enable virtuals in JSON output
UserSchema.set("toJSON", { virtuals: true });
UserSchema.set("toObject", { virtuals: true });

const User = mongoose.model('User', UserSchema);

module.exports = User;
