import React, { useEffect, useMemo, useRef, useState } from 'react';
import { askAssistant, correctCommonTypos } from '../assistant';

const initialPantry = [
  { name: 'Toor dal', amount: '500 g', category: 'Pulses', days: 60, color: 'lime', icon: '🫘' },
  { name: 'Spinach (palak)', amount: '1 bunch', category: 'Vegetables', days: 1, color: 'green', icon: '🥬' },
  { name: 'Paneer', amount: '200 g', category: 'Dairy', days: 4, color: 'peach', icon: '🧀' },
  { name: 'Basmati rice', amount: '1 kg', category: 'Grains', days: 120, color: 'lavender', icon: '🍚' },
  { name: 'Tomatoes', amount: '4 pieces', category: 'Vegetables', days: 3, color: 'pink', icon: '🍅' },
];

const initialMeals = [
  { day: 'MON', date: '21', breakfast: ['Poha with peanuts', '🍋', '20 min'], lunch: ['Dal, rice & cucumber', '🍛', '30 min'], dinner: ['Palak paneer', '🥬', '35 min'] },
  { day: 'TUE', date: '22', breakfast: ['Masala dosa', '🥞', '25 min'], lunch: ['Chana masala & roti', '🫓', '35 min'], dinner: ['Vegetable khichdi', '🍲', '30 min'] },
  { day: 'WED', date: '23', breakfast: ['Besan chilla', '🫓', '20 min'], lunch: ['Rajma chawal', '🍚', '35 min'], dinner: ['Paneer bhurji', '🧀', '25 min'] },
  { day: 'THU', date: '24', breakfast: ['Idli & sambar', '🥣', '25 min'], lunch: ['Aloo gobi & roti', '🥔', '30 min'], dinner: ['Moong dal khichdi', '🍲', '30 min'] },
  { day: 'FRI', date: '25', breakfast: ['Upma with vegetables', '🥕', '20 min'], lunch: ['Lemon rice & curd', '🍋', '20 min'], dinner: ['Egg curry & rice', '🥚', '30 min'] },
  { day: 'SAT', date: '26', breakfast: ['Aloo paratha', '🫓', '35 min'], lunch: ['Vegetable biryani', '🍚', '50 min'], dinner: ['Matar paneer', '🧀', '35 min'] },
  { day: 'SUN', date: '27', breakfast: ['Masala dosa', '🥞', '25 min'], lunch: ['Sambar with idli', '🥣', '40 min'], dinner: ['Chicken curry', '🍗', '45 min'] },
];

