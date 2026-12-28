const mongoose = require('mongoose');

const MealCookEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  weekStart: { type: Date, required: true },
  cookedAt: { type: Date, default: Date.now }
}, { timestamps: true });

MealCookEventSchema.index({ userId: 1, name: 1, weekStart: 1 }, { unique: true });

module.exports = mongoose.model('MealCookEvent', MealCookEventSchema);
