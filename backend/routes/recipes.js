const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const getUserFromHeader = async (req) => {
  const auth = req.headers.authorization;
  if (!auth) return null;
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    return user;
  } catch (err) {
    return null;
  }
};

// list
router.get('/', async (req, res) => {
  try {
    const { limit = 90, tag } = req.query;
    const filter = {};
    if (tag) filter.tags = tag;
    const recipes = await Recipe.find(filter).limit(parseInt(limit)).sort({ createdAt: -1 });
    res.json(recipes);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
//search
router.get('/search', async (req, res) => {
  try {
    const q = req.query.q || '';
    const regex = new RegExp(q, 'i');

    const recipes = await Recipe.find({
      $or: [
        { title: regex },
        { description: regex },
        { ingredients: regex }
      ]
    }).limit(50);

    res.json(recipes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Recipe by ID route (must be last)
router.get('/:id', async (req, res) => {
  try {
    const r = await Recipe.findById(req.params.id);
    if (!r) return res.status(404).json({ error: 'Recipe not found' });
    res.json(r);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/comment', async (req, res) => {
  try {
    const { name, text, rating } = req.body;

    const recipe = await Recipe.findById(req.params.id);
    recipe.comments.push({ name, text, rating });
    
    await recipe.save();
    res.json({ success: true, comments: recipe.comments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// toggle favorite
router.post('/:id/favorite', async (req, res) => {
  try {
    const user = await getUserFromHeader(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const recipeId = req.params.id;
    const idx = user.favorites.findIndex(f => f.toString() === recipeId);
    if (idx >= 0) user.favorites.splice(idx, 1);
    else user.favorites.push(recipeId);
    await user.save();
    res.json({ favorites: user.favorites });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