const initialGroceries = [
  { name: 'Onions', amount: '500 g', category: 'Vegetables', checked: false },
  { name: 'Green chillies', amount: '100 g', category: 'Vegetables', checked: false },
  { name: 'Wheat atta', amount: '1 kg', category: 'Grains', checked: true },
  { name: 'Coriander leaves', amount: '1 bunch', category: 'Herbs', checked: false },
];

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
const readList = (key, fallback) => {
  try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : fallback; } catch { return fallback; }
};
const shiftWeek = (date, amount) => { const next = new Date(date); next.setDate(next.getDate() + amount * 7); return next; };
const weekLabel = (date) => {
  const monday = new Date(date); monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const month = new Intl.DateTimeFormat('en-US', { month: 'short' });
  return `${month.format(monday)} ${monday.getDate()} – ${month.format(sunday)} ${sunday.getDate()}`;
};
const dateNumber = (date, offset) => { const day = new Date(date); day.setDate(date.getDate() + offset); return day.getDate(); };
const dateAfterDays = (days = 7) => { const date = new Date(); date.setDate(date.getDate() + Number(days || 0)); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
const remainingDays = (item) => {
  if (!item.expiresAt) return Number(item.days ?? 7);
  const [year, month, day] = item.expiresAt.split('-').map(Number);
  return Math.ceil((new Date(year, month - 1, day).getTime() - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime()) / 86400000);
};
const normalizedName = (name = '') => name.trim().toLocaleLowerCase('en-IN');
const displayName = (name = '') => { const value = name.trim(); return value ? value[0].toLocaleUpperCase('en-IN') + value.slice(1) : ''; };
const uniqueByName = (items = []) => (Array.isArray(items) ? items : []).reduce((unique, item) => {
  const key = normalizedName(item.name);
  const index = unique.findIndex((saved) => normalizedName(saved.name) === key);
  if (index < 0) unique.push({ ...item, name: displayName(item.name) });
  else unique[index] = { ...unique[index], ...item, name: displayName(unique[index].name) };
  return unique;
}, []);
const recipeTokens = (recipe) => [...new Set((recipe?.ingredients || []).flatMap((ingredient) => normalizedName(ingredient).split(/[^a-z0-9]+/).filter((token) => token.length > 2)))];
const rankMealIdeas = ({ ideas, pantry, history, popular, recipeEdits }) => {
  const now = Date.now();
  const learned = history.map((entry) => {
    const recipe = recipeForMeal(entry.name, recipeEdits);
    const ageDays = Math.max(0, (now - new Date(entry.cookedAt).getTime()) / 86400000);
    return { cuisine: entry.cuisine || recipe.cuisine || 'Indian', tokens: entry.tokens || recipeTokens(recipe), name: normalizedName(entry.name), weight: Math.exp(-ageDays / 45) };
  }).filter((entry) => Number.isFinite(entry.weight));
  const totalWeight = learned.reduce((sum, entry) => sum + entry.weight, 0);
  const cuisineWeights = learned.reduce((map, entry) => { map[entry.cuisine] = (map[entry.cuisine] || 0) + entry.weight; return map; }, {});
  const tokenWeights = learned.reduce((map, entry) => { entry.tokens.forEach((token) => { map[token] = (map[token] || 0) + entry.weight; }); return map; }, {});
  const pantryTokens = new Set(pantry.flatMap((item) => normalizedName(item.name).split(/[^a-z0-9]+/).filter((token) => token.length > 2)));
  const communityCounts = popular.reduce((map, item) => { map[normalizedName(item.name)] = item.count || 0; return map; }, {});
  return ideas.map((idea) => {
    const tokens = recipeTokens(idea);
    const pantryMatches = tokens.filter((token) => pantryTokens.has(token));
    const mealHits = learned.filter((entry) => entry.name === normalizedName(idea.meal[0])).reduce((sum, entry) => sum + entry.weight, 0);
    const cuisineRate = totalWeight ? ((cuisineWeights[idea.cuisine] || 0) + 0.5) / (totalWeight + 0.5 * Math.max(1, new Set(learned.map((entry) => entry.cuisine)).size + 1)) : 0;
    const ingredientAffinity = tokens.reduce((sum, token) => sum + (tokenWeights[token] || 0), 0) / Math.max(1, tokens.length);
    const score = pantryMatches.length * 2.2 + cuisineRate * 2.5 + ingredientAffinity * 1.8 + Math.min(mealHits, 1.5) + Math.log1p(communityCounts[normalizedName(idea.meal[0])] || 0) * 0.35;
    return { ...idea, score, pantryMatches: pantryMatches.length, historyMatches: mealHits };
  }).sort((a, b) => b.score - a.score);
};
const mealTypes = ['breakfast', 'lunch', 'dinner'];
const mealIdeas = [
  { meal: ['Palak dal', '🥬', '30 min'], ingredients: ['spinach', 'palak', 'toor dal', 'garlic', 'cumin'], steps: ['Rinse and pressure cook the dal until soft.', 'Temper cumin, garlic and chilli in hot oil.', 'Add chopped spinach and cook until wilted.', 'Stir in dal, simmer for 5 minutes and season.'], diet: 'vegan' },
  { meal: ['Paneer bhurji', '🧀', '25 min'], ingredients: ['paneer', 'tomato', 'onion', 'ginger', 'turmeric'], steps: ['Sauté onion and ginger until soft.', 'Add tomatoes and spices; cook until jammy.', 'Crumble in paneer and cook for 5 minutes.', 'Finish with coriander and serve with roti.'], diet: 'vegetarian' },
  { meal: ['Tomato rasam with rice', '🍅', '25 min'], ingredients: ['tomato', 'rice', 'tamarind', 'pepper', 'cumin'], steps: ['Cook rice separately until fluffy.', 'Simmer crushed tomato with tamarind water.', 'Add pepper, cumin and rasam powder.', 'Temper mustard seeds and curry leaves; pour over rasam.'], diet: 'vegan' },
  { meal: ['Vegetable pulao', '🍚', '30 min'], ingredients: ['basmati rice', 'carrot', 'peas', 'onion', 'whole spices'], steps: ['Rinse and soak rice for 15 minutes.', 'Sauté whole spices, onion and vegetables.', 'Add drained rice and water; season.', 'Cover and cook on low until rice is tender.'], diet: 'vegan' },
  { meal: ['Aloo palak', '🥔', '30 min'], ingredients: ['potato', 'spinach', 'tomato', 'garlic', 'cumin'], steps: ['Boil potatoes until just tender and cube them.', 'Sauté cumin and garlic, then add tomato.', 'Add spinach and cook until wilted.', 'Fold in potatoes and simmer with spices.'], diet: 'vegan' },
  { meal: ['Dal tadka & jeera rice', '🍛', '35 min'], ingredients: ['toor dal', 'basmati rice', 'cumin', 'onion', 'garlic'], steps: ['Pressure cook dal with turmeric until soft.', 'Cook rice with cumin seeds until fluffy.', 'Fry onion, garlic and chilli in ghee or oil.', 'Pour the tadka over dal and serve with rice.'], diet: 'vegan' },
  { meal: ['Besan chilla', '🫓', '20 min'], ingredients: ['besan', 'onion', 'tomato', 'green chilli', 'coriander'], steps: ['Whisk besan with water, salt and spices into a pourable batter.', 'Mix in chopped vegetables and coriander.', 'Spread a ladle of batter on a hot oiled tawa.', 'Cook both sides until golden.'], diet: 'vegan' },
  { meal: ['Chana masala', '🫘', '35 min'], ingredients: ['chickpeas', 'tomato', 'onion', 'ginger', 'garam masala'], steps: ['Sauté onion, ginger and garlic until golden.', 'Add tomato and spices; cook into a thick masala.', 'Add cooked chickpeas and a little water.', 'Simmer for 15 minutes and finish with coriander.'], diet: 'vegan' },
  { meal: ['Vegetable upma', '🥕', '20 min'], ingredients: ['rava', 'carrot', 'peas', 'onion', 'curry leaves'], steps: ['Dry roast rava until fragrant and set aside.', 'Temper mustard seeds, curry leaves and onion.', 'Add vegetables and water; bring to a boil.', 'Stir in rava gradually and cook until fluffy.'], diet: 'vegan' },
  { meal: ['Masala egg bhurji', '🥚', '20 min'], ingredients: ['eggs', 'tomato', 'onion', 'green chilli', 'coriander'], steps: ['Sauté onion and chilli until soft.', 'Add tomato and cook with turmeric and chilli powder.', 'Pour in beaten eggs and stir gently until just set.', 'Top with coriander and serve with roti.'], diet: 'egg' },
  { meal: ['Chicken curry', '🍗', '45 min'], ingredients: ['chicken', 'onion', 'tomato', 'ginger garlic', 'garam masala'], steps: ['Brown onion with ginger garlic paste.', 'Add tomato and spices; cook until oil separates.', 'Add chicken and coat well in masala.', 'Cover and simmer until cooked through.'], diet: 'meat' },
  { meal: ['Fish curry', '🐟', '35 min'], ingredients: ['fish', 'tomato', 'onion', 'tamarind', 'curry leaves'], steps: ['Sauté onion, curry leaves and tomato.', 'Add tamarind water and curry spices; simmer.', 'Slide in fish pieces and cook gently until done.', 'Serve hot with steamed rice.'], diet: 'meat' },
];
const indianRecipeAdditions = [
  ['Aloo paratha', '🫓', '35 min', 'vegetarian', ['2 cups whole-wheat flour', '2 medium potatoes, boiled and mashed', '1/2 tsp cumin', '1/2 tsp chilli powder', '2 tbsp chopped coriander', 'Water, salt and oil'], ['Mix flour, a pinch of salt and enough water to make a soft dough; rest 15 minutes.', 'Mix mashed potato with cumin, chilli, coriander and salt.', 'Divide dough into balls, fill each with potato and seal.', 'Roll gently into flat parathas.', 'Cook on a hot tawa with a little oil until both sides have brown spots.']],
  ['Matar paneer', '🧀', '35 min', 'vegetarian', ['200 g paneer, cubed', '1 cup peas', '1 onion, chopped', '2 tomatoes, blended', '1 tsp ginger-garlic paste', '1/2 tsp turmeric', '1 tsp coriander powder', '1 tbsp oil'], ['Warm oil; cook onion until soft, then add ginger-garlic paste for 30 seconds.', 'Add tomato, turmeric, coriander powder and salt; cook until thick.', 'Add peas and 1/2 cup water; cover and simmer until peas are tender.', 'Add paneer and simmer gently for 4 minutes.', 'Taste and serve with roti or rice.']],
  ['Kadhi pakora', '🥣', '45 min', 'vegetarian', ['1 cup yogurt', '3 tbsp besan', '2 cups water', '1/2 tsp turmeric', '1/2 tsp mustard seeds', '8 curry leaves', '1 cup onion pakoras', '1 tbsp oil'], ['Whisk yogurt, besan, water, turmeric and salt until smooth.', 'Heat oil; crackle mustard seeds and add curry leaves.', 'Pour in yogurt mixture, stirring; simmer gently for 25 minutes.', 'Add pakoras and simmer 5 more minutes.', 'Serve hot with rice.']],
  ['Aloo gobi', '🥔', '30 min', 'vegan', ['2 potatoes, cubed', '2 cups cauliflower florets', '1 onion, sliced', '1 tomato, chopped', '1/2 tsp cumin', '1/2 tsp turmeric', '1 tsp coriander powder', '1 tbsp oil'], ['Heat oil and crackle cumin; cook onion until soft.', 'Add tomato, turmeric, coriander powder and salt; cook 3 minutes.', 'Stir in potato and cauliflower with 2 tbsp water.', 'Cover and cook on low, stirring now and then, until vegetables are tender.', 'Finish with chopped coriander and serve with roti.']],
  ['Baingan bharta', '🍆', '40 min', 'vegan', ['1 large eggplant', '1 onion, chopped', '1 tomato, chopped', '1 green chilli, optional', '1/2 tsp cumin', '1 tbsp oil', 'Salt and coriander'], ['Roast eggplant over a flame or bake at 220°C until collapsed and soft.', 'Cool, peel and mash the flesh.', 'Heat oil; crackle cumin and cook onion until golden.', 'Add tomato, chilli and salt; cook until soft.', 'Mix in eggplant and cook 5 minutes; top with coriander.']],
  ['Bhindi masala', '🥬', '30 min', 'vegan', ['300 g okra, washed and dried', '1 onion, sliced', '1 tomato, chopped', '1/2 tsp cumin', '1/2 tsp turmeric', '1 tsp coriander powder', '1 tbsp oil'], ['Trim okra and cut into pieces; make sure it is dry.', 'Pan-fry okra in half the oil until less sticky; set aside.', 'Cook cumin and onion in remaining oil until soft.', 'Add tomato, turmeric, coriander powder and salt; cook until saucy.', 'Return okra and cook uncovered until tender.']],
  ['Jeera aloo', '🥔', '20 min', 'vegan', ['3 potatoes, boiled and cubed', '1 tsp cumin seeds', '1/2 tsp turmeric', '1/2 tsp chilli powder', '1 tbsp oil', 'Lemon and coriander'], ['Heat oil and let cumin seeds sizzle.', 'Add potatoes, turmeric, chilli powder and salt.', 'Toss gently and cook until edges turn golden.', 'Finish with lemon juice and chopped coriander.']],
  ['Lemon rice', '🍋', '20 min', 'vegan', ['3 cups cooked rice, cooled', '1 tbsp oil', '1 tsp mustard seeds', '1 tbsp peanuts', '8 curry leaves', '1/4 tsp turmeric', '2 tbsp lemon juice'], ['Separate cooled rice grains with a fork.', 'Heat oil; crackle mustard seeds, then fry peanuts until golden.', 'Add curry leaves and turmeric; turn off the heat.', 'Stir in rice, salt and lemon juice until evenly yellow.', 'Taste and adjust lemon and salt.']],
  ['Vegetable khichdi', '🍲', '35 min', 'vegan', ['1/2 cup rice', '1/2 cup moong dal', '1 cup mixed vegetables', '1/2 tsp cumin', '1/4 tsp turmeric', '4 cups water', '1 tsp ghee or oil'], ['Rinse rice and dal together until water is mostly clear.', 'Heat ghee; add cumin, vegetables and turmeric.', 'Add rice, dal, water and salt; stir.', 'Pressure cook for 3 whistles, or simmer covered until soft.', 'Stir to a porridge texture and serve with yogurt or pickle.']],
  ['Sambar', '🥣', '45 min', 'vegan', ['1/2 cup toor dal', '2 cups mixed vegetables', '1 tbsp tamarind pulp', '1 tbsp sambar powder', '1/2 tsp mustard seeds', '6 curry leaves', '1 tbsp oil'], ['Pressure cook rinsed dal with 1 1/2 cups water until soft; mash.', 'Simmer vegetables with water and salt until nearly tender.', 'Add tamarind, sambar powder and mashed dal; simmer 10 minutes.', 'Heat oil, crackle mustard seeds and curry leaves.', 'Pour tempering over sambar and serve with rice or idli.']],
  ['Coconut chutney', '🥥', '10 min', 'vegan', ['1 cup grated coconut', '2 tbsp roasted chana dal', '1 green chilli', '1/2 inch ginger', '1/3 cup water', '1/2 tsp mustard seeds', '6 curry leaves'], ['Blend coconut, roasted chana dal, chilli, ginger, salt and water until smooth.', 'Add water a spoon at a time if needed.', 'Heat a teaspoon of oil; crackle mustard seeds and curry leaves.', 'Pour tempering over chutney and serve fresh.']],
  ['Rava dosa', '🫓', '25 min', 'vegan', ['1/2 cup rava', '1/2 cup rice flour', '2 tbsp rice flour', '2 1/2 cups water', '1 tsp cumin', '1 green chilli, chopped', 'Oil for the pan'], ['Whisk rava, both flours, cumin, chilli and salt with water.', 'Rest batter 15 minutes; it should be thin like buttermilk.', 'Stir, then pour a thin stream onto a hot oiled tawa from the edges inward.', 'Drizzle a little oil and cook until crisp; do not spread the batter.', 'Fold and serve hot; stir batter between dosas.']],
  ['Vegetable uttapam', '🫓', '25 min', 'vegetarian', ['2 cups dosa batter', '1/2 onion, finely chopped', '1/2 tomato, chopped', '2 tbsp capsicum, chopped', '2 tbsp coriander', 'Oil for cooking'], ['Mix onion, tomato, capsicum and coriander.', 'Pour a ladle of batter onto a warm oiled tawa; keep it thicker than dosa.', 'Sprinkle vegetables on top and press lightly.', 'Cover and cook on medium until the base is golden.', 'Flip carefully and cook the other side for 1 minute.']],
  ['Pesarattu', '🫓', '30 min', 'vegan', ['1 cup whole green moong, soaked 6 hours', '1 inch ginger', '1 green chilli', '1/2 tsp cumin', '1/2 onion, chopped', 'Water and oil'], ['Drain soaked moong and blend with ginger, chilli, cumin, salt and enough water for a thick batter.', 'Heat a tawa and spread a ladle into a thin circle.', 'Sprinkle onion on top and drizzle a little oil.', 'Cook until crisp, flip briefly, then serve hot.']],
  ['Poha with peas', '🍋', '20 min', 'vegan', ['2 cups thick poha', '1/2 cup peas', '1 onion, chopped', '1/2 tsp mustard seeds', '1/4 tsp turmeric', '1 tbsp peanuts', 'Lemon and coriander'], ['Rinse poha quickly in a sieve; drain and rest 5 minutes.', 'Heat oil; crackle mustard seeds and fry peanuts.', 'Add onion and peas; cook until peas are tender.', 'Add turmeric, salt and poha; toss gently and warm through.', 'Finish with lemon juice and coriander.']],
  ['Masala oats', '🥣', '15 min', 'vegan', ['1 cup rolled oats', '1/2 onion, chopped', '1/2 tomato, chopped', '1/2 cup mixed vegetables', '1/4 tsp turmeric', '1/2 tsp cumin', '2 cups water'], ['Heat a little oil; add cumin and onion and cook until soft.', 'Add tomato, vegetables, turmeric and salt; cook 3 minutes.', 'Stir in oats and water.', 'Simmer, stirring, until creamy and vegetables are tender, about 5 minutes.']],
  ['Vegetable dalia', '🥣', '30 min', 'vegan', ['1 cup broken wheat (dalia)', '1 cup mixed vegetables', '1/2 tsp cumin', '1/4 tsp turmeric', '3 cups water', '1 tsp oil'], ['Rinse dalia and drain.', 'Heat oil; add cumin, vegetables and turmeric.', 'Add dalia, water and salt; stir well.', 'Pressure cook for 2 whistles, or simmer covered until soft.', 'Fluff and serve warm.']],
  ['Moong dal cheela', '🫓', '25 min', 'vegan', ['1 cup split yellow moong dal, soaked 2 hours', '1 inch ginger', '1 green chilli', '1/2 onion, chopped', '2 tbsp coriander', 'Oil for cooking'], ['Drain dal and blend with ginger, chilli, salt and a little water into a smooth batter.', 'Stir in onion and coriander.', 'Spread a ladle thinly on a hot oiled tawa.', 'Cook until the edges lift, flip and cook the second side until golden.']],
  ['Paneer tikka', '🧀', '35 min', 'vegetarian', ['250 g paneer cubes', '1/2 cup thick yogurt', '1 tsp ginger-garlic paste', '1 tsp tikka masala', '1/2 capsicum, cubed', '1/2 onion, cubed', '1 tbsp oil'], ['Mix yogurt, ginger-garlic, tikka masala, salt and oil.', 'Coat paneer, capsicum and onion; rest 15 minutes.', 'Thread onto skewers or spread on a lined tray.', 'Grill at 220°C for 12–15 minutes, turning once, until lightly charred.']],
  ['Palak paneer', '🥬', '35 min', 'vegetarian', ['250 g spinach', '200 g paneer, cubed', '1 onion, chopped', '1 tomato, chopped', '1 tsp ginger-garlic paste', '1/2 tsp cumin', '1 tbsp oil'], ['Blanch spinach in boiling water for 2 minutes; cool and blend coarsely.', 'Heat oil; crackle cumin and cook onion until soft.', 'Add ginger-garlic and tomato; cook until tomato breaks down.', 'Stir in spinach and salt; simmer 5 minutes.', 'Add paneer and warm gently for 3 minutes.']],
  ['Shahi paneer', '🧀', '35 min', 'vegetarian', ['250 g paneer', '1 onion, chopped', '2 tomatoes, chopped', '10 cashews', '1 tsp ginger-garlic paste', '1/2 tsp garam masala', '1 tbsp oil or butter'], ['Simmer onion, tomato and cashews with 1/2 cup water until soft; cool and blend smooth.', 'Heat butter; cook ginger-garlic paste for 30 seconds.', 'Add blended sauce, garam masala and salt; simmer 8 minutes.', 'Add paneer and a splash of water if thick.', 'Warm gently for 3 minutes and serve.']],
  ['Mushroom matar', '🍄', '30 min', 'vegan', ['200 g mushrooms, sliced', '1 cup peas', '1 onion, chopped', '1 tomato, blended', '1 tsp ginger-garlic paste', '1/2 tsp cumin', '1 tbsp oil'], ['Heat oil and crackle cumin; cook onion until golden.', 'Add ginger-garlic and tomato; cook until thick.', 'Add peas and 1/2 cup water; cover until nearly tender.', 'Add mushrooms and salt; cook uncovered until soft and gravy thickens.']],
  ['Rajma masala', '🫘', '50 min', 'vegan', ['1 cup dried kidney beans, soaked overnight', '1 onion, chopped', '2 tomatoes, blended', '1 tsp ginger-garlic paste', '1 tsp cumin', '1 tsp coriander powder', '1 tbsp oil'], ['Pressure cook drained beans with fresh water until completely tender.', 'Heat oil; crackle cumin and cook onion until golden.', 'Add ginger-garlic, tomato, coriander powder and salt; cook until thick.', 'Add beans and 1 cup cooking liquid; mash a few beans to thicken.', 'Simmer 15 minutes and serve with rice.']],
  ['Punjabi chole', '🫘', '50 min', 'vegan', ['2 cups cooked chickpeas', '1 onion, chopped', '2 tomatoes, chopped', '1 tsp ginger, grated', '1 tsp chole masala', '1/2 tsp cumin', '1 tbsp oil'], ['Heat oil; crackle cumin and cook onion until golden.', 'Add ginger, tomato, chole masala and salt; cook until tomatoes soften.', 'Add chickpeas and 1 cup water; lightly mash a few chickpeas.', 'Simmer 15 minutes until the gravy coats the chickpeas.', 'Finish with lemon and coriander.']],
  ['Dal makhani', '🍛', '60 min', 'vegetarian', ['1 cup cooked whole black urad dal', '1/4 cup cooked kidney beans', '1 tomato, pureed', '1 tsp ginger-garlic paste', '1/2 tsp garam masala', '1 tbsp butter', '1/4 cup cream, optional'], ['Mash a small portion of dal and beans.', 'Melt butter; cook ginger-garlic for 30 seconds, then add tomato and salt.', 'Cook until thick, then add dal, beans and 1 cup water.', 'Simmer on low for 25 minutes, stirring often.', 'Stir in garam masala and optional cream.']],
  ['Vegetable biryani', '🍚', '50 min', 'vegetarian', ['1 1/2 cups basmati rice, soaked 20 minutes', '2 cups mixed vegetables', '1 onion, sliced', '1/2 cup yogurt', '1 tbsp biryani masala', '2 1/2 cups water', '2 tbsp oil'], ['Fry onion in oil until golden; reserve some for topping.', 'Add vegetables, biryani masala and yogurt; cook 4 minutes.', 'Add drained rice, water and salt; bring to a boil.', 'Cover and cook on low until rice is tender and water is absorbed.', 'Rest covered 10 minutes, then fluff gently.']],
  ['Veg pulao with raita', '🍚', '35 min', 'vegetarian', ['1 cup basmati rice, rinsed', '1 1/2 cups mixed vegetables', '1/2 tsp cumin', '1 small cinnamon stick', '2 cups water', '1 cup yogurt', '1/2 cucumber, grated'], ['Heat oil; add cumin and cinnamon, then vegetables; cook 3 minutes.', 'Add rice, water and salt; cover and cook on low until rice is tender.', 'Mix yogurt, cucumber and a pinch of salt for raita.', 'Rest pulao 5 minutes, fluff and serve with raita.']],
  ['Tamarind rice', '🍚', '25 min', 'vegan', ['3 cups cooked rice', '2 tbsp tamarind pulp', '1 tsp mustard seeds', '1 tbsp peanuts', '8 curry leaves', '1/4 tsp turmeric', '1/2 tsp chilli powder'], ['Mix tamarind with 1/4 cup water.', 'Heat oil; crackle mustard seeds, fry peanuts and add curry leaves.', 'Add tamarind, turmeric, chilli and salt; cook until thick and glossy.', 'Fold in cooked rice until evenly coated.', 'Rest 5 minutes before serving.']],
  ['Curd rice', '🍚', '15 min', 'vegetarian', ['2 cups cooked rice, cooled', '1 cup plain yogurt', '1/4 cup milk or water', '1/2 tsp mustard seeds', '1 tbsp peanuts', '6 curry leaves', 'Coriander'], ['Mash rice lightly with yogurt, milk and salt.', 'Heat a teaspoon of oil; crackle mustard seeds and fry peanuts.', 'Add curry leaves, then pour tempering over rice.', 'Mix and top with coriander; chill or serve at room temperature.']],
  ['Tomato rice', '🍅', '30 min', 'vegan', ['1 cup rice', '2 tomatoes, chopped', '1 onion, sliced', '1/2 tsp mustard seeds', '1/4 tsp turmeric', '1 tsp sambar powder', '2 cups water'], ['Rinse rice and drain.', 'Heat oil; crackle mustard seeds and cook onion until soft.', 'Add tomato, turmeric, sambar powder and salt; cook until pulpy.', 'Add rice and water; cover and cook until rice is tender.', 'Rest 5 minutes and fluff before serving.']],
  ['Kootu vegetables and lentils', '🥣', '35 min', 'vegan', ['1/2 cup moong dal', '2 cups diced vegetables', '1/2 tsp cumin', '1/4 cup grated coconut', '1/4 tsp turmeric', '2 cups water', '1 tsp oil'], ['Simmer dal, vegetables, turmeric and water until both are tender.', 'Blend coconut, cumin and a little water into a coarse paste.', 'Stir paste into the pot with salt and simmer 5 minutes.', 'Temper mustard seeds in hot oil and add on top.']],
  ['Chicken tikka masala', '🍗', '45 min', 'meat', ['400 g boneless chicken, cubed', '1/2 cup yogurt', '1 tsp tikka masala', '1 onion, chopped', '2 tomatoes, blended', '1 tsp ginger-garlic paste', '1 tbsp oil'], ['Coat chicken with yogurt, tikka masala and salt; rest 15 minutes.', 'Pan-cook chicken until browned and fully cooked; set aside.', 'Cook onion in oil until soft; add ginger-garlic and tomato.', 'Simmer sauce until thick, then stir in chicken and 1/2 cup water.', 'Simmer 5 minutes and check chicken is cooked through.']],
  ['Chicken biryani', '🍗', '55 min', 'meat', ['400 g chicken pieces', '1 1/2 cups basmati rice, soaked 20 minutes', '1 onion, sliced', '1/2 cup yogurt', '1 tbsp biryani masala', '2 1/2 cups water', '2 tbsp oil'], ['Brown onion in oil; reserve some for topping.', 'Add chicken, biryani masala and yogurt; cook until chicken is sealed.', 'Add drained rice, water and salt; bring to a boil.', 'Cover and cook on low until rice is tender and chicken is fully cooked.', 'Rest covered 10 minutes; fluff and serve.']],
  ['Egg curry', '🥚', '30 min', 'egg', ['4 hard-boiled eggs', '1 onion, chopped', '2 tomatoes, chopped', '1 tsp ginger-garlic paste', '1/2 tsp turmeric', '1 tsp coriander powder', '1 tbsp oil'], ['Heat oil and cook onion until golden.', 'Add ginger-garlic, turmeric and coriander; stir 30 seconds.', 'Add tomatoes and salt; cook until soft and saucy.', 'Add 1 cup water and simmer 5 minutes.', 'Halve eggs, place in gravy and warm gently for 3 minutes.']],
  ['Masala omelette', '🥚', '15 min', 'egg', ['3 eggs', '2 tbsp chopped onion', '2 tbsp chopped tomato', '1 green chilli, optional', '1 tbsp coriander', '1/4 tsp turmeric', '1 tsp oil'], ['Beat eggs with turmeric and salt.', 'Stir in onion, tomato, chilli and coriander.', 'Heat oil in a non-stick pan and pour in the mixture.', 'Cook on medium until the base sets, fold and cook until no liquid egg remains.']],
  ['Fish moilee', '🐟', '35 min', 'meat', ['400 g firm fish pieces', '1 onion, sliced', '1/2 tsp turmeric', '1 cup coconut milk', '1 green chilli, slit', '8 curry leaves', '1 tbsp oil'], ['Season fish with salt and turmeric; rest 10 minutes.', 'Heat oil; soften onion and add chilli and curry leaves.', 'Pour in coconut milk and bring to a gentle simmer.', 'Add fish and cook gently until opaque and it flakes easily.', 'Avoid a hard boil so the fish stays intact.']],
  ['Prawn masala', '🍤', '25 min', 'meat', ['300 g peeled prawns', '1 onion, chopped', '1 tomato, chopped', '1 tsp ginger-garlic paste', '1/2 tsp turmeric', '1 tsp coriander powder', '1 tbsp oil'], ['Heat oil and cook onion until soft; add ginger-garlic.', 'Add tomato, turmeric, coriander powder and salt; cook until thick.', 'Stir in prawns and coat with masala.', 'Cook 4–6 minutes, stirring, until prawns are pink and opaque; do not overcook.']],
  ['Mutton curry', '🍖', '70 min', 'meat', ['500 g mutton pieces', '2 onions, chopped', '2 tomatoes, chopped', '1 tbsp ginger-garlic paste', '1 tsp coriander powder', '1/2 tsp turmeric', '2 cups water'], ['Brown onions in oil; add ginger-garlic and cook 1 minute.', 'Add tomatoes, turmeric, coriander powder and salt; cook until soft.', 'Add mutton and brown while stirring to coat in masala.', 'Add water; pressure cook until mutton is tender, about 25–30 minutes after pressure.', 'Open safely, simmer gravy to desired thickness and check meat is fully tender.']],
];
const extraRecipes = [
  ['Masala dosa', '🥞', '25 min', 'Indian', 'vegan', ['Dosa batter', 'Potatoes', 'Onion', 'Mustard seeds', 'Curry leaves'], ['Boil and mash potatoes; temper mustard, onion and curry leaves for the filling.', 'Spread dosa batter thinly on a hot tawa.', 'Add potato filling, fold and serve with chutney.']],
  ['Aloo paratha', '🫓', '35 min', 'Indian', 'vegetarian', ['Wheat flour', 'Potatoes', 'Cumin', 'Chilli powder', 'Curd'], ['Make a soft dough and mash potatoes with spices.', 'Fill dough balls with potato and roll gently.', 'Roast both sides on a tawa with ghee; serve with curd.']],
  ['Sambar with idli', '🥣', '40 min', 'Indian', 'vegan', ['Toor dal', 'Idli batter', 'Mixed vegetables', 'Tamarind', 'Sambar powder'], ['Pressure cook dal until soft and steam idlis.', 'Simmer vegetables with tamarind and sambar powder.', 'Add dal, simmer, and finish with mustard and curry leaves.']],
  ['Matar paneer', '🧀', '35 min', 'Indian', 'vegetarian', ['Paneer', 'Green peas', 'Tomato', 'Onion', 'Garam masala'], ['Cook onion, ginger and tomato into a masala.', 'Add peas and water; simmer until tender.', 'Add paneer and garam masala; cook gently for 5 minutes.']],
  ['Lemon rice', '🍋', '20 min', 'Indian', 'vegan', ['Cooked rice', 'Lemon', 'Peanuts', 'Mustard seeds', 'Curry leaves'], ['Temper mustard seeds, peanuts, curry leaves and turmeric.', 'Add cooked rice and toss until evenly coated.', 'Finish with lemon juice and salt.']],
  ['Vegetable biryani', '🍚', '50 min', 'Indian', 'vegan', ['Basmati rice', 'Mixed vegetables', 'Biryani masala', 'Onion', 'Mint'], ['Parboil soaked rice with whole spices.', 'Cook vegetables with browned onion and biryani masala.', 'Layer rice and vegetables; cover and dum cook until fragrant.']],
  ['Chicken biryani', '🍗', '60 min', 'Indian', 'meat', ['Chicken', 'Basmati rice', 'Yogurt', 'Biryani masala', 'Mint'], ['Marinate chicken in yogurt, ginger garlic and biryani masala.', 'Parboil rice with whole spices.', 'Layer chicken and rice; cover and cook until chicken is done.']],
  ['Kadhi pakora', '🍲', '40 min', 'Indian', 'vegetarian', ['Yogurt', 'Besan', 'Onion', 'Turmeric', 'Cumin'], ['Whisk yogurt, besan, turmeric and water until smooth.', 'Simmer while stirring until the kadhi thickens.', 'Add onion pakoras and a cumin-chilli tempering.']],
  ['Mac and cheese', '🧀', '25 min', 'American', 'vegetarian', ['Macaroni', 'Cheddar', 'Milk', 'Butter', 'Flour'], ['Boil macaroni until just tender.', 'Make a butter and flour roux; whisk in milk and melt in cheese.', 'Fold pasta through the sauce and season.']],
  ['BBQ chicken bowl', '🍗', '30 min', 'American', 'meat', ['Chicken', 'Rice', 'BBQ sauce', 'Corn', 'Cabbage'], ['Season and pan cook chicken until done.', 'Brush with BBQ sauce and slice.', 'Serve over rice with corn and shredded cabbage.']],
  ['Pancakes with berries', '🥞', '20 min', 'American', 'vegetarian', ['Flour', 'Milk', 'Egg', 'Baking powder', 'Berries'], ['Whisk flour, milk, egg and baking powder into a smooth batter.', 'Cook small rounds on a buttered pan until bubbles appear.', 'Flip and serve with berries.']],
  ['Corn chowder', '🍲', '35 min', 'American', 'vegetarian', ['Corn', 'Potato', 'Onion', 'Milk', 'Vegetable stock'], ['Soften onion in butter, then add diced potato and stock.', 'Simmer until potato is tender; add corn and milk.', 'Warm through and season with pepper.']],
  ['Vegetable fried rice', '🍚', '20 min', 'Chinese', 'vegan', ['Cooked rice', 'Carrot', 'Peas', 'Spring onion', 'Soy sauce'], ['Use cold cooked rice and break up clumps.', 'Stir fry vegetables over high heat until crisp tender.', 'Add rice and soy sauce; toss and finish with spring onion.']],
  ['Tofu and broccoli stir fry', '🥦', '25 min', 'Chinese', 'vegan', ['Tofu', 'Broccoli', 'Soy sauce', 'Garlic', 'Cornflour'], ['Pan fry tofu cubes until golden.', 'Stir fry broccoli and garlic.', 'Add soy sauce and a little cornflour slurry; return tofu and coat.']],
  ['Chicken noodles', '🍜', '25 min', 'Chinese', 'meat', ['Noodles', 'Chicken', 'Cabbage', 'Soy sauce', 'Spring onion'], ['Cook noodles and drain.', 'Stir fry chicken strips until cooked, then add cabbage.', 'Toss in noodles and soy sauce; finish with spring onion.']],
  ['Hot and sour soup', '🥣', '25 min', 'Chinese', 'vegan', ['Mushrooms', 'Tofu', 'Carrot', 'Vinegar', 'Soy sauce'], ['Simmer mushrooms and carrot in vegetable stock.', 'Add tofu, soy sauce, pepper and vinegar.', 'Thicken lightly with cornflour slurry and serve hot.']],
  ['Pad Thai', '🍜', '30 min', 'Thai', 'vegan', ['Rice noodles', 'Tofu', 'Bean sprouts', 'Tamarind', 'Peanuts'], ['Soak rice noodles until pliable.', 'Stir fry tofu, then add noodles with tamarind and soy sauce.', 'Toss with bean sprouts and top with crushed peanuts.']],
  ['Thai green curry', '🥥', '35 min', 'Thai', 'vegan', ['Green curry paste', 'Coconut milk', 'Aubergine', 'Green beans', 'Rice'], ['Fry curry paste briefly until fragrant.', 'Add coconut milk and vegetables; simmer until tender.', 'Season with lime and serve with rice.']],
  ['Basil chicken', '🍗', '25 min', 'Thai', 'meat', ['Chicken', 'Thai basil', 'Garlic', 'Chilli', 'Soy sauce'], ['Stir fry garlic and chilli in a hot pan.', 'Add minced chicken and cook through.', 'Season with soy and fold through basil until wilted.']],
  ['Mango sticky rice', '🥭', '40 min', 'Thai', 'vegan', ['Sticky rice', 'Coconut milk', 'Mango', 'Sugar', 'Salt'], ['Soak and steam sticky rice until tender.', 'Warm coconut milk with sugar and a pinch of salt.', 'Pour over rice and serve with sliced mango.']],
  ['Pasta pomodoro', '🍝', '30 min', 'Italian', 'vegan', ['Pasta', 'Tomatoes', 'Garlic', 'Basil', 'Olive oil'], ['Boil pasta until al dente and reserve pasta water.', 'Cook garlic and tomatoes in olive oil until saucy.', 'Toss pasta with sauce, basil and a splash of pasta water.']],
  ['Mushroom risotto', '🍄', '40 min', 'Italian', 'vegetarian', ['Arborio rice', 'Mushrooms', 'Stock', 'Onion', 'Parmesan'], ['Sauté onion and mushrooms; stir in rice.', 'Add warm stock a ladle at a time, stirring until absorbed.', 'Finish creamy risotto with parmesan.']],
  ['Margherita pizza', '🍕', '35 min', 'Italian', 'vegetarian', ['Pizza dough', 'Tomato sauce', 'Mozzarella', 'Basil', 'Olive oil'], ['Stretch dough and spread with tomato sauce.', 'Top with mozzarella and bake in a very hot oven.', 'Finish with basil and olive oil.']],
  ['Lentil bolognese', '🍝', '40 min', 'Italian', 'vegan', ['Pasta', 'Lentils', 'Tomato', 'Carrot', 'Celery'], ['Soften diced carrot, celery and onion.', 'Add lentils and tomato; simmer until thick and tender.', 'Serve over cooked pasta.']],
  ['Bean tacos', '🌮', '25 min', 'Mexican', 'vegan', ['Black beans', 'Tortillas', 'Tomato', 'Avocado', 'Lime'], ['Warm beans with cumin and chilli.', 'Heat tortillas and fill with beans.', 'Top with tomato, avocado and lime.']],
  ['Chicken quesadilla', '🌯', '25 min', 'Mexican', 'meat', ['Chicken', 'Tortillas', 'Cheese', 'Capsicum', 'Salsa'], ['Cook seasoned chicken with capsicum and slice.', 'Fill tortilla with chicken and cheese; fold.', 'Toast both sides until crisp and cheese melts; serve with salsa.']],
  ['Vegetable enchiladas', '🌶️', '40 min', 'Mexican', 'vegetarian', ['Tortillas', 'Beans', 'Corn', 'Tomato sauce', 'Cheese'], ['Fill tortillas with beans and corn and roll.', 'Arrange in a dish and cover with tomato sauce.', 'Top with cheese and bake until bubbling.']],
  ['Guacamole rice bowl', '🥑', '20 min', 'Mexican', 'vegan', ['Rice', 'Avocado', 'Black beans', 'Tomato', 'Lime'], ['Mash avocado with lime and salt.', 'Warm black beans and cook rice.', 'Build bowls with rice, beans, tomato and guacamole.']],
  ['Miso ramen', '🍜', '35 min', 'Japanese', 'vegan', ['Ramen noodles', 'Miso', 'Mushrooms', 'Tofu', 'Spring onion'], ['Simmer mushrooms in stock and whisk in miso.', 'Cook noodles separately and crisp tofu in a pan.', 'Add noodles to broth and top with tofu and spring onion.']],
  ['Vegetable sushi bowl', '🍱', '30 min', 'Japanese', 'vegan', ['Sushi rice', 'Cucumber', 'Avocado', 'Carrot', 'Soy sauce'], ['Cook and season sushi rice with rice vinegar.', 'Slice cucumber, avocado and carrot.', 'Serve vegetables over rice with soy sauce and sesame.']],
  ['Teriyaki salmon', '🐟', '25 min', 'Japanese', 'meat', ['Salmon', 'Soy sauce', 'Mirin', 'Rice', 'Broccoli'], ['Mix soy, mirin and a little sugar for the glaze.', 'Pan sear salmon and brush with glaze until cooked.', 'Serve with rice and steamed broccoli.']],
  ['Japanese curry', '🍛', '40 min', 'Japanese', 'vegan', ['Potato', 'Carrot', 'Onion', 'Curry roux', 'Rice'], ['Sauté onion, then add potato and carrot with water.', 'Simmer until vegetables are tender.', 'Stir in curry roux and serve over rice.']],
  ['Bibimbap', '🥗', '35 min', 'Korean', 'vegetarian', ['Rice', 'Spinach', 'Carrot', 'Mushrooms', 'Gochujang'], ['Cook rice and sauté each vegetable separately.', 'Arrange vegetables over rice in a bowl.', 'Top with gochujang and a fried egg if desired; mix before eating.']],
  ['Kimchi fried rice', '🍚', '20 min', 'Korean', 'vegan', ['Rice', 'Kimchi', 'Spring onion', 'Sesame oil', 'Soy sauce'], ['Chop kimchi and reserve a little of its juice.', 'Stir fry kimchi, then add cold rice and soy sauce.', 'Finish with sesame oil and spring onion.']],
  ['Korean tofu stew', '🥘', '30 min', 'Korean', 'vegan', ['Tofu', 'Mushrooms', 'Kimchi', 'Gochujang', 'Vegetable stock'], ['Simmer kimchi and mushrooms in vegetable stock.', 'Stir in gochujang to taste.', 'Add tofu and simmer gently until hot.']],
  ['Korean chicken bowls', '🍗', '25 min', 'Korean', 'meat', ['Chicken', 'Rice', 'Soy sauce', 'Garlic', 'Sesame'], ['Cook minced chicken with garlic until fully cooked.', 'Add soy sauce and a little sugar; reduce until glossy.', 'Serve over rice with sesame and sliced cucumber.']],
  ['Falafel wraps', '🧆', '35 min', 'Mediterranean', 'vegan', ['Chickpeas', 'Parsley', 'Cumin', 'Pita', 'Tahini'], ['Mash chickpeas with parsley, cumin and garlic.', 'Shape and pan fry or bake until crisp.', 'Wrap in pita with tahini and vegetables.']],
  ['Greek salad', '🥗', '15 min', 'Mediterranean', 'vegetarian', ['Cucumber', 'Tomato', 'Olives', 'Feta', 'Olive oil'], ['Chop cucumber and tomato into bite sized pieces.', 'Toss with olives and olive oil.', 'Top with feta, oregano and black pepper.']],
  ['Chickpea shawarma bowl', '🥙', '30 min', 'Mediterranean', 'vegan', ['Chickpeas', 'Rice', 'Cucumber', 'Paprika', 'Tahini'], ['Season chickpeas with paprika and roast or pan fry.', 'Prepare rice and chop cucumber.', 'Serve together with a lemon tahini drizzle.']],
  ['Lemon herb fish', '🐟', '25 min', 'Mediterranean', 'meat', ['Fish fillet', 'Lemon', 'Garlic', 'Parsley', 'Potatoes'], ['Season fish with lemon, garlic, parsley, salt and pepper.', 'Pan sear or bake until it flakes easily.', 'Serve with roasted potatoes and extra lemon.']],
];
const extraMealIdeas = extraRecipes.map(([name, emoji, time, cuisine, diet, ingredients, steps]) => ({ meal: [name, emoji, time], cuisine, diet, ingredients, steps }));
const newIndianMealIdeas = indianRecipeAdditions.map(([name, emoji, time, diet, ingredients, steps]) => ({ meal: [name, emoji, time], cuisine: 'Indian', diet, ingredients, steps }));
const allMealIdeas = [...mealIdeas.map((idea) => ({ cuisine: 'Indian', ...idea })), ...newIndianMealIdeas, ...extraMealIdeas];

const normalizeDiet = (diet = 'Vegetarian') => diet.toLowerCase().replace(/[^a-z]/g, '');
const allowedForDiet = (mealDiet, preference) => {
  const diet = normalizeDiet(preference);
  if (diet.includes('nonvegetarian')) return true;
  if (diet.includes('eggetarian')) return mealDiet !== 'meat';
  if (diet.includes('vegan')) return mealDiet === 'vegan';
  return mealDiet === 'vegan' || mealDiet === 'vegetarian';
};
const recipeForMeal = (name, edits = {}) => edits[name] || allMealIdeas.find((idea) => idea.meal[0].toLowerCase() === name.toLowerCase()) || {
  meal: [name, '🍲', '30 min'],
  ingredients: /poha/i.test(name) ? ['Poha', 'Onion', 'Peanuts', 'Mustard seeds', 'Turmeric', 'Lemon']
    : /dosa/i.test(name) ? ['Dosa batter', 'Potato', 'Onion', 'Mustard seeds', 'Curry leaves']
      : /idli/i.test(name) ? ['Idli batter', 'Toor dal', 'Mixed vegetables', 'Sambar powder', 'Tamarind']
        : /rajma/i.test(name) ? ['Rajma', 'Basmati rice', 'Onion', 'Tomato', 'Ginger garlic', 'Garam masala']
          : /chana/i.test(name) ? ['Chickpeas', 'Onion', 'Tomato', 'Ginger', 'Chana masala']
            : /palak/i.test(name) ? ['Spinach', 'Paneer', 'Onion', 'Tomato', 'Garam masala']
              : /paneer/i.test(name) ? ['Paneer', 'Onion', 'Tomato', 'Ginger', 'Spices']
                : /egg/i.test(name) ? ['Eggs', 'Onion', 'Tomato', 'Ginger garlic', 'Spices']
                  : /rice/i.test(name) ? ['Rice', 'Onion', 'Mixed vegetables', 'Cumin', 'Salt']
                    : ['Main ingredient', 'Onion', 'Tomato', 'Ginger garlic', 'Indian spices', 'Oil and salt'],
  steps: ['Prepare and chop the ingredients.', 'Heat oil and sauté cumin, onion and ginger garlic.', 'Add tomato and spices; cook until soft.', 'Add the main ingredients with a splash of water and cook until tender.', 'Taste, adjust seasoning and serve hot.'],
  diet: /egg/i.test(name) ? 'egg' : /chicken|fish|mutton|meat/i.test(name) ? 'meat' : 'vegetarian',
};

const SOON_DAYS = 3;
const words = (value = '') => normalizedName(value).split(/[^a-z]+/).filter(Boolean).map((w) => w.replace(/(oes)$/, 'o').replace(/([^s])s$/, '$1'));
const sameIngredient = (ingredient, itemName) => {
  const need = words(ingredient);
  const all = words(itemName);
  const main = words(itemName.replace(/\(.*?\)/g, ''));
  return need.length > 0 && main.length > 0 && (need.every((w) => all.includes(w)) || main.every((w) => need.includes(w)));
};
const isExpiringSoon = (item) => remainingDays(item) >= 0 && remainingDays(item) <= SOON_DAYS;
// Stamp a real date on older items so their countdown moves.
const withExpiry = (items) => items.map((item) => item.expiresAt ? item : { ...item, expiresAt: dateAfterDays(item.days ?? 7) });

export default function Home() {
  const [pantry, setPantry] = useState(() => {
    const saved = readList('mealmap-pantry', initialPantry);
    const replacements = { Avocados: initialPantry[0], 'Baby spinach': initialPantry[1], 'Chicken breast': initialPantry[2], 'Greek yogurt': initialPantry[3], 'Cherry tomatoes': initialPantry[4] };
    const items = withExpiry(uniqueByName(Array.isArray(saved) ? saved.map((item) => replacements[item.name] || item) : initialPantry));
    localStorage.setItem('mealmap-pantry', JSON.stringify(items));
    return items;
  });
  const [groceries, setGroceries] = useState(() => uniqueByName(readList('mealmap-groceries', initialGroceries)));
  const [plannedMeals, setPlannedMeals] = useState(() => {
    const saved = readList('mealmap-meals', initialMeals);
    const oldNames = ['Greek yogurt bowl', 'Avocado chickpea salad', 'One-pan lemon chicken', 'Berry overnight oats', 'Green goddess wrap', 'Tomato spinach pasta', 'Avocado toast', 'Harvest grain bowl', 'Crispy tofu stir-fry', 'Banana oat pancakes', 'Leftover chicken bowl', 'Creamy tomato soup', 'Yogurt & honey toast', 'Spinach pesto pasta', 'Sheet-pan salmon'];
    if (!Array.isArray(saved)) return initialMeals;
    const migratedPlan = saved.map((day, dayIndex) => {
      const indianDay = initialMeals[dayIndex];
      if (!indianDay) return day;
      const migrated = { ...day };
      mealTypes.forEach((type) => { if (migrated[type] && oldNames.includes(migrated[type][0])) migrated[type] = indianDay[type]; });
      return migrated;
    });
    return [...migratedPlan, ...initialMeals.slice(migratedPlan.length)];
  });
  const [activeTab, setActiveTab] = useState('Week');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [weekStart, setWeekStart] = useState(() => { const now = new Date(); now.setDate(now.getDate() - ((now.getDay() + 6) % 7)); now.setHours(0, 0, 0, 0); return now; });
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [groceryDraft, setGroceryDraft] = useState('');
  const [addingGrocery, setAddingGrocery] = useState(false);
  const [favorites, setFavorites] = useState(() => readList('mealmap-favorites', []));
  const [mealHistory, setMealHistory] = useState(() => readList('mealmap-history', []));
  const [suggestionHistory, setSuggestionHistory] = useState(() => readList('mealmap-suggestions', []));
  const [recipeEdits, setRecipeEdits] = useState(() => readList('mealmap-recipes', {}));
  const [recipeDraft, setRecipeDraft] = useState({ ingredients: '', steps: '', time: '30', diet: 'vegetarian' });
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantContextItem, setAssistantContextItem] = useState('');
  const assistantMemory = useRef({});
  const [assistantMessages, setAssistantMessages] = useState([{ role: 'assistant', text: 'Hi! I can add or remove pantry items, suggest meals, and help with your shopping list. Try “Add 5 kg tomatoes to pantry”.' }]);
  const [profile, setProfile] = useState(() => readList('mealmap-profile', { name: 'Sarah Chen', kitchen: 'My kitchen', diet: 'Vegetarian', cuisine: 'All cuisines', noMeatDays: [] }));
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState(profile);
  const [cuisineFilter, setCuisineFilter] = useState(() => readList('mealmap-cuisine-filter', profile.cuisine || 'All cuisines'));
  const [activeSection, setActiveSection] = useState('overview');
  const [mobileTab, setMobileTab] = useState('home');
  const [selectedPlanDay, setSelectedPlanDay] = useState(() => (new Date().getDay() + 6) % 7);
  const [pantryDraft, setPantryDraft] = useState({ name: '', amount: '', days: '7', expiresAt: dateAfterDays(7) });
  const [editingPantry, setEditingPantry] = useState('');
  const [pantryEditDraft, setPantryEditDraft] = useState({ amount: '', expiresAt: '' });
  const [weeklyBudget, setWeeklyBudget] = useState(() => readList('mealmap-budget', 4500));
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(readList('mealmap-budget', 4500)));
  const [communityPopular, setCommunityPopular] = useState([]);
  const [pendingSuggestion, setPendingSuggestion] = useState(null);
  const [suggestionOptions, setSuggestionOptions] = useState([]);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [customMealName, setCustomMealName] = useState('');
  const [customMealTime, setCustomMealTime] = useState('30');
  const toastTimer = useRef(null);
  const [undo, setUndo] = useState(null);
  const [usedUp, setUsedUp] = useState([]);
  const [thinking, setThinking] = useState(false);
  const [draftPlan, setDraftPlan] = useState(null);
  const checked = groceries.filter((item) => item.checked).length;
  const filteredPantry = useMemo(() => pantry.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())).sort((a, b) => remainingDays(a) - remainingDays(b)), [pantry, search]);
  const visibleMeals = activeTab === 'Favorites'
    ? plannedMeals.map((day) => ({ ...day, ...Object.fromEntries(mealTypes.map((type) => [type, day[type] && favorites.includes(day[type][0]) ? day[type] : null])) }))
    : plannedMeals;
  const plannedCount = plannedMeals.reduce((count, day) => count + mealTypes.filter((type) => Boolean(day[type])).length, 0);
  const selectedCurrentMeal = selectedMeal ? plannedMeals[selectedMeal.dayIndex]?.[selectedMeal.type] : null;
  const selectedRecipe = selectedCurrentMeal ? recipeForMeal(selectedCurrentMeal[0], recipeEdits) : null;
  const cuisineOptions = ['All cuisines', ...new Set(allMealIdeas.map((idea) => idea.cuisine))];
  const selectedDayName = selectedMeal ? plannedMeals[selectedMeal.dayIndex]?.day : null;
  const selectedIdeas = allMealIdeas.filter((idea) => allowedForDiet(idea.diet, profile.diet)
    && (!profile.noMeatDays?.includes(selectedDayName) || idea.diet !== 'meat')
    && (cuisineFilter === 'All cuisines' || idea.cuisine === cuisineFilter)
    && !plannedMeals.some((day, dayIndex) => mealTypes.some((type) => day[dayIndex === selectedMeal?.dayIndex && type === selectedMeal?.type ? '__never__' : type]?.[0] === idea.meal[0])));
  const browsableIdeas = allMealIdeas.filter((idea) => allowedForDiet(idea.diet, profile.diet)
    && (!profile.noMeatDays?.includes(plannedMeals[0]?.day) || idea.diet !== 'meat')
    && (cuisineFilter === 'All cuisines' || idea.cuisine === cuisineFilter)
    && !plannedMeals.some((day, dayIndex) => mealTypes.some((type) => day[dayIndex === 0 && type === 'dinner' ? '__never__' : type]?.[0] === idea.meal[0])));
  const ingredientSuggestions = [...new Set(allMealIdeas.flatMap((idea) => idea.ingredients))].filter((item) => item.toLowerCase().includes(pantryDraft.name.trim().toLowerCase())).slice(0, 6);
  const mealAutofill = customMealName.trim().length > 0
    ? allMealIdeas.filter((idea) => allowedForDiet(idea.diet, profile.diet)
      && (!profile.noMeatDays?.includes(selectedDayName) || idea.diet !== 'meat')
      && (cuisineFilter === 'All cuisines' || idea.cuisine === cuisineFilter)
      && (idea.meal[0].toLowerCase().includes(customMealName.toLowerCase()) || idea.ingredients.some((item) => item.toLowerCase().includes(customMealName.toLowerCase()))))
      .slice(0, 6)
    : [];
  useEffect(() => {
    if (!selectedRecipe) return;
    setRecipeDraft({
      ingredients: (selectedRecipe.ingredients || []).join('\n'),
      steps: (selectedRecipe.steps || []).join('\n'),
      time: String(Number.parseInt(selectedCurrentMeal?.[2] || selectedRecipe.meal?.[2] || '30', 10) || 30),
      diet: selectedRecipe.diet || 'vegetarian',
    });
  }, [selectedCurrentMeal?.[0], selectedMeal?.dayIndex, selectedMeal?.type]);
  useEffect(() => {
    fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/meal-trends/popular`, {
      headers: localStorage.getItem('token') ? { Authorization: `Bearer ${localStorage.getItem('token')}` } : {},
    }).then((response) => response.ok ? response.json() : []).then((items) => setCommunityPopular(Array.isArray(items) ? items : [])).catch(() => setCommunityPopular([]));
  }, []);
  const showNotice = (message, undoAction = null) => { setNotice(message); setUndo(() => undoAction); window.clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => { setNotice(''); setUndo(null); }, undoAction ? 7000 : 3500); };
  const persistPantry = (items) => { const unique = uniqueByName(items); setPantry(unique); localStorage.setItem('mealmap-pantry', JSON.stringify(unique)); };
  const persistGroceries = (items) => { const unique = uniqueByName(items); setGroceries(unique); localStorage.setItem('mealmap-groceries', JSON.stringify(unique)); };
  const persistMeals = (items) => { setPlannedMeals(items); localStorage.setItem('mealmap-meals', JSON.stringify(items)); };
  const addToGroceries = (name, amount = '1 item', category = 'Pantry') => {
    const cleanName = displayName(name);
    const existing = groceries.find((item) => normalizedName(item.name) === normalizedName(cleanName));
    const updated = existing ? groceries.map((item) => normalizedName(item.name) === normalizedName(cleanName) ? { ...item, name: displayName(item.name), checked: false } : item) : [...groceries, { name: cleanName, amount, category, checked: false }];
    persistGroceries(updated);
  };

  const runAssistantCommand = async (event) => {
    event.preventDefault();
    const command = correctCommonTypos(assistantInput.trim(), allMealIdeas, pantry);
    if (!command || assistantBusy) return;
    setAssistantInput('');
    setAssistantMessages((messages) => [...messages, { role: 'user', text: command }]);
    const reply = (text) => setAssistantMessages((messages) => [...messages, { role: 'assistant', text }]);
    const lower = command.toLowerCase();
    if (/^(hi|hello|hey|yo|sup|wass?up|what'?s up|good morning|good afternoon|good evening)[!. ]*$/i.test(command)) {
      reply('Hey! I’m doing well. What are you cooking or planning today?');
      return;
    }
    if (/^(ok|okay|thanks|thank you|got it|cool|great)[!. ]*$/i.test(command)) {
      reply('You’re welcome! Tell me what you’d like to do next.');
      return;
    }
    if (/^(build me|make me|build it|do it)[!. ]*$/i.test(command)) {
      reply('Sure — what should I build for you: a shopping list from your meal plan, or a meal suggestion for today?');
      return;
    }
    if (/^(list|shopping list|grocery list|build list|make list|make a list|build a list)[!. ]*$/i.test(command)) {
      generateGroceries();
      reply('Done — I refreshed your shopping list from the planned meals and pantry. Open Shopping to review it.');
      return;
    }
    const directBudget = command.match(/^(?:set|change|edit|update|make)\s+(?:my\s+)?(?:weekly\s+)?budget\s+(?:to|at|as)\s*(?:₹|rs\.?\s*)?([\d,]+)$/i);
    if (directBudget) {
      const amount = Number(directBudget[1].replace(/,/g, ''));
      setWeeklyBudget(amount); localStorage.setItem('mealmap-budget', JSON.stringify(amount));
      reply(`Weekly grocery budget set to ${money(amount)}.`);
      return;
    }
    if (/^(what('?s| is) )?(my )?(weekly )?budget\??$/i.test(command)) { reply(`Your weekly grocery budget is ${money(weeklyBudget)}.`); return; }
    const expiryChange = command.match(/^(?:set|change|update|make)\s+(.+?)\s+(?:expiry|expiry date|expiration)\s+(?:to|in)\s+(\d+)\s*(days?|weeks?)$/i);
    if (expiryChange) {
      const item = pantry.find((entry) => normalizedName(entry.name).replace(/s$/, '') === normalizedName(expiryChange[1]).replace(/s$/, ''));
      if (!item) reply(`I couldn’t find ${displayName(expiryChange[1])} in your pantry.`);
      else { const days = Number(expiryChange[2]) * (/week/i.test(expiryChange[3]) ? 7 : 1); persistPantry(pantry.map((entry) => entry === item ? { ...entry, days, expiresAt: dateAfterDays(days) } : entry)); reply(`Updated ${item.name}: expires in ${days} days.`); }
      return;
    }
    const quantityChange = command.match(/^(?:change|set|update|make)\s+(.+?)\s+(?:quantity|amount)\s+(?:to|as)\s+(.+)$/i);
    if (quantityChange) {
      const item = pantry.find((entry) => normalizedName(entry.name).replace(/s$/, '') === normalizedName(quantityChange[1]).replace(/s$/, ''));
      if (!item) reply(`I couldn’t find ${displayName(quantityChange[1])} in your pantry.`);
      else { persistPantry(pantry.map((entry) => entry === item ? { ...entry, amount: quantityChange[2].trim() } : entry)); reply(`Updated ${item.name} quantity to ${quantityChange[2].trim()}.`); }
      return;
    }
    const boughtCommand = command.match(/^(?:mark|set)\s+(.+?)\s+(?:as )?bought$/i);
    if (boughtCommand) {
      const item = groceries.find((entry) => normalizedName(entry.name).replace(/s$/, '') === normalizedName(boughtCommand[1]).replace(/s$/, ''));
      if (item) { storeBoughtItem(item); reply(`Marked ${item.name} as bought and moved it to your pantry.`); }
      else reply(`I couldn’t find ${displayName(boughtCommand[1])} on your shopping list.`);
      return;
    }
    const dietCommand = command.match(/^(?:set|change|make)\s+(?:my\s+)?diet\s+(?:to|as)\s+(vegetarian|vegan|eggetarian|non[- ]?vegetarian)$/i);
    if (dietCommand) {
      const diet = dietCommand[1].replace('-', ' ').replace(/^./, (letter) => letter.toUpperCase());
      const next = { ...profile, diet }; setProfile(next); setProfileDraft(next); localStorage.setItem('mealmap-profile', JSON.stringify(next));
      reply(`Updated your profile diet preference to ${diet}.`);
      return;
    }
    const mealChange = command.match(/^(?:change|set|update|make|switch)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+(breakfast|lunch|dinner)\s+(?:to|as)\s+(.+?)[.!?]*$/i);
    if (mealChange) {
      const dayIndex = plannedMeals.findIndex((day) => day.day.toLowerCase() === mealChange[1].slice(0, 3).toLowerCase());
      const query = mealChange[3].toLowerCase().replace(/\b(and|with)\b/g, ' ').trim();
      const tokens = query.split(/\s+/).filter((token) => token.length > 2);
      const choice = allMealIdeas.find((idea) => idea.meal[0].toLowerCase() === query)
        || allMealIdeas.find((idea) => tokens.every((token) => idea.meal[0].toLowerCase().includes(token)));
      if (dayIndex < 0 || !choice) reply(`I couldn’t find a recipe matching “${mealChange[3]}”. Try a dish from Recipes.`);
      else { updateMeal(dayIndex, mealChange[2].toLowerCase(), choice.meal); reply(`Changed ${plannedMeals[dayIndex].day} ${mealChange[2]} to ${choice.meal[0]}.`); }
      return;
    }
    const arithmetic = command.match(/^\s*(-?\d+(?:\.\d+)?)\s*([+*/-])\s*(-?\d+(?:\.\d+)?)\s*\??\s*$/);
    if (arithmetic) {
      const left = Number(arithmetic[1]); const right = Number(arithmetic[3]);
      const answer = arithmetic[2] === '+' ? left + right : arithmetic[2] === '-' ? left - right : arithmetic[2] === '*' ? left * right : left / right;
      reply(Number.isFinite(answer) ? `That’s ${answer}.` : 'I can’t divide by zero.');
      return;
    }
    const match = command.match(/(?:add|put|bought|buy)\s+([\d.]+\s*(?:kg|g|gram(?:s)?|lit(?:re|er)s?|ml|pack(?:s)?|piece(?:s)?|bunch(?:es)?|item(?:s)?)?)?\s*(.+?)\s+(?:to|in|into)\s+(?:my\s+)?pantry/i);
    if (match) {
      const name = displayName(match[2].replace(/[.!?]+$/, '').trim());
      const amount = (match[1] || '1 item').trim();
      const key = normalizedName(name);
      const old = pantry.find((item) => normalizedName(item.name) === key || normalizedName(item.name).replace(/s$/, '') === key.replace(/s$/, ''));
      const canonicalName = old?.name || name;
      assistantMemory.current.lastPantryItem = canonicalName;
      assistantMemory.current.lastPantryAmount = amount.match(/[\d.]+/)?.[0] || '';
      assistantMemory.current.lastPantryDays = old?.days || 7;
      persistPantry(old
        ? pantry.map((item) => item === old ? { ...item, amount, name: displayName(item.name) } : item)
        : [{ name, amount, category: 'Pantry', days: 7, expiresAt: dateAfterDays(7), color: 'lavender', icon: '🫙' }, ...pantry]);
      setAssistantContextItem(canonicalName);
      reply(`${old ? 'Updated' : 'Added'} ${amount} ${canonicalName} ${old ? 'in' : 'to'} your pantry. I set a 7-day expiry reminder.`);
      return;
    }
    const expiryMatch = command.match(/(?:make it|set(?: the)? expiry(?: date)?(?: to)?|expires? in)\s+(\d+)\s*(day|days|week|weeks)/i);
    if (expiryMatch) {
      const amount = Number(expiryMatch[1]) * (/week/i.test(expiryMatch[2]) ? 7 : 1);
      const target = assistantContextItem && pantry.find((item) => normalizedName(item.name) === normalizedName(assistantContextItem));
      if (!target) { reply('Which pantry item should I update? Try “set tomatoes expiry to 3 days”.'); return; }
      persistPantry(pantry.map((item) => item === target ? { ...item, days: amount, expiresAt: dateAfterDays(amount) } : item));
      reply(`Done — ${target.name} will expire in ${amount} day${amount === 1 ? '' : 's'}.`);
      return;
    }
    const removeMatch = command.match(/(?:remove|delete|use up)\s+(.+?)\s+from\s+(?:my\s+)?pantry/i);
    if (removeMatch) {
      const name = removeMatch[1].trim();
      const found = pantry.some((item) => normalizedName(item.name) === normalizedName(name));
      if (!found) { reply(`I couldn't find ${displayName(name)} in your pantry.`); return; }
      persistPantry(pantry.filter((item) => normalizedName(item.name) !== normalizedName(name)));
      setAssistantContextItem('');
      reply(`Removed ${displayName(name)} from your pantry.`);
      return;
    }
    if (/suggest|recommend|what can i (?:cook|make)|meal idea|build (?:me )?(?:a )?(?:meal|dinner)|make (?:me )?(?:a )?(?:meal|dinner)/i.test(lower)) {
      setAssistantBusy(true);
      const before = assistantMessages.length + 1;
      await suggestMeal();
      setAssistantBusy(false);
      reply('I’ve prepared meal suggestions using your profile, pantry, and recent meal history. Open the suggestion card to review and add one to your plan.');
      return;
    }
    const recipeAsk = lower.match(/(?:how (?:do i|to) make|recipe for|how to cook)\s+(.+?)[?.!]*$/i);
    if (recipeAsk) {
      const query = recipeAsk[1].trim();
      const idea = allMealIdeas.find((item) => item.meal[0].toLowerCase().includes(query) || query.includes(item.meal[0].toLowerCase()));
      if (!idea) {
        const matches = allMealIdeas.filter((item) => item.meal[0].toLowerCase().includes(query) || item.ingredients.some((ingredient) => ingredient.toLowerCase().includes(query.replace(/ dishes?$/, ''))));
        if (matches.length) { reply(`Here are recipes for ${query}:\n${matches.slice(0, 8).map((item) => `• ${item.meal[0]} — ${item.meal[2]}`).join('\n')}\n\nAsk “how to make [dish]” for its recipe.`); return; }
        reply(`I don’t have a recipe for ${displayName(query)} yet. Try a dish from the Recipes tab, or ask me to suggest a meal.`); return;
      }
      reply(`${idea.meal[0]} (${idea.meal[2]})\n\nIngredients: ${idea.ingredients.join(', ')}\n\n${idea.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}`);
      return;
    }
    const moreRecipes = lower.match(/(?:other|more|any other)\s+(.+?)\s+recipes?[?.!]*$/i) || lower.match(/recipes?\s+(?:with|using|for)\s+(.+?)[?.!]*$/i) || lower.match(/^(.+?)\s+dishes?[?.!]*$/i);
    if (moreRecipes) {
      const ingredient = moreRecipes[1].trim();
      const matches = allMealIdeas.filter((idea) => idea.meal[0].toLowerCase().includes(ingredient) || idea.ingredients.some((item) => item.toLowerCase().includes(ingredient)));
      if (!matches.length) reply(`I couldn’t find more recipes for ${displayName(ingredient)} in the catalog yet.`);
      else reply(`Here are some ${ingredient} recipes:\n${matches.slice(0, 8).map((idea) => `• ${idea.meal[0]} — ${idea.meal[2]}`).join('\n')}\n\nAsk “how to make [dish]” for ingredients and steps.`);
      return;
    }
    if (/^(other recipes|more recipes|recipes|show recipes|recipes show)[?.! ]*$/i.test(command)) {
      reply('Here are some recipes to explore: ' + allMealIdeas.slice(0, 8).map((idea) => `${idea.meal[0]} (${idea.meal[2]})`).join(', ') + '. Ask “other paneer recipes” or “how to make poha” for more.');
      return;
    }
    const removeFromList = command.match(/^(?:remove|delete|take off)\s+(.+?)\s+from\s+(?:this\s+week'?s?\s+)?(?:shopping|grocery)\s+list$/i);
    if (removeFromList) {
      const requested = removeFromList[1].trim();
      const existing = groceries.find((item) => normalizedName(item.name).replace(/s$/, '') === normalizedName(requested).replace(/s$/, ''));
      if (!existing) reply(`${displayName(requested)} isn’t on your shopping list.`);
      else { persistGroceries(groceries.filter((item) => item !== existing)); reply(`Removed ${existing.name} from your shopping list.`); }
      return;
    }
    const addToList = command.match(/^(?:add|put|buy)\s+(.+?)\s+(?:to|on|in)\s+(?:my\s+)?(?:shopping|grocery)\s+list$/i);
    if (addToList) {
      let name = displayName(addToList[1].trim());
      if (/^sabmar powder$/i.test(name)) name = 'Sambar powder';
      const existing = groceries.find((item) => normalizedName(item.name) === normalizedName(name));
      if (existing) reply(`${existing.name} is already on your shopping list.`);
      else { addToGroceries(name); reply(`Added ${name} to your shopping list.`); }
      return;
    }
    if (/shopping|grocery|buy list|build (?:me )?(?:a )?(?:shopping|grocery)?\s*list|make (?:me )?(?:a )?(?:shopping|grocery)?\s*list/i.test(lower)) {
      generateGroceries();
      reply('I refreshed your shopping list from the planned meals and pantry. Open Shopping to review it.');
      return;
    }
    setAssistantBusy(true);
    const result = await askAssistant(command, { history: assistantMessages, pantry, groceries, diet: profile.diet, recipes: allMealIdeas, memory: assistantMemory.current });
    let nextPantry = pantry;
    let nextGroceries = groceries;
    (result.actions || []).forEach((action) => {
      const name = displayName(String(action.name || ''));
      const same = (item) => normalizedName(item.name).replace(/s$/, '') === normalizedName(name).replace(/s$/, '');
      if (action.type === 'add_pantry' && name) {
        const days = Number(action.days) || 7;
        nextPantry = [{ name, amount: action.amount || '1 item', category: 'Pantry', days, expiresAt: dateAfterDays(days), color: 'lavender', icon: '🫙' }, ...nextPantry.filter((item) => !same(item))];
      }
      if (action.type === 'remove_pantry' && name) nextPantry = nextPantry.filter((item) => !same(item));
      if (action.type === 'remove_grocery' && name) nextGroceries = nextGroceries.filter((item) => !same(item));
      if (action.type === 'set_budget' && Number.isFinite(Number(action.amount)) && Number(action.amount) >= 0) {
        const amount = Number(action.amount);
        setWeeklyBudget(amount);
        localStorage.setItem('mealmap-budget', JSON.stringify(amount));
      }
      if (action.type === 'add_grocery' && name && !nextGroceries.some(same)) nextGroceries = [...nextGroceries, { name, amount: action.amount || '1 item', category: 'Pantry', checked: false }];
    });
    if (nextPantry !== pantry || nextGroceries !== groceries) { persistPantry(nextPantry); persistGroceries(nextGroceries); }
    if ((result.actions || []).some((action) => action.type === 'build_list')) generateGroceries();
    if ((result.actions || []).some((action) => action.type === 'suggest')) await suggestMeal();
    reply(result.reply);
    setAssistantBusy(false);
  };

  const addPantryItem = (event) => {
    event.preventDefault();
    const name = displayName(pantryDraft.name || newItem);
    if (!name) return;
    const existing = pantry.find((item) => normalizedName(item.name) === normalizedName(name));
    const newDetails = { amount: pantryDraft.amount.trim() || '1 item', category: 'Pantry', days: Number(pantryDraft.days) || 7, expiresAt: pantryDraft.expiresAt || dateAfterDays(pantryDraft.days) };
    const updatedPantry = existing ? pantry.map((item) => normalizedName(item.name) === normalizedName(name) ? { ...item, ...newDetails, name: displayName(item.name) } : item) : [{ name, ...newDetails, color: 'lavender', icon: '🫙' }, ...pantry];
    persistPantry(updatedPantry);
    setNewItem('');
    setPantryDraft({ name: '', amount: '', days: '7', expiresAt: dateAfterDays(7) });
    setAdding(false);
    showNotice(`${name} added to your pantry.`);
  };
  const startPantryEdit = (item) => {
    setEditingPantry(item.name);
    setPantryEditDraft({ amount: item.amount, expiresAt: item.expiresAt || dateAfterDays(item.days) });
  };
  const savePantryEdit = (event) => {
    event.preventDefault();
    const current = pantry.find((item) => normalizedName(item.name) === normalizedName(editingPantry));
    if (!current) return;
    persistPantry(pantry.map((item) => normalizedName(item.name) === normalizedName(editingPantry) ? { ...item, amount: pantryEditDraft.amount.trim() || item.amount, expiresAt: pantryEditDraft.expiresAt, days: remainingDays({ expiresAt: pantryEditDraft.expiresAt }) } : item));
    setEditingPantry('');
    showNotice(`${current.name} quantity and expiry date updated.`);
  };
  const storeBoughtItem = (item) => {
    const existing = pantry.find((entry) => normalizedName(entry.name) === normalizedName(item.name));
    const previousPantry = pantry;
    const previousGroceries = groceries;
    persistGroceries(groceries.filter((row) => normalizedName(row.name) !== normalizedName(item.name)));
    if (existing) {
      persistPantry(pantry.map((entry) => entry.name === existing.name ? { ...entry, amount: item.amount.startsWith('for ') ? entry.amount : item.amount, expiresAt: remainingDays(entry) < 0 ? dateAfterDays(7) : entry.expiresAt } : entry));
    } else {
      persistPantry([{ name: item.name, amount: item.amount.startsWith('for ') ? '1 pack' : item.amount, category: item.category, expiresAt: dateAfterDays(7), days: 7, color: 'lavender', icon: '🫙' }, ...pantry]);
    }
    showNotice(`${item.name} moved to your pantry. Check its expiry date.`, () => { persistPantry(previousPantry); persistGroceries(previousGroceries); });
  };
  const saveBudget = (event) => {
    event.preventDefault();
    const amount = Number(budgetDraft);
    if (!Number.isFinite(amount) || amount < 0) return;
    setWeeklyBudget(amount); localStorage.setItem('mealmap-budget', JSON.stringify(amount)); setBudgetOpen(false);
    showNotice(`Weekly grocery budget set to ${money(amount)}.`);
  };

  const generateGroceries = () => {
    const stock = pantry.filter((item) => remainingDays(item) >= 0);
    const needed = new Map();
    let unknown = 0;
    plannedMeals.forEach((day) => mealTypes.forEach((type) => {
      if (!day[type]) return;
      const ingredients = recipeForMeal(day[type][0], recipeEdits)?.ingredients || [];
      if (!ingredients.length) unknown += 1;
      ingredients.forEach((ingredient) => {
        if (stock.some((item) => sameIngredient(ingredient, item.name))) return;
        const key = words(ingredient).join(' ');
        const entry = needed.get(key) || { name: displayName(ingredient), count: 0 };
        needed.set(key, { ...entry, count: entry.count + 1 });
      });
    }));
    const added = [...needed.values()]
      .filter((entry) => !groceries.some((row) => words(row.name).join(' ') === words(entry.name).join(' ')))
      .map((entry) => ({ name: entry.name, amount: `for ${entry.count} meal${entry.count > 1 ? 's' : ''}`, category: 'From meal plan', checked: false }));
    const previous = groceries;
    persistGroceries([...groceries, ...added]);
    const skipped = unknown ? ` ${unknown} meal(s) have no ingredients yet.` : '';
    showNotice(added.length ? `Added ${added.length} missing ingredients.${skipped}` : `Your list already covers the plan.${skipped}`, added.length ? () => persistGroceries(previous) : null);
  };

  // Fill empty slots from today onward, preferring dishes that use what expires first.
  const planFromPantry = () => {
    const stock = pantry.filter((item) => remainingDays(item) >= 0);
    const used = new Set(plannedMeals.flatMap((day) => mealTypes.map((type) => day[type]?.[0]).filter(Boolean)));
    const isBreakfast = (name) => /dosa|idli|poha|upma|chilla|paratha|pancake|toast|oat/i.test(name);
    const today = (new Date().getDay() + 6) % 7;
    const picks = [];
    let empty = 0;
    plannedMeals.forEach((day, dayIndex) => mealTypes.forEach((type) => {
      if (dayIndex < today || day[type]) return;
      empty += 1;
      const best = allMealIdeas
        .filter((idea) => !used.has(idea.meal[0]) && allowedForDiet(idea.diet, profile.diet)
          && !(profile.noMeatDays?.includes(day.day) && idea.diet === 'meat')
          && (cuisineFilter === 'All cuisines' || idea.cuisine === cuisineFilter)
          && (type === 'breakfast') === isBreakfast(idea.meal[0]))
        .map((idea) => {
          const have = stock.filter((item) => idea.ingredients.some((ingredient) => sameIngredient(ingredient, item.name)));
          const score = have.reduce((sum, item) => sum + 1 + 3 / (1 + remainingDays(item)), 0) / Math.sqrt(idea.ingredients.length);
          return { idea, have, score };
        })
        .filter((entry) => entry.have.length)
        .sort((a, b) => b.score - a.score)[0];
      if (!best) return;
      used.add(best.idea.meal[0]);
      picks.push({ dayIndex, type, day: day.day, meal: best.idea.meal, uses: best.have.map((item) => item.name) });
    }));
    if (picks.length) setDraftPlan(picks);
    else showNotice(empty ? 'No dish matches your pantry and preferences. Add more items or change the cuisine.' : 'No empty slots left this week. Remove a meal to plan a new one.');
  };
  const applyPlan = () => {
    const previous = plannedMeals;
    persistMeals(plannedMeals.map((day, index) => ({ ...day, ...Object.fromEntries(draftPlan.filter((pick) => pick.dayIndex === index).map((pick) => [pick.type, pick.meal])) })));
    showNotice(`Planned ${draftPlan.length} meal${draftPlan.length > 1 ? 's' : ''}.`, () => persistMeals(previous));
    setDraftPlan(null);
  };
  // Ingredients from meals cooked in the last 60 days that are now missing.
  const restock = Object.values(mealHistory
    .filter((entry) => Date.now() - new Date(entry.cookedAt).getTime() <= 60 * 86400000)
    .reduce((map, entry) => {
      (recipeForMeal(entry.name, recipeEdits).ingredients || []).forEach((ingredient) => {
        const key = words(ingredient).join(' ');
        map[key] = { name: displayName(ingredient), count: (map[key]?.count || 0) + 1 };
      });
      return map;
    }, {}))
    .filter(({ name }) => !pantry.some((item) => remainingDays(item) >= 0 && sameIngredient(name, item.name))
      && !groceries.some((row) => words(row.name).join(' ') === words(name).join(' ')))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const toggleGrocery = (name) => persistGroceries(groceries.map((item) => normalizedName(item.name) === normalizedName(name) ? { ...item, checked: !item.checked } : item));
  const updateMeal = (dayIndex, type, meal) => {
    const updated = plannedMeals.map((day, index) => index === dayIndex ? { ...day, [type]: meal } : day);
    persistMeals(updated);
    setSelectedMeal(null);
    showNotice(`${meal[0]} added to your meal plan.`);
  };
  const toggleFavorite = (name) => {
    const next = favorites.includes(name) ? favorites.filter((item) => item !== name) : [...favorites, name];
    setFavorites(next); localStorage.setItem('mealmap-favorites', JSON.stringify(next));
  };
  const addGrocery = (event) => { event.preventDefault(); const name = displayName(groceryDraft); if (!name) return; addToGroceries(name); setGroceryDraft(''); setAddingGrocery(false); showNotice(`${name} added to your shopping list.`); };
  const suggestMeal = async (requestedDayIndex = null) => {
    if (thinking) return;
    const cutoff = Date.now() - 60 * 24 * 60 * 60 * 1000;
    const recentHistory = mealHistory.filter((entry) => new Date(entry.cookedAt).getTime() >= cutoff);
    const todayIndex = requestedDayIndex === null ? (new Date().getDay() + 6) % 7 : requestedDayIndex;
    const dayIndex = todayIndex < plannedMeals.length ? todayIndex : 0;
    const dayName = plannedMeals[dayIndex]?.day;
    const currentDinnerName = plannedMeals[dayIndex]?.dinner?.[0]?.toLowerCase();
    const alreadyPlanned = new Set(plannedMeals.flatMap((day) => mealTypes.flatMap((type) => day[type] && !(day.day === dayName && type === 'dinner') ? [day[type][0].toLowerCase()] : [])));
    const recentlySuggested = new Set(suggestionHistory.slice(-5).map((entry) => entry.name.toLowerCase()));
    const candidatePool = allMealIdeas.filter((idea) => allowedForDiet(idea.diet, profile.diet)
      && (!profile.noMeatDays?.includes(dayName) || idea.diet !== 'meat')
      && (cuisineFilter === 'All cuisines' || idea.cuisine === cuisineFilter)
      && !alreadyPlanned.has(idea.meal[0].toLowerCase()));
    const freshCandidates = candidatePool.filter((idea) => idea.meal[0].toLowerCase() !== currentDinnerName && !recentlySuggested.has(idea.meal[0].toLowerCase()));
    const candidates = freshCandidates.length ? freshCandidates : candidatePool.filter((idea) => idea.meal[0].toLowerCase() !== currentDinnerName);
    const ranked = rankMealIdeas({ ideas: candidates, pantry, history: recentHistory, popular: communityPopular, recipeEdits });
    if (!ranked.length) { showNotice(`No new ${profile.diet.toLowerCase()} meals fit ${dayName} without repeating this week. Try another cuisine or clear a planned meal.`); return; }
    let options = ranked;
    setThinking(true);
    showNotice('Asking AI for ideas…');
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(16000),
        body: JSON.stringify({
          day: dayName, diet: profile.diet,
          pantry: pantry.filter((item) => remainingDays(item) >= 0).map((item) => ({ name: item.name, daysLeft: remainingDays(item) })),
          history: recentHistory.map((entry) => entry.name),
          candidates: ranked.map((idea) => ({ name: idea.meal[0], ingredients: idea.ingredients, time: idea.meal[2] })),
        }),
      });
      if (!response.ok) throw new Error();
      const { picks } = await response.json();
      const chosen = picks.map((pick) => ({ ...ranked.find((idea) => idea.meal[0] === pick.name), reason: pick.reason }));
      if (!chosen.length) throw new Error();
      options = chosen;
      showNotice('AI suggestions ready.');
    } catch {
      showNotice('AI is unavailable, so these are ranked on your device.');
    }
    setThinking(false);
    setSuggestionOptions(options);
    setSuggestionIndex(0);
    setPendingSuggestion({ dayIndex, dayName, trainedCount: recentHistory.length, preference: profile.diet });
  };
  const applySuggestion = () => {
    const chosen = suggestionOptions[suggestionIndex];
    if (!chosen || !pendingSuggestion) return;
    const log = [...suggestionHistory, { name: chosen.meal[0], suggestedAt: new Date().toISOString() }];
    setSuggestionHistory(log); localStorage.setItem('mealmap-suggestions', JSON.stringify(log));
    const { dayIndex } = pendingSuggestion;
    setPendingSuggestion(null);
    updateMeal(dayIndex, 'dinner', chosen.meal);
  };
  const removePantryItem = (name) => { const previous = pantry; persistPantry(pantry.filter((item) => normalizedName(item.name) !== normalizedName(name))); showNotice(`${name} removed from your pantry.`, () => persistPantry(previous)); };
  const removeGrocery = (name) => { const previous = groceries; persistGroceries(groceries.filter((row) => normalizedName(row.name) !== normalizedName(name))); showNotice(`${name} removed from your list.`, () => persistGroceries(previous)); };
  const removeMeal = () => {
    if (!selectedMeal) return;
    const currentName = plannedMeals[selectedMeal.dayIndex]?.[selectedMeal.type]?.[0];
    const previous = plannedMeals;
    persistMeals(plannedMeals.map((day, index) => index === selectedMeal.dayIndex ? { ...day, [selectedMeal.type]: null } : day));
    setSelectedMeal(null);
    showNotice(`${currentName || 'Meal'} removed from your plan.`, () => persistMeals(previous));
  };
  const addCustomMeal = (event) => {
    event.preventDefault();
    if (!customMealName.trim() || !selectedMeal) return;
    updateMeal(selectedMeal.dayIndex, selectedMeal.type, [displayName(customMealName), '🍲', `${customMealTime} min`]);
    setCustomMealName('');
  };
  const saveRecipe = (event) => {
    event.preventDefault();
    if (!selectedCurrentMeal) return;
    const updated = { ...recipeEdits, [selectedCurrentMeal[0]]: {
      meal: [selectedCurrentMeal[0], selectedCurrentMeal[1], `${recipeDraft.time} min`],
      ingredients: recipeDraft.ingredients.split('\n').map((line) => line.trim()).filter(Boolean),
      steps: recipeDraft.steps.split('\n').map((line) => line.trim()).filter(Boolean),
      diet: recipeDraft.diet,
    } };
    setRecipeEdits(updated); localStorage.setItem('mealmap-recipes', JSON.stringify(updated));
    persistMeals(plannedMeals.map((day, index) => index === selectedMeal.dayIndex ? { ...day, [selectedMeal.type]: [selectedCurrentMeal[0], selectedCurrentMeal[1], `${recipeDraft.time} min`] } : day));
    showNotice(`${selectedCurrentMeal[0]} recipe saved.`);
  };
  const markMealCooked = () => {
    if (!selectedCurrentMeal) return;
    const entry = { name: selectedCurrentMeal[0], cookedAt: new Date().toISOString(), type: selectedMeal.type, cuisine: selectedRecipe?.cuisine || 'Indian', tokens: recipeTokens(selectedRecipe) };
    const updated = [...mealHistory, entry];
    setMealHistory(updated); localStorage.setItem('mealmap-history', JSON.stringify(updated));
    const token = localStorage.getItem('token');
    if (token) fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/meal-trends/cooked`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: entry.name }) }).then((response) => response.ok ? fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000/api'}/meal-trends/popular`, { headers: { Authorization: `Bearer ${token}` } }) : null).then((response) => response?.json()).then((items) => { if (Array.isArray(items)) setCommunityPopular(items); }).catch(() => {});
    setSelectedMeal(null);
    setUsedUp(pantry.filter((item) => (selectedRecipe?.ingredients || []).some((ingredient) => sameIngredient(ingredient, item.name))).map((item) => item.name));
    showNotice(`${entry.name} logged. Suggestions will learn from meals you cook over the next 60 days.`);
  };
  const saveProfile = (event) => {
    event.preventDefault();
    const next = { ...profileDraft, name: profileDraft.name.trim() || 'Home cook' };
    setProfile(next); localStorage.setItem('mealmap-profile', JSON.stringify(next));
    const replacementPlan = plannedMeals.map((day) => {
      const updatedDay = { ...day };
      mealTypes.forEach((type) => {
        if (!updatedDay[type]) return;
        const recipe = recipeForMeal(updatedDay[type][0], recipeEdits);
        const noMeatDay = next.noMeatDays?.includes(day.day);
        if (!allowedForDiet(recipe.diet, next.diet) || (noMeatDay && recipe.diet === 'meat')) {
          const compatible = allMealIdeas.filter((idea) => allowedForDiet(idea.diet, next.diet) && (!noMeatDay || idea.diet !== 'meat') && (next.cuisine === 'All cuisines' || !next.cuisine || idea.cuisine === next.cuisine));
          const replacement = compatible.find((idea) => idea.meal[0] !== updatedDay[type][0]) || compatible[0];
          if (replacement) updatedDay[type] = replacement.meal;
        }
      });
      return updatedDay;
    });
    persistMeals(replacementPlan);
    setCuisineFilter(next.cuisine || 'All cuisines'); localStorage.setItem('mealmap-cuisine-filter', JSON.stringify(next.cuisine || 'All cuisines'));
    setProfileOpen(false); showNotice(`Profile updated. Meal ideas now follow your ${next.diet.toLowerCase()} preference.`);
  };
  const goToSection = (event, section, tab) => {
    event.preventDefault();
    if (tab) setActiveTab(tab);
    setActiveSection(section);
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark">m</span><span>mealmap</span><span className="brand-period">.</span></div>
        <div className="workspace-label">YOUR KITCHEN</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className={`side-link ${activeSection === 'overview' ? 'active' : ''}`} href="#overview" onClick={(event) => goToSection(event, 'overview')}><span>▦</span> Overview</a>
          <a className={`side-link ${activeSection === 'pantry' ? 'active' : ''}`} href="#pantry" onClick={(event) => goToSection(event, 'pantry')}><span>◉</span> My pantry <b>{pantry.length}</b></a>
          <a className={`side-link ${activeSection === 'week' ? 'active' : ''}`} href="#week" onClick={(event) => goToSection(event, 'week', 'Week')}><span>▣</span> Meal planner</a>
          <a className={`side-link ${activeSection === 'groceries' ? 'active' : ''}`} href="#groceries" onClick={(event) => goToSection(event, 'groceries')}><span>☷</span> Shopping list <b>{groceries.length}</b></a>
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-tip-icon">✳</div><strong>A little less waste,<br />a lot more good.</strong><p>Small plans make a big difference.</p><a className="tip-link" href="#impact" onClick={(event) => goToSection(event, 'impact')}>Your impact ↗</a></div>
        <button className="side-profile" onClick={() => { setProfileDraft(profile); setProfileOpen(true); }}><span className="avatar">{profile.name.slice(0, 1).toUpperCase()}</span><span><strong>{profile.name}</strong><small>{profile.kitchen}</small></span><span className="profile-dots">···</span></button>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar"><div className="breadcrumb">{profile.kitchen} <span>/</span> <strong>{activeSection === 'week' ? 'Meal planner' : activeSection === 'pantry' ? 'Pantry' : activeSection === 'groceries' ? 'Shopping list' : 'Overview'}</strong></div><div className="topbar-actions"><span className="today-pill"><span className="status-dot" /> {new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</span><button className="icon-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}>♧<i /></button><button className="top-avatar avatar-button" aria-label="Edit profile" onClick={() => { setProfileDraft(profile); setProfileOpen(true); }}>{profile.name.slice(0, 1).toUpperCase()}</button></div>
          {notificationsOpen && <div className="notification-popover"><strong>Kitchen reminders</strong><p>{pantry.filter(isExpiringSoon).length ? `${pantry.filter(isExpiringSoon).length} pantry items expire soon.` : 'Nothing is expiring soon.'}</p><button onClick={() => { setNotificationsOpen(false); document.getElementById('pantry')?.scrollIntoView({ behavior: 'smooth' }); }}>Review pantry →</button></div>}
        </header>
        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="sparkle">✳</span> YOUR WEEK, AT A GLANCE</div><h1>A fresh week starts here<span className="heading-period">.</span></h1><p className="welcome-copy">A little planning goes a long way. Here’s what’s cooking.</p></div><button className="primary-button" onClick={generateGroceries}><span>↗</span> Add missing ingredients</button></section>

          <section className="mobile-app-view" aria-label="MealMap mobile app">
            {mobileTab === 'home' && <div className="mobile-home-screen"><div className="mobile-greeting"><div><span className="mobile-date">{new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</span><h1>What sounds good?</h1><p>Your kitchen, all in one place.</p></div><button className="mobile-budget-chip" onClick={() => { setBudgetDraft(String(weeklyBudget)); setBudgetOpen(true); }}>₹{weeklyBudget.toLocaleString('en-IN')} <small>weekly</small></button></div><button className="mobile-suggest-card" onClick={() => suggestMeal()}><span className="mobile-suggest-icon">✦</span><span><strong>Suggest tonight’s meal</strong><small>Based on your pantry and what you like</small></span><b>→</b></button><section className="mobile-section"><div className="mobile-section-heading"><h2>Today’s meals</h2><button onClick={() => setMobileTab('plan')}>See week →</button></div><div className="mobile-today-list">{mealTypes.map((type, index) => { const meal = plannedMeals[(new Date().getDay() + 6) % 7]?.[type]; return <button className="mobile-today-meal" key={type} onClick={() => setSelectedMeal({ dayIndex: (new Date().getDay() + 6) % 7, type })}><span className="mobile-meal-emoji">{meal?.[1] || '＋'}</span><span><small>{['BREAKFAST', 'LUNCH', 'DINNER'][index]}</small><strong>{meal?.[0] || 'Add a meal'}</strong><em>{meal?.[2] || 'Tap to plan'}</em></span><b>›</b></button>; })}</div></section><section className="mobile-section mobile-expiry-section"><div className="mobile-section-heading"><h2>Use soon</h2><button onClick={() => setMobileTab('pantry')}>Open pantry →</button></div>{pantry.filter((item) => isExpiringSoon(item)).length ? pantry.filter((item) => isExpiringSoon(item)).slice(0, 3).map((item) => <div className="mobile-expiry-item" key={item.name}><span>{item.icon}</span><strong>{item.name}</strong><small>{remainingDays(item) < 0 ? 'Expired' : remainingDays(item) === 0 ? 'Expires today' : `${remainingDays(item)} days left`}</small></div>) : <p className="mobile-empty-copy">Nothing is close to expiry. Nice work.</p>}</section><div className="mobile-summary-row"><div><small>SHOPPING LIST</small><strong>{groceries.filter((item) => !item.checked).length} items to pick up</strong></div><button onClick={() => setMobileTab('shopping')}>Open list →</button></div></div>}
            {mobileTab === 'plan' && <div className="mobile-plan-screen"><div className="mobile-screen-title"><div><span className="mobile-date">YOUR WEEK</span><h1>Meal planner</h1><p>{weekLabel(weekStart)}</p></div><button className="mobile-icon-action" aria-label="Suggest a meal" onClick={() => suggestMeal(selectedPlanDay)}>✦</button></div><div className="mobile-day-strip">{plannedMeals.map((day, index) => <button key={day.day} className={selectedPlanDay === index ? 'mobile-day selected' : 'mobile-day'} onClick={() => setSelectedPlanDay(index)}><small>{day.day.slice(0, 2)}</small><strong>{dateNumber(weekStart, index)}</strong><i /></button>)}</div><div className="mobile-plan-label"><h2>{plannedMeals[selectedPlanDay]?.day} meals</h2><button onClick={() => suggestMeal(selectedPlanDay)}>Suggest for this day ✦</button></div><div className="mobile-plan-list">{mealTypes.map((type, index) => { const meal = plannedMeals[selectedPlanDay]?.[type]; return <button className="mobile-plan-meal" key={type} onClick={() => setSelectedMeal({ dayIndex: selectedPlanDay, type })}><span className="mobile-meal-emoji">{meal?.[1] || '＋'}</span><span><small>{['BREAKFAST', 'LUNCH', 'DINNER'][index]}</small><strong>{meal?.[0] || 'Add a meal'}</strong><em>{meal?.[2] || 'Tap to choose a dish'}</em></span><b>›</b></button>; })}</div><section className="mobile-tip-card"><strong>Make this week yours</strong><p>Tap any meal to see its recipe, change ingredients, or pick a different cuisine.</p></section></div>}
            {mobileTab === 'pantry' && <div className="mobile-pantry-screen"><div className="mobile-screen-title"><div><span className="mobile-date">YOUR KITCHEN</span><h1>Pantry</h1><p>{pantry.length} ingredients on hand</p></div><button className="mobile-add-circle" onClick={() => setAdding((value) => !value)} aria-label="Add pantry item">＋</button></div>{adding && <form className="mobile-add-form" onSubmit={addPantryItem}><label>Ingredient<input autoFocus value={pantryDraft.name} onChange={(event) => setPantryDraft({ ...pantryDraft, name: event.target.value })} placeholder="e.g. spinach" /></label><div><label>Quantity<input value={pantryDraft.amount} onChange={(event) => setPantryDraft({ ...pantryDraft, amount: event.target.value })} placeholder="1 bunch" /></label><label>Expiry date<input type="date" value={pantryDraft.expiresAt} onChange={(event) => setPantryDraft({ ...pantryDraft, expiresAt: event.target.value })} /></label></div><button type="submit">Add to pantry</button></form>}<label className="mobile-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ingredients" /></label><div className="mobile-pantry-list">{filteredPantry.map((item) => <article className="mobile-pantry-card" key={item.name}><span className="mobile-meal-emoji">{item.icon}</span>{editingPantry === item.name ? <form className="mobile-edit-form" onSubmit={savePantryEdit}><input aria-label="Quantity" value={pantryEditDraft.amount} onChange={(event) => setPantryEditDraft({ ...pantryEditDraft, amount: event.target.value })} /><input aria-label="Expiry date" type="date" value={pantryEditDraft.expiresAt} onChange={(event) => setPantryEditDraft({ ...pantryEditDraft, expiresAt: event.target.value })} /><button type="submit">Save</button></form> : <><div><strong>{item.name}</strong><small>{item.amount} · {remainingDays(item) < 0 ? 'Expired' : remainingDays(item) === 0 ? 'Expires today' : remainingDays(item) === 1 ? 'Expires tomorrow' : `Expires in ${remainingDays(item)} days`}</small></div><button onClick={() => startPantryEdit(item)}>Edit</button><button className="mobile-delete" onClick={() => removePantryItem(item.name)} aria-label={`Remove ${item.name}`}>×</button></>}</article>)}</div></div>}
            {mobileTab === 'shopping' && <div className="mobile-shopping-screen"><div className="mobile-screen-title"><div><span className="mobile-date">THIS WEEK</span><h1>Shopping list</h1><p>{groceries.filter((item) => item.checked).length} of {groceries.length} picked up</p></div><button className="mobile-add-circle" onClick={() => setAddingGrocery((value) => !value)} aria-label="Add grocery">＋</button></div>{addingGrocery && <form className="mobile-grocery-form" onSubmit={addGrocery}><input autoFocus value={groceryDraft} onChange={(event) => setGroceryDraft(event.target.value)} placeholder="What do you need?" /><button type="submit">Add</button></form>}<div className="mobile-grocery-progress"><span style={{ width: `${groceries.length ? checked / groceries.length * 100 : 0}%` }} /></div><div className="mobile-shopping-list">{groceries.map((item) => <article className={item.checked ? 'mobile-shopping-item checked' : 'mobile-shopping-item'} key={item.name}><button className="mobile-check" onClick={() => toggleGrocery(item.name)} aria-label={`${item.checked ? 'Uncheck' : 'Check'} ${item.name}`}>{item.checked ? '✓' : ''}</button><div><strong>{item.name}</strong><small>{item.amount} · {item.category}</small></div><button className="mobile-store" onClick={() => storeBoughtItem(item)}>Bought it</button><button className="mobile-delete" onClick={() => removeGrocery(item.name)} aria-label={`Remove ${item.name}`}>×</button></article>)}</div>{!groceries.length && <div className="mobile-empty-card">Your list is empty. Add the things you need for this week.</div>}<button className="mobile-build-list" onClick={generateGroceries}>Add missing ingredients</button></div>}
            <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{[['home', '⌂', 'Home'], ['plan', '▦', 'Plan'], ['pantry', '◉', 'Pantry'], ['shopping', '☷', 'List']].map(([tab, icon, label]) => <button key={tab} className={mobileTab === tab ? 'mobile-nav-item active' : 'mobile-nav-item'} onClick={() => setMobileTab(tab)}><span>{icon}</span><small>{label}</small></button>)}</nav>
          </section>

          {notice && <div className="notice-banner toast" role="status"><span>{notice}</span>{undo && <button onClick={() => { undo(); setNotice(''); setUndo(null); }}>Undo</button>}</div>}
          {usedUp.length > 0 && <div className="used-up" role="group" aria-label="Update pantry after cooking"><strong>Did you finish any of these?</strong>{usedUp.map((name) => <button key={name} onClick={() => { removePantryItem(name); setUsedUp((list) => list.filter((item) => item !== name)); }}>Used up {name}</button>)}<button onClick={() => setUsedUp([])}>Done</button></div>}

          <div className="used-up">
            <button onClick={planFromPantry}>Plan meals from my pantry</button>
            {restock.length > 0 ? <><strong>Buy again:</strong>{restock.map((entry) => <button key={entry.name} title={`Used in ${entry.count} cooked meal(s)`} onClick={() => { addToGroceries(entry.name); showNotice(`${entry.name} added to your shopping list.`); }}>+ {entry.name} ({entry.count}×)</button>)}</> : <span>Mark meals as cooked to get shopping suggestions.</span>}
          </div>

          <section className="stats-grid" aria-label="Weekly summary" id="impact">
            <article className="stat-card"><div className="stat-label">PLANNED THIS WEEK <span className="stat-icon lavender-icon">▦</span></div><div className="stat-value">{plannedCount} <small>/ 21 meals</small></div><div className="progress-track"><span style={{ width: `${Math.min(100, plannedCount / 21 * 100)}%` }} /></div><div className="stat-foot">{Math.max(0, 21 - plannedCount)} spots left to fill</div></article>
            <article className="stat-card"><div className="stat-label">GROCERY ESTIMATE <button className="budget-edit" onClick={() => { setBudgetDraft(String(weeklyBudget)); setBudgetOpen(true); }}>Edit budget</button><span className="stat-icon peach-icon">₹</span></div><div className="stat-value">{money(groceries.length * 120 + 200)}<small> <span className="budget-copy">of {money(weeklyBudget)} budget</span></small></div><div className="progress-track budget-track"><span style={{ width: `${Math.min(100, (groceries.length * 120 + 200) / Math.max(1, weeklyBudget) * 100)}%` }} /></div><div className="stat-foot">{money(Math.max(0, weeklyBudget - groceries.length * 120 - 200))} left in your weekly budget</div></article>
            <article className="stat-card waste-card"><div className="stat-label">USE SOON <span className="stat-icon green-icon">✳</span></div><div className="stat-value">{pantry.filter(isExpiringSoon).length} <small>ingredients to use soon</small></div><div className="stat-foot waste-foot">Expiring within {SOON_DAYS} days</div></article>
          </section>

          <div className="dashboard-columns">
            <section className="panel meal-panel" id="week"><div className="panel-heading"><div><div className="section-kicker">MAKE ROOM FOR GOOD</div><h2>Your meal plan</h2></div><div className="week-controls"><button className="arrow-button" aria-label="Previous week" onClick={() => setWeekStart((date) => shiftWeek(date, -1))}>‹</button><span>{weekLabel(weekStart)}</span><button className="arrow-button" aria-label="Next week" onClick={() => setWeekStart((date) => shiftWeek(date, 1))}>›</button><button className="text-button" onClick={() => setActiveTab('Week')}>Full plan <span>↗</span></button></div></div>
              <div className="meal-tabs">{['Week', 'Recipes', 'Favorites'].map((tab) => <button key={tab} className={activeTab === tab ? 'meal-tab selected' : 'meal-tab'} onClick={() => setActiveTab(tab)}>{tab}{tab === 'Favorites' && favorites.length > 0 ? ` (${favorites.length})` : ''}</button>)}</div>
              {activeTab === 'Recipes' && <div className="recipe-ideas"><div className="recipe-catalog-heading"><strong>Explore recipes</strong><label>CUISINE<select value={cuisineFilter} onChange={(event) => { setCuisineFilter(event.target.value); localStorage.setItem('mealmap-cuisine-filter', JSON.stringify(event.target.value)); }} aria-label="Filter recipes by cuisine">{cuisineOptions.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}</select></label></div><section className="popular-strip"><div><strong>Popular this week</strong><small>Shared cooked meals from MealMap users</small></div>{communityPopular.length ? <div className="popular-cards">{communityPopular.slice(0, 4).map((item, index) => { const recipe = allMealIdeas.find((idea) => idea.meal[0] === item.name); return <button key={item.name} onClick={() => updateMeal(0, 'dinner', recipe?.meal || [item.name, '🍲', '30 min'])}><b>#{index + 1}</b><span>{recipe?.meal[1] || '🍲'}</span><strong>{item.name}</strong><small>{item.count} cooks this week · ＋ Add</small></button>; })}</div> : <p className="popular-empty">No shared picks yet. Sign in and log a cooked meal to contribute; community trends appear when the backend is running.</p>}</section><div className="recipe-catalog-grid">{browsableIdeas.map((idea) => <button key={idea.meal[0]} onClick={() => updateMeal(0, 'dinner', idea.meal)}><span>{idea.meal[1]}</span><strong>{idea.meal[0]}</strong><small>{idea.cuisine} · {idea.meal[2]}</small><b>＋ Add to Monday dinner</b></button>)}</div><small>Recipe choices follow your food preference and Monday’s no-meat setting.</small></div>}
              {activeTab === 'Favorites' && favorites.length === 0 && <div className="empty-state">Save a meal with the ☆ on any meal card. Your favorites will show here.</div>}
              <div className="week-grid">{visibleMeals.map((day, dayIndex) => <article className={day.day === new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date()).slice(0, 3).toUpperCase() ? 'day-column today-column' : 'day-column'} key={day.day}><div className="day-heading"><span>{day.day}</span><strong>{dateNumber(weekStart, dayIndex)}</strong></div>{mealTypes.map((type, index) => { const meal = day[type]; return <button className={`meal-card ${!meal ? 'empty-meal' : ''}`} key={`${day.day}-${type}`} onClick={() => setSelectedMeal({ dayIndex, type })}><span className="meal-type">{['BREAKFAST', 'LUNCH', 'DINNER'][index]}</span>{meal ? <><span className="meal-emoji">{meal[1]}</span><strong>{meal[0]}</strong><span className="meal-time">◷ &nbsp;{meal[2]}</span><span className="favorite-star" role="button" tabIndex={0} aria-label={favorites.includes(meal[0]) ? 'Remove favorite' : 'Save favorite'} onClick={(event) => { event.stopPropagation(); toggleFavorite(meal[0]); }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.stopPropagation(); toggleFavorite(meal[0]); } }}>{favorites.includes(meal[0]) ? '★' : '☆'}</span></> : <span className="empty-slot">＋ Add meal</span>}</button>; })}</article>)}</div>
              <div className="meal-footer"><span><span className="footer-dot" /> {plannedCount} meals planned <span className="footer-separator">·</span> {Math.max(0, 21 - plannedCount)} open spots</span><button className="suggest-button" onClick={() => suggestMeal()}>✦ &nbsp;Suggest a meal</button></div>
            </section>

            <section className="panel pantry-panel" id="pantry"><div className="panel-heading"><div><div className="section-kicker">WHAT YOU HAVE</div><h2>Pantry <span className="count-badge">{pantry.length}</span></h2></div><button className="add-button" onClick={() => setAdding((value) => !value)}>＋ Add item</button></div>
              <label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an ingredient..." /></label>
              {adding && <form className="add-item-form pantry-form" onSubmit={addPantryItem}><input autoFocus list="ingredient-recommendations" value={pantryDraft.name} onChange={(event) => setPantryDraft({ ...pantryDraft, name: event.target.value })} placeholder="Ingredient" aria-label="Ingredient name" /><datalist id="ingredient-recommendations">{[...new Set([...pantry.map((item) => item.name), ...allMealIdeas.flatMap((idea) => idea.ingredients)])].map((item) => <option key={item} value={item} />)}</datalist><input value={pantryDraft.amount} onChange={(event) => setPantryDraft({ ...pantryDraft, amount: event.target.value })} placeholder="Qty (e.g. 500 g)" aria-label="Quantity" /><label className="date-input-label">EXPIRY<input type="date" value={pantryDraft.expiresAt} onChange={(event) => setPantryDraft({ ...pantryDraft, expiresAt: event.target.value })} aria-label="Expiry date" /></label><button type="submit">Add bought item</button></form>}
              <div className="pantry-list">{filteredPantry.slice(0, showAll ? filteredPantry.length : 4).map((item) => editingPantry === item.name ? <form className="pantry-edit-row" key={item.name} onSubmit={savePantryEdit}><strong>{item.name}</strong><input aria-label="Quantity" value={pantryEditDraft.amount} onChange={(event) => setPantryEditDraft({ ...pantryEditDraft, amount: event.target.value })} /><label>Expiry<input type="date" value={pantryEditDraft.expiresAt} onChange={(event) => setPantryEditDraft({ ...pantryEditDraft, expiresAt: event.target.value })} /></label><button type="submit">Save</button><button type="button" onClick={() => setEditingPantry('')}>Cancel</button></form> : <div className="pantry-item" key={item.name}><div className={`ingredient-icon ${item.color}`}>{item.icon}</div><div className="ingredient-info"><strong>{item.name}</strong><span>{item.amount} <i>·</i> {item.category}</span></div><div className={remainingDays(item) <= SOON_DAYS ? 'expiry urgent' : 'expiry'} title={item.expiresAt ? `Expires ${item.expiresAt}` : ''}><span>◷</span>{remainingDays(item) < 0 ? 'Expired' : remainingDays(item) === 0 ? 'Today' : remainingDays(item) === 1 ? 'Tomorrow' : `${remainingDays(item)} days`}</div><button className="pantry-edit" aria-label={`Edit ${item.name}`} title="Edit quantity and expiry" onClick={() => startPantryEdit(item)}>Edit</button><button className="pantry-more" aria-label={`Add ${item.name} to shopping list`} title="Add to shopping list" onClick={() => { addToGroceries(item.name, item.amount, item.category); showNotice(`${item.name} added to your shopping list.`); }}>🛒</button><button className="pantry-remove" aria-label={`Remove ${item.name}`} title="Remove from pantry" onClick={() => removePantryItem(item.name)}>×</button></div>)}</div>
              <div className="pantry-footer"><span><span className="expiry-dot" /> {pantry.filter(isExpiringSoon).length} items expiring soon</span><button onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show less' : 'View pantry'} <span>→</span></button></div>
            </section>
          </div>

          <section className="panel grocery-panel" id="groceries"><div className="panel-heading"><div><div className="section-kicker">READY WHEN YOU ARE</div><h2>This week’s shopping <span className="grocery-subtitle">· &nbsp;{checked} of {groceries.length} picked up</span></h2></div><div className="grocery-actions"><button className="view-list-button" onClick={() => persistGroceries(groceries.map((item) => ({ ...item, checked: true })))}>Mark all picked up <span>✓</span></button><button className="add-button" onClick={() => setAddingGrocery((value) => !value)}>＋ Add</button></div></div>
            <div className="grocery-progress"><span style={{ width: `${groceries.length ? (checked / groceries.length) * 100 : 0}%` }} /></div>
            {addingGrocery && <form className="grocery-add-form" onSubmit={addGrocery}><input autoFocus value={groceryDraft} onChange={(event) => setGroceryDraft(event.target.value)} placeholder="Add an item to your list" aria-label="Grocery item" /><button type="submit">Add item</button></form>}
            {groceries.length ? <div className="grocery-items">{groceries.map((item) => <div className={item.checked ? 'grocery-item bought' : 'grocery-item'} key={item.name}><button className="grocery-check" aria-label={`${item.checked ? 'Uncheck' : 'Check'} ${item.name}`} onClick={() => toggleGrocery(item.name)}><span className="check-box">{item.checked ? '✓' : ''}</span></button><span className="grocery-name">{item.name}</span><span className="grocery-category">{item.category}</span><span className="grocery-amount">{item.amount}</span><button className="stock-grocery" onClick={() => storeBoughtItem(item)} title="Add bought item to pantry">Bought it</button><button className="remove-grocery" aria-label={`Remove ${item.name}`} onClick={() => removeGrocery(item.name)}>×</button></div>)}</div> : <div className="empty-state">Your shopping list is empty. Add an item or build the list from your meal plan.</div>}
          </section>
          <footer className="page-footer"><span>Made with care for your kitchen <span>✳</span></span><span>Good food. Good planning. Less waste.</span></footer>
        </div>
      </main>
      <button className="assistant-launcher" aria-label="Open MealMap assistant" onClick={() => setAssistantOpen((open) => !open)}>{assistantOpen ? '×' : '✦'}<span>MealMap assistant</span></button>
      {assistantOpen && <section className="assistant-panel" aria-label="MealMap assistant"><header><div><strong>MealMap assistant</strong><small>Pantry and meal helper</small></div><button aria-label="Close assistant" onClick={() => setAssistantOpen(false)}>×</button></header><div className="assistant-messages" aria-live="polite">{assistantMessages.map((message, index) => <p className={`assistant-message ${message.role}`} key={`${index}-${message.role}`}>{message.text}</p>)}{assistantBusy && <p className="assistant-message assistant">Thinking…</p>}</div><div className="assistant-examples" aria-label="Try an example">{['Add 2 kg tomatoes to pantry', 'Set rice expiry to 10 days', 'Change Monday breakfast to idli', 'Build shopping list', 'Edit budget to 5000', 'How to make poha'].map((example) => <button key={example} type="button" onClick={() => setAssistantInput(example)}>{example}</button>)}</div><form className="assistant-form" onSubmit={runAssistantCommand}><input value={assistantInput} onChange={(event) => setAssistantInput(event.target.value)} placeholder="Ask about meals, pantry, budget…" aria-label="Ask MealMap assistant" /><button type="submit" disabled={assistantBusy || !assistantInput.trim()} aria-label="Send message">➤</button></form></section>}
      {selectedMeal && selectedCurrentMeal && <div className="modal-backdrop" onClick={() => setSelectedMeal(null)}><section className="meal-picker recipe-dialog" role="dialog" aria-modal="true" aria-labelledby="meal-picker-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setSelectedMeal(null)}>×</button><div className="section-kicker">{selectedMeal.type.toUpperCase()} · {plannedMeals[selectedMeal.dayIndex]?.day}</div><h2 id="meal-picker-title">{selectedCurrentMeal[0]}</h2><p>Review the recipe, adjust it for your kitchen, or choose another dish.</p>
        <form className="recipe-editor" onSubmit={saveRecipe}><label>Ingredients <small>one per line</small><textarea value={recipeDraft.ingredients} onChange={(event) => setRecipeDraft({ ...recipeDraft, ingredients: event.target.value })} placeholder={'1 cup dal\n1 tomato\n½ tsp cumin'} rows="5" /></label><label>Method <small>one step per line</small><textarea value={recipeDraft.steps} onChange={(event) => setRecipeDraft({ ...recipeDraft, steps: event.target.value })} placeholder={'Prepare the ingredients.\nCook until tender and season to taste.'} rows="5" /></label><div className="recipe-options"><label>Minutes<input type="number" min="5" max="240" value={recipeDraft.time} onChange={(event) => setRecipeDraft({ ...recipeDraft, time: event.target.value })} /></label><label>Food type<select value={recipeDraft.diet} onChange={(event) => setRecipeDraft({ ...recipeDraft, diet: event.target.value })}><option value="vegan">Vegan</option><option value="vegetarian">Vegetarian</option><option value="egg">Contains egg</option><option value="meat">Meat or fish</option></select></label></div><div className="recipe-actions"><button className="save-profile-button" type="submit">Save recipe changes</button><button className="cooked-button" type="button" onClick={markMealCooked}>✓ I cooked this</button></div></form>
        <div className="history-note">Suggestion history: {mealHistory.filter((entry) => Date.now() - new Date(entry.cookedAt).getTime() <= 60 * 86400000).length} meals cooked in the last 60 days. Logging meals helps MealMap learn your routine.</div><h3 className="suggestions-title">Swap this meal</h3><label className="cuisine-picker-label">CUISINE<select value={cuisineFilter} onChange={(event) => { setCuisineFilter(event.target.value); localStorage.setItem('mealmap-cuisine-filter', JSON.stringify(event.target.value)); }}>{cuisineOptions.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}</select></label><div className="meal-picker-list">{selectedIdeas.map((idea) => <button key={idea.meal[0]} onClick={() => updateMeal(selectedMeal.dayIndex, selectedMeal.type, idea.meal)}><span>{idea.meal[1]}</span><strong>{idea.meal[0]}</strong><small>{idea.cuisine} · {idea.meal[2]}</small></button>)}{!selectedIdeas.length && <div className="empty-state">No dishes match this day, cuisine, and food preference. Choose another cuisine or adjust the no-meat days in your profile.</div>}</div><form className="custom-meal-form custom-meal-inline" onSubmit={addCustomMeal}><input value={customMealName} onChange={(event) => setCustomMealName(event.target.value)} placeholder="Add your own meal" aria-label="Your meal name" /><input type="number" min="5" max="240" value={customMealTime} onChange={(event) => setCustomMealTime(event.target.value)} aria-label="Cooking time in minutes" /><button type="submit">Use my meal</button></form>{mealAutofill.length > 0 && <div className="meal-autofill" role="listbox" aria-label="Meal recommendations">{mealAutofill.map((idea) => <button type="button" key={idea.meal[0]} onClick={() => { setCustomMealName(idea.meal[0]); setCustomMealTime(String(Number.parseInt(idea.meal[2], 10) || 30)); }}><span>{idea.meal[1]}</span><strong>{idea.meal[0]}</strong><small>{idea.cuisine} · {idea.meal[2]}</small></button>)}</div>}{<button className="remove-meal-button" onClick={removeMeal}>Remove this meal from plan</button>}</section></div>}
      {pendingSuggestion && suggestionOptions[suggestionIndex] && <div className="modal-backdrop" onClick={() => setPendingSuggestion(null)}><section className="meal-picker suggestion-dialog" role="dialog" aria-modal="true" aria-labelledby="suggestion-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close suggestion" onClick={() => setPendingSuggestion(null)}>×</button><div className="section-kicker">PERSONALIZED PICK · {pendingSuggestion.dayName}</div><div className="suggestion-hero"><span>{suggestionOptions[suggestionIndex].meal[1]}</span><div><h2 id="suggestion-title">{suggestionOptions[suggestionIndex].meal[0]}</h2><p>{suggestionOptions[suggestionIndex].cuisine} · {suggestionOptions[suggestionIndex].meal[2]}</p></div></div><p className="suggestion-explanation">{suggestionOptions[suggestionIndex].reason || 'Ranked on your device by pantry match and cooking history.'}</p><div className="suggestion-signals"><span>{suggestionOptions[suggestionIndex].pantryMatches} pantry matches</span><span>{pendingSuggestion.trainedCount} meals used for learning</span>{suggestionOptions[suggestionIndex].historyMatches > 0 && <span>Similar meal cooked before</span>}</div><div className="suggestion-actions"><button className="suggest-button" onClick={() => setSuggestionIndex((index) => (index + 1) % suggestionOptions.length)}>Try another idea ↻</button><button className="primary-button" onClick={applySuggestion}>Add to {pendingSuggestion.dayName} dinner</button></div><small className="model-note">{suggestionOptions[suggestionIndex].reason ? 'Written by AI, so check it against your pantry.' : 'AI was not used for this suggestion.'}</small></section></div>}
      {draftPlan && <div className="modal-backdrop" onClick={() => setDraftPlan(null)}><section className="meal-picker" role="dialog" aria-modal="true" aria-labelledby="plan-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setDraftPlan(null)}>×</button><h2 id="plan-title">Plan from your pantry</h2><ul>{draftPlan.map((pick) => <li key={pick.day + pick.type}><strong>{pick.day} {pick.type}: {pick.meal[0]}</strong><br /><small>Uses {pick.uses.join(', ')}</small></li>)}</ul><button className="primary-button" onClick={applyPlan}>Add to my plan</button></section></div>}
      {budgetOpen && <div className="modal-backdrop" onClick={() => setBudgetOpen(false)}><section className="meal-picker budget-dialog" role="dialog" aria-modal="true" aria-labelledby="budget-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setBudgetOpen(false)}>×</button><div className="section-kicker">WEEKLY SPENDING</div><h2 id="budget-title">Set grocery budget</h2><p>MealMap will compare this week’s estimate with your target.</p><form className="budget-form" onSubmit={saveBudget}><label>Weekly budget (₹)<input autoFocus type="number" min="0" step="100" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} /></label><button className="save-profile-button" type="submit">Save budget</button></form></section></div>}
      {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><section className="meal-picker profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setProfileOpen(false)}>×</button><div className="section-kicker">YOUR KITCHEN</div><h2 id="profile-title">Edit profile</h2><p>Personalize your MealMap planner.</p><form className="profile-form" onSubmit={saveProfile}><label>Your name<input value={profileDraft.name} onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} /></label><label>Kitchen name<input value={profileDraft.kitchen} onChange={(event) => setProfileDraft({ ...profileDraft, kitchen: event.target.value })} /></label><label>Food preference<select value={profileDraft.diet} onChange={(event) => setProfileDraft({ ...profileDraft, diet: event.target.value })}><option>Vegetarian</option><option>Vegan</option><option>Eggetarian</option><option>Non-vegetarian</option></select></label><label>Favorite cuisine<select value={profileDraft.cuisine || 'All cuisines'} onChange={(event) => setProfileDraft({ ...profileDraft, cuisine: event.target.value })}>{cuisineOptions.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}</select></label><fieldset className="no-meat-days"><legend>No-meat days</legend><p>Meal suggestions will avoid meat and fish on these days.</p><div>{['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day) => <label key={day}><input type="checkbox" checked={(profileDraft.noMeatDays || []).includes(day)} onChange={(event) => { const days = profileDraft.noMeatDays || []; setProfileDraft({ ...profileDraft, noMeatDays: event.target.checked ? [...days, day] : days.filter((item) => item !== day) }); }} />{day}</label>)}</div></fieldset><button className="save-profile-button" type="submit">Save profile</button></form>{!localStorage.getItem('token') && <p className="community-signin">Sign in to add your cooked meals to shared community trends. <a href="/login">Sign in</a></p>}</section></div>}
    </div>
  );
}
