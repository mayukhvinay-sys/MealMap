const express = require('express');
const jwt = require('jsonwebtoken');
const MealCookEvent = require('../models/MealCookEvent');

const router = express.Router();

const currentWeekStart = () => {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date;
};

const userIdFromRequest = (req) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try { return jwt.verify(header.slice(7), process.env.JWT_SECRET).id || null; }
  catch { return null; }
};

router.get('/popular', async (_req, res) => {
  try {
    const weekStart = currentWeekStart();
    const popular = await MealCookEvent.aggregate([
      { $match: { weekStart } },
      { $group: { _id: '$name', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 10 },
      { $project: { _id: 0, name: '$_id', count: 1 } }
    ]);
    res.json(popular);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

router.post('/cooked', async (req, res) => {
  const userId = userIdFromRequest(req);
  if (!userId) return res.status(401).json({ error: 'Sign in to add to community trends.' });
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 120) return res.status(400).json({ error: 'A meal name up to 120 characters is required.' });

  try {
    await MealCookEvent.updateOne(
      { userId, name, weekStart: currentWeekStart() },
      { $setOnInsert: { userId, name, weekStart: currentWeekStart(), cookedAt: new Date() } },
      { upsert: true }
    );
    res.json({ success: true });
  } catch (error) {
    if (error.code === 11000) return res.json({ success: true, alreadyCounted: true });
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
