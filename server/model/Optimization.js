const mongoose = require('mongoose');
const { Schema } = mongoose;

const OptimizationSchema = new Schema({
  usageKey: {
    type: String, // Reference to the user or guest
    required: true,
    index: true
  },
  plan: {
    type: String, // "free" | "pro" | "guest"
    required: true
  },
  tokens: {
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 }
  },
  requestMeta: {
    resumeLength: { type: Number, default: 0 },        // Character length only
    jobDescriptionLength: { type: Number, default: 0 } // Character length only
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Optimization', OptimizationSchema);
