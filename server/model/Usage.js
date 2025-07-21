const mongoose = require('mongoose');
const { Schema } = mongoose;

// Track daily usage per user or IP
const UsageSchema = new Schema({
  key: {
    type: String,
    required: true,
    index: true
  },
  date: {
    type: Date,
    required: true,
    index: true,
    // always stored at midnight UTC of the day
    default: () => new Date(new Date().setUTCHours(0, 0, 0, 0))
  },
  count: {
    type: Number,
    default: 0
  },
  // New fields for token tracking
  inputTokens: {
    type: Number,
    default: 0
  },
  outputTokens: {
    type: Number,
    default: 0
  },
  totalTokens: {
    type: Number,
    default: 0
  }
});

// Increment usage count and tokens for a given key (userId or IP) and date
UsageSchema.statics.increment = async function (key, usageData = {}) {
  const today = new Date(new Date().setUTCHours(0, 0, 0, 0));
  const { prompt_tokens = 0, completion_tokens = 0, total_tokens = 0 } = usageData;

  const usage = await this.findOneAndUpdate(
    { key, date: today },
    {
      $inc: {
        count: 1,
        inputTokens: prompt_tokens,
        outputTokens: completion_tokens,
        totalTokens: total_tokens
      }
    },
    { upsert: true, new: true }
  );
  return usage.count;
};

UsageSchema.statics.incrementForGuest = async function (key, usageData = {}) {
  const { prompt_tokens = 0, completion_tokens = 0, total_tokens = 0 } = usageData;

  const usage = await this.findOneAndUpdate(
    { key }, // only track by key
    {
      $inc: {
        count: 1,
        inputTokens: prompt_tokens,
        outputTokens: completion_tokens,
        totalTokens: total_tokens
      },
      $set: { date: new Date() } // update date for record keeping
    },
    { upsert: true, new: true }
  );
  return usage.count;
};

// Get guest usage count
UsageSchema.statics.getGuestUsage = async function (key) {
  const usage = await this.findOne({ key });
  return usage?.count || 0;
};

// Decrement the usage count (for rollback)
UsageSchema.statics.decrement = async function (key) {
  const today = new Date(new Date().setUTCHours(0, 0, 0, 0));
  const usage = await this.findOneAndUpdate(
    { key, date: today, count: { $gt: 0 } },
    { $inc: { count: -1 } },
    { new: true }
  );
  return usage ? usage.count : 0;
};

module.exports = mongoose.model('Usage', UsageSchema);
