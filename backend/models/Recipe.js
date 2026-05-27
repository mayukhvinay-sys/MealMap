const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  name: { type: String, default: "Anonymous" },
  text: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  date: { type: Date, default: Date.now }
});

const RecipeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  image: String,
  ingredients: [String],
  steps: [String],
  cookTime: String,
  rating: { type: Number, default: 0 },  // base rating
  sourceUrl: String,
  tags: [String],
  comments: [CommentSchema]

}, { timestamps: true });

module.exports = mongoose.model('Recipe', RecipeSchema);
