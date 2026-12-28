import React, { useEffect, useMemo, useState } from 'react';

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
  ['Korean beef bowls', '🥩', '25 min', 'Korean', 'meat', ['Beef', 'Rice', 'Soy sauce', 'Garlic', 'Sesame'], ['Cook minced beef with garlic until browned.', 'Add soy sauce and a little sugar; reduce until glossy.', 'Serve over rice with sesame and sliced cucumber.']],
  ['Falafel wraps', '🧆', '35 min', 'Mediterranean', 'vegan', ['Chickpeas', 'Parsley', 'Cumin', 'Pita', 'Tahini'], ['Mash chickpeas with parsley, cumin and garlic.', 'Shape and pan fry or bake until crisp.', 'Wrap in pita with tahini and vegetables.']],
  ['Greek salad', '🥗', '15 min', 'Mediterranean', 'vegetarian', ['Cucumber', 'Tomato', 'Olives', 'Feta', 'Olive oil'], ['Chop cucumber and tomato into bite sized pieces.', 'Toss with olives and olive oil.', 'Top with feta, oregano and black pepper.']],
  ['Chickpea shawarma bowl', '🥙', '30 min', 'Mediterranean', 'vegan', ['Chickpeas', 'Rice', 'Cucumber', 'Paprika', 'Tahini'], ['Season chickpeas with paprika and roast or pan fry.', 'Prepare rice and chop cucumber.', 'Serve together with a lemon tahini drizzle.']],
  ['Lemon herb fish', '🐟', '25 min', 'Mediterranean', 'meat', ['Fish fillet', 'Lemon', 'Garlic', 'Parsley', 'Potatoes'], ['Season fish with lemon, garlic, parsley, salt and pepper.', 'Pan sear or bake until it flakes easily.', 'Serve with roasted potatoes and extra lemon.']],
];
const extraMealIdeas = extraRecipes.map(([name, emoji, time, cuisine, diet, ingredients, steps]) => ({ meal: [name, emoji, time], cuisine, diet, ingredients, steps }));
const allMealIdeas = [...mealIdeas.map((idea) => ({ cuisine: 'Indian', ...idea })), ...extraMealIdeas];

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

export default function Home() {
  const [pantry, setPantry] = useState(() => {
    const saved = readList('mealmap-pantry', initialPantry);
    const replacements = { Avocados: initialPantry[0], 'Baby spinach': initialPantry[1], 'Chicken breast': initialPantry[2], 'Greek yogurt': initialPantry[3], 'Cherry tomatoes': initialPantry[4] };
    return uniqueByName(Array.isArray(saved) ? saved.map((item) => replacements[item.name] || item) : initialPantry);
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
  const [profile, setProfile] = useState(() => readList('mealmap-profile', { name: 'Sarah Chen', kitchen: 'My kitchen', diet: 'Vegetarian', cuisine: 'All cuisines', noMeatDays: [] }));
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState(profile);
  const [cuisineFilter, setCuisineFilter] = useState(() => readList('mealmap-cuisine-filter', profile.cuisine || 'All cuisines'));
  const [activeSection, setActiveSection] = useState('overview');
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
  const [toastTimer, setToastTimer] = useState(null);
  const checked = groceries.filter((item) => item.checked).length;
  const filteredPantry = useMemo(() => pantry.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())), [pantry, search]);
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
  const showNotice = (message) => { setNotice(message); if (toastTimer) window.clearTimeout(toastTimer); setToastTimer(window.setTimeout(() => setNotice(''), 3500)); };
  const persistPantry = (items) => { const unique = uniqueByName(items); setPantry(unique); localStorage.setItem('mealmap-pantry', JSON.stringify(unique)); };
  const persistGroceries = (items) => { const unique = uniqueByName(items); setGroceries(unique); localStorage.setItem('mealmap-groceries', JSON.stringify(unique)); };
  const persistMeals = (items) => { setPlannedMeals(items); localStorage.setItem('mealmap-meals', JSON.stringify(items)); };
  const addToGroceries = (name, amount = '1 item', category = 'Pantry') => {
    const cleanName = displayName(name);
    const existing = groceries.find((item) => normalizedName(item.name) === normalizedName(cleanName));
    const updated = existing ? groceries.map((item) => normalizedName(item.name) === normalizedName(cleanName) ? { ...item, name: displayName(item.name), checked: false } : item) : [...groceries, { name: cleanName, amount, category, checked: false }];
    persistGroceries(updated);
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
    if (existing) {
      persistPantry(pantry.map((entry) => entry.name === existing.name ? { ...entry, amount: item.amount, expiresAt: entry.expiresAt || dateAfterDays(7), days: remainingDays(entry) } : entry));
    } else {
      persistPantry([{ name: item.name, amount: item.amount, category: item.category, expiresAt: dateAfterDays(7), days: 7, color: 'lavender', icon: '🫙' }, ...pantry]);
    }
    showNotice(`${item.name} added to your pantry. Edit its expiry date to match the package.`);
  };
  const saveBudget = (event) => {
    event.preventDefault();
    const amount = Number(budgetDraft);
    if (!Number.isFinite(amount) || amount < 0) return;
    setWeeklyBudget(amount); localStorage.setItem('mealmap-budget', JSON.stringify(amount)); setBudgetOpen(false);
    showNotice(`Weekly grocery budget set to ${money(amount)}.`);
  };

  const generateGroceries = () => {
    const plannedNames = plannedMeals.flatMap((day) => mealTypes.flatMap((type) => day[type] ? day[type][0].toLowerCase() : []));
    const needed = pantry.filter((item) => !plannedNames.some((meal) => meal.includes(item.name.toLowerCase())));
    const updated = [...groceries.map((item) => ({ ...item, checked: false }))];
    needed.slice(0, 3).forEach((item) => { if (!updated.some((row) => row.name.toLowerCase() === item.name.toLowerCase())) updated.push({ name: item.name, amount: item.amount, category: item.category, checked: false }); });
    persistGroceries(updated);
    showNotice(`Shopping list refreshed with ${updated.length} items. Check off what you already have.`);
  };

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
  const suggestMeal = () => {
    const cutoff = Date.now() - 60 * 24 * 60 * 60 * 1000;
    const recentHistory = mealHistory.filter((entry) => new Date(entry.cookedAt).getTime() >= cutoff);
    const todayIndex = (new Date().getDay() + 6) % 7;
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
    setSuggestionOptions(ranked);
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
  const removePantryItem = (name) => { persistPantry(pantry.filter((item) => normalizedName(item.name) !== normalizedName(name))); showNotice(`${name} removed from your pantry.`); };
  const removeMeal = () => {
    if (!selectedMeal) return;
    const currentName = plannedMeals[selectedMeal.dayIndex]?.[selectedMeal.type]?.[0];
    persistMeals(plannedMeals.map((day, index) => index === selectedMeal.dayIndex ? { ...day, [selectedMeal.type]: null } : day));
    setSelectedMeal(null);
    showNotice(`${currentName || 'Meal'} removed from your plan.`);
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
          {notificationsOpen && <div className="notification-popover"><strong>Kitchen reminders</strong><p>{pantry.filter((item) => item.days <= 2).length ? `${pantry.filter((item) => item.days <= 2).length} pantry items expire soon.` : 'Nothing is expiring soon.'}</p><button onClick={() => { setNotificationsOpen(false); document.getElementById('pantry')?.scrollIntoView({ behavior: 'smooth' }); }}>Review pantry →</button></div>}
        </header>
        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="sparkle">✳</span> YOUR WEEK, AT A GLANCE</div><h1>A fresh week starts here<span className="heading-period">.</span></h1><p className="welcome-copy">A little planning goes a long way. Here’s what’s cooking.</p></div><button className="primary-button" onClick={generateGroceries}><span>↗</span> Build my shopping list</button></section>

          {notice && <div className="notice-banner">✓ &nbsp;{notice}</div>}

          <section className="stats-grid" aria-label="Weekly summary" id="impact">
            <article className="stat-card"><div className="stat-label">PLANNED THIS WEEK <span className="stat-icon lavender-icon">▦</span></div><div className="stat-value">{plannedCount} <small>/ 21 meals</small></div><div className="progress-track"><span style={{ width: `${Math.min(100, plannedCount / 21 * 100)}%` }} /></div><div className="stat-foot">{Math.max(0, 21 - plannedCount)} spots left to fill</div></article>
            <article className="stat-card"><div className="stat-label">GROCERY ESTIMATE <button className="budget-edit" onClick={() => { setBudgetDraft(String(weeklyBudget)); setBudgetOpen(true); }}>Edit budget</button><span className="stat-icon peach-icon">₹</span></div><div className="stat-value">{money(groceries.length * 120 + 200)}<small> <span className="budget-copy">of {money(weeklyBudget)} budget</span></small></div><div className="progress-track budget-track"><span style={{ width: `${Math.min(100, (groceries.length * 120 + 200) / Math.max(1, weeklyBudget) * 100)}%` }} /></div><div className="stat-foot">{money(Math.max(0, weeklyBudget - groceries.length * 120 - 200))} left in your weekly budget</div></article>
            <article className="stat-card waste-card"><div className="stat-label">FOOD SAVED <span className="stat-icon green-icon">✳</span></div><div className="stat-value">{pantry.filter((item) => item.days <= 2).length} <small>ingredients to use soon</small></div><div className="stat-foot waste-foot"><span>↗</span> Your plan is making a difference</div></article>
          </section>

          <div className="dashboard-columns">
            <section className="panel meal-panel" id="week"><div className="panel-heading"><div><div className="section-kicker">MAKE ROOM FOR GOOD</div><h2>Your meal plan</h2></div><div className="week-controls"><button className="arrow-button" aria-label="Previous week" onClick={() => setWeekStart((date) => shiftWeek(date, -1))}>‹</button><span>{weekLabel(weekStart)}</span><button className="arrow-button" aria-label="Next week" onClick={() => setWeekStart((date) => shiftWeek(date, 1))}>›</button><button className="text-button" onClick={() => setActiveTab('Week')}>Full plan <span>↗</span></button></div></div>
              <div className="meal-tabs">{['Week', 'Recipes', 'Favorites'].map((tab) => <button key={tab} className={activeTab === tab ? 'meal-tab selected' : 'meal-tab'} onClick={() => setActiveTab(tab)}>{tab}{tab === 'Favorites' && favorites.length > 0 ? ` (${favorites.length})` : ''}</button>)}</div>
              {activeTab === 'Recipes' && <div className="recipe-ideas"><div className="recipe-catalog-heading"><strong>Explore recipes</strong><label>CUISINE<select value={cuisineFilter} onChange={(event) => { setCuisineFilter(event.target.value); localStorage.setItem('mealmap-cuisine-filter', JSON.stringify(event.target.value)); }} aria-label="Filter recipes by cuisine">{cuisineOptions.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}</select></label></div><section className="popular-strip"><div><strong>Popular this week</strong><small>Shared cooked meals from MealMap users</small></div>{communityPopular.length ? <div className="popular-cards">{communityPopular.slice(0, 4).map((item, index) => { const recipe = allMealIdeas.find((idea) => idea.meal[0] === item.name); return <button key={item.name} onClick={() => updateMeal(0, 'dinner', recipe?.meal || [item.name, '🍲', '30 min'])}><b>#{index + 1}</b><span>{recipe?.meal[1] || '🍲'}</span><strong>{item.name}</strong><small>{item.count} cooks this week · ＋ Add</small></button>; })}</div> : <p className="popular-empty">No shared picks yet. Sign in and log a cooked meal to contribute; community trends appear when the backend is running.</p>}</section><div className="recipe-catalog-grid">{browsableIdeas.map((idea) => <button key={idea.meal[0]} onClick={() => updateMeal(0, 'dinner', idea.meal)}><span>{idea.meal[1]}</span><strong>{idea.meal[0]}</strong><small>{idea.cuisine} · {idea.meal[2]}</small><b>＋ Add to Monday dinner</b></button>)}</div><small>Recipe choices follow your food preference and Monday’s no-meat setting.</small></div>}
              {activeTab === 'Favorites' && favorites.length === 0 && <div className="empty-state">Save a meal with the ☆ on any meal card. Your favorites will show here.</div>}
              <div className="week-grid">{visibleMeals.map((day, dayIndex) => <article className={day.day === new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(new Date()).slice(0, 3).toUpperCase() ? 'day-column today-column' : 'day-column'} key={day.day}><div className="day-heading"><span>{day.day}</span><strong>{dateNumber(weekStart, dayIndex)}</strong></div>{mealTypes.map((type, index) => { const meal = day[type]; return <button className={`meal-card ${!meal ? 'empty-meal' : ''}`} key={`${day.day}-${type}`} onClick={() => setSelectedMeal({ dayIndex, type })}><span className="meal-type">{['BREAKFAST', 'LUNCH', 'DINNER'][index]}</span>{meal ? <><span className="meal-emoji">{meal[1]}</span><strong>{meal[0]}</strong><span className="meal-time">◷ &nbsp;{meal[2]}</span><span className="favorite-star" role="button" tabIndex={0} aria-label={favorites.includes(meal[0]) ? 'Remove favorite' : 'Save favorite'} onClick={(event) => { event.stopPropagation(); toggleFavorite(meal[0]); }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.stopPropagation(); toggleFavorite(meal[0]); } }}>{favorites.includes(meal[0]) ? '★' : '☆'}</span></> : <span className="empty-slot">＋ Add meal</span>}</button>; })}</article>)}</div>
              <div className="meal-footer"><span><span className="footer-dot" /> {plannedCount} meals planned <span className="footer-separator">·</span> {Math.max(0, 15 - plannedCount)} open spots</span><button className="suggest-button" onClick={suggestMeal}>✦ &nbsp;Suggest a meal</button></div>
            </section>

            <section className="panel pantry-panel" id="pantry"><div className="panel-heading"><div><div className="section-kicker">WHAT YOU HAVE</div><h2>Pantry <span className="count-badge">{pantry.length}</span></h2></div><button className="add-button" onClick={() => setAdding((value) => !value)}>＋ Add item</button></div>
              <label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an ingredient..." /></label>
              {adding && <form className="add-item-form pantry-form" onSubmit={addPantryItem}><input autoFocus list="ingredient-recommendations" value={pantryDraft.name} onChange={(event) => setPantryDraft({ ...pantryDraft, name: event.target.value })} placeholder="Ingredient" aria-label="Ingredient name" /><datalist id="ingredient-recommendations">{[...new Set([...pantry.map((item) => item.name), ...allMealIdeas.flatMap((idea) => idea.ingredients)])].map((item) => <option key={item} value={item} />)}</datalist><input value={pantryDraft.amount} onChange={(event) => setPantryDraft({ ...pantryDraft, amount: event.target.value })} placeholder="Qty (e.g. 500 g)" aria-label="Quantity" /><label className="date-input-label">EXPIRY<input type="date" value={pantryDraft.expiresAt} onChange={(event) => setPantryDraft({ ...pantryDraft, expiresAt: event.target.value })} aria-label="Expiry date" /></label><button type="submit">Add bought item</button></form>}
              <div className="pantry-list">{filteredPantry.slice(0, showAll ? filteredPantry.length : 4).map((item) => editingPantry === item.name ? <form className="pantry-edit-row" key={item.name} onSubmit={savePantryEdit}><strong>{item.name}</strong><input aria-label="Quantity" value={pantryEditDraft.amount} onChange={(event) => setPantryEditDraft({ ...pantryEditDraft, amount: event.target.value })} /><label>Expiry<input type="date" value={pantryEditDraft.expiresAt} onChange={(event) => setPantryEditDraft({ ...pantryEditDraft, expiresAt: event.target.value })} /></label><button type="submit">Save</button><button type="button" onClick={() => setEditingPantry('')}>Cancel</button></form> : <div className="pantry-item" key={item.name}><div className={`ingredient-icon ${item.color}`}>{item.icon}</div><div className="ingredient-info"><strong>{item.name}</strong><span>{item.amount} <i>·</i> {item.category}</span></div><div className={remainingDays(item) <= 2 ? 'expiry urgent' : 'expiry'} title={item.expiresAt ? `Expires ${item.expiresAt}` : ''}><span>◷</span>{remainingDays(item) < 0 ? 'Expired' : remainingDays(item) === 0 ? 'Today' : remainingDays(item) === 1 ? 'Tomorrow' : `${remainingDays(item)} days`}</div><button className="pantry-edit" aria-label={`Edit ${item.name}`} title="Edit quantity and expiry" onClick={() => startPantryEdit(item)}>Edit</button><button className="pantry-more" aria-label={`Add ${item.name} to shopping list`} title="Add to shopping list" onClick={() => { addToGroceries(item.name, item.amount, item.category); showNotice(`${item.name} added to your shopping list.`); }}>🛒</button><button className="pantry-remove" aria-label={`Remove ${item.name}`} title="Remove from pantry" onClick={() => removePantryItem(item.name)}>×</button></div>)}</div>
              <div className="pantry-footer"><span><span className="expiry-dot" /> {pantry.filter((item) => item.days <= 2).length} items expiring soon</span><button onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show less' : 'View pantry'} <span>→</span></button></div>
            </section>
          </div>

          <section className="panel grocery-panel" id="groceries"><div className="panel-heading"><div><div className="section-kicker">READY WHEN YOU ARE</div><h2>This week’s shopping <span className="grocery-subtitle">· &nbsp;{checked} of {groceries.length} picked up</span></h2></div><div className="grocery-actions"><button className="view-list-button" onClick={() => persistGroceries(groceries.map((item) => ({ ...item, checked: true })))}>Mark all picked up <span>✓</span></button><button className="add-button" onClick={() => setAddingGrocery((value) => !value)}>＋ Add</button></div></div>
            <div className="grocery-progress"><span style={{ width: `${(checked / groceries.length) * 100}%` }} /></div>
            {addingGrocery && <form className="grocery-add-form" onSubmit={addGrocery}><input autoFocus value={groceryDraft} onChange={(event) => setGroceryDraft(event.target.value)} placeholder="Add an item to your list" aria-label="Grocery item" /><button type="submit">Add item</button></form>}
            {groceries.length ? <div className="grocery-items">{groceries.map((item) => <div className={item.checked ? 'grocery-item bought' : 'grocery-item'} key={item.name}><button className="grocery-check" aria-label={`${item.checked ? 'Uncheck' : 'Check'} ${item.name}`} onClick={() => toggleGrocery(item.name)}><span className="check-box">{item.checked ? '✓' : ''}</span></button><span className="grocery-name">{item.name}</span><span className="grocery-category">{item.category}</span><span className="grocery-amount">{item.amount}</span><button className="stock-grocery" onClick={() => storeBoughtItem(item)} title="Add bought item to pantry">Store in pantry</button><button className="remove-grocery" aria-label={`Remove ${item.name}`} onClick={() => persistGroceries(groceries.filter((row) => normalizedName(row.name) !== normalizedName(item.name)))}>×</button></div>)}</div> : <div className="empty-state">Your shopping list is empty. Add an item or build the list from your meal plan.</div>}
          </section>
          <footer className="page-footer"><span>Made with care for your kitchen <span>✳</span></span><span>Good food. Good planning. Less waste.</span></footer>
        </div>
      </main>
      {selectedMeal && selectedCurrentMeal && <div className="modal-backdrop" onClick={() => setSelectedMeal(null)}><section className="meal-picker recipe-dialog" role="dialog" aria-modal="true" aria-labelledby="meal-picker-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setSelectedMeal(null)}>×</button><div className="section-kicker">{selectedMeal.type.toUpperCase()} · {plannedMeals[selectedMeal.dayIndex]?.day}</div><h2 id="meal-picker-title">{selectedCurrentMeal[0]}</h2><p>Review the recipe, adjust it for your kitchen, or choose another dish.</p>
        <form className="recipe-editor" onSubmit={saveRecipe}><label>Ingredients <small>one per line</small><textarea value={recipeDraft.ingredients} onChange={(event) => setRecipeDraft({ ...recipeDraft, ingredients: event.target.value })} placeholder={'1 cup dal\n1 tomato\n½ tsp cumin'} rows="5" /></label><label>Method <small>one step per line</small><textarea value={recipeDraft.steps} onChange={(event) => setRecipeDraft({ ...recipeDraft, steps: event.target.value })} placeholder={'Prepare the ingredients.\nCook until tender and season to taste.'} rows="5" /></label><div className="recipe-options"><label>Minutes<input type="number" min="5" max="240" value={recipeDraft.time} onChange={(event) => setRecipeDraft({ ...recipeDraft, time: event.target.value })} /></label><label>Food type<select value={recipeDraft.diet} onChange={(event) => setRecipeDraft({ ...recipeDraft, diet: event.target.value })}><option value="vegan">Vegan</option><option value="vegetarian">Vegetarian</option><option value="egg">Contains egg</option><option value="meat">Meat or fish</option></select></label></div><div className="recipe-actions"><button className="save-profile-button" type="submit">Save recipe changes</button><button className="cooked-button" type="button" onClick={markMealCooked}>✓ I cooked this</button></div></form>
        <div className="history-note">Suggestion history: {mealHistory.filter((entry) => Date.now() - new Date(entry.cookedAt).getTime() <= 60 * 86400000).length} meals cooked in the last 60 days. Logging meals helps MealMap learn your routine.</div><h3 className="suggestions-title">Swap this meal</h3><label className="cuisine-picker-label">CUISINE<select value={cuisineFilter} onChange={(event) => { setCuisineFilter(event.target.value); localStorage.setItem('mealmap-cuisine-filter', JSON.stringify(event.target.value)); }}>{cuisineOptions.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}</select></label><div className="meal-picker-list">{selectedIdeas.map((idea) => <button key={idea.meal[0]} onClick={() => updateMeal(selectedMeal.dayIndex, selectedMeal.type, idea.meal)}><span>{idea.meal[1]}</span><strong>{idea.meal[0]}</strong><small>{idea.cuisine} · {idea.meal[2]}</small></button>)}{!selectedIdeas.length && <div className="empty-state">No dishes match this day, cuisine, and food preference. Choose another cuisine or adjust the no-meat days in your profile.</div>}</div><form className="custom-meal-form custom-meal-inline" onSubmit={addCustomMeal}><input value={customMealName} onChange={(event) => setCustomMealName(event.target.value)} placeholder="Add your own meal" aria-label="Your meal name" /><input type="number" min="5" max="240" value={customMealTime} onChange={(event) => setCustomMealTime(event.target.value)} aria-label="Cooking time in minutes" /><button type="submit">Use my meal</button></form>{mealAutofill.length > 0 && <div className="meal-autofill" role="listbox" aria-label="Meal recommendations">{mealAutofill.map((idea) => <button type="button" key={idea.meal[0]} onClick={() => { setCustomMealName(idea.meal[0]); setCustomMealTime(String(Number.parseInt(idea.meal[2], 10) || 30)); }}><span>{idea.meal[1]}</span><strong>{idea.meal[0]}</strong><small>{idea.cuisine} · {idea.meal[2]}</small></button>)}</div>}{<button className="remove-meal-button" onClick={removeMeal}>Remove this meal from plan</button>}</section></div>}
      {pendingSuggestion && suggestionOptions[suggestionIndex] && <div className="modal-backdrop" onClick={() => setPendingSuggestion(null)}><section className="meal-picker suggestion-dialog" role="dialog" aria-modal="true" aria-labelledby="suggestion-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close suggestion" onClick={() => setPendingSuggestion(null)}>×</button><div className="section-kicker">PERSONALIZED PICK · {pendingSuggestion.dayName}</div><div className="suggestion-hero"><span>{suggestionOptions[suggestionIndex].meal[1]}</span><div><h2 id="suggestion-title">{suggestionOptions[suggestionIndex].meal[0]}</h2><p>{suggestionOptions[suggestionIndex].cuisine} · {suggestionOptions[suggestionIndex].meal[2]}</p></div></div><p className="suggestion-explanation">Ranked by your pantry match, food preference, cuisine history, meals you’ve cooked, and this week’s community picks.</p><div className="suggestion-signals"><span>{suggestionOptions[suggestionIndex].pantryMatches} pantry matches</span><span>{pendingSuggestion.trainedCount} meals used for learning</span>{suggestionOptions[suggestionIndex].historyMatches > 0 && <span>Similar meal cooked before</span>}</div><div className="suggestion-actions"><button className="suggest-button" onClick={() => setSuggestionIndex((index) => (index + 1) % suggestionOptions.length)}>Try another idea ↻</button><button className="primary-button" onClick={applySuggestion}>Add to {pendingSuggestion.dayName} dinner</button></div><small className="model-note">MealMap’s on-device Bayesian recommender learns from your cooking history; community popularity is included when shared trends are available.</small></section></div>}
      {budgetOpen && <div className="modal-backdrop" onClick={() => setBudgetOpen(false)}><section className="meal-picker budget-dialog" role="dialog" aria-modal="true" aria-labelledby="budget-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setBudgetOpen(false)}>×</button><div className="section-kicker">WEEKLY SPENDING</div><h2 id="budget-title">Set grocery budget</h2><p>MealMap will compare this week’s estimate with your target.</p><form className="budget-form" onSubmit={saveBudget}><label>Weekly budget (₹)<input autoFocus type="number" min="0" step="100" value={budgetDraft} onChange={(event) => setBudgetDraft(event.target.value)} /></label><button className="save-profile-button" type="submit">Save budget</button></form></section></div>}
      {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><section className="meal-picker profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Close" onClick={() => setProfileOpen(false)}>×</button><div className="section-kicker">YOUR KITCHEN</div><h2 id="profile-title">Edit profile</h2><p>Personalize your MealMap planner.</p><form className="profile-form" onSubmit={saveProfile}><label>Your name<input value={profileDraft.name} onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} /></label><label>Kitchen name<input value={profileDraft.kitchen} onChange={(event) => setProfileDraft({ ...profileDraft, kitchen: event.target.value })} /></label><label>Food preference<select value={profileDraft.diet} onChange={(event) => setProfileDraft({ ...profileDraft, diet: event.target.value })}><option>Vegetarian</option><option>Vegan</option><option>Eggetarian</option><option>Non-vegetarian</option></select></label><label>Favorite cuisine<select value={profileDraft.cuisine || 'All cuisines'} onChange={(event) => setProfileDraft({ ...profileDraft, cuisine: event.target.value })}>{cuisineOptions.map((cuisine) => <option key={cuisine}>{cuisine}</option>)}</select></label><fieldset className="no-meat-days"><legend>No-meat days</legend><p>Meal suggestions will avoid meat and fish on these days.</p><div>{['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day) => <label key={day}><input type="checkbox" checked={(profileDraft.noMeatDays || []).includes(day)} onChange={(event) => { const days = profileDraft.noMeatDays || []; setProfileDraft({ ...profileDraft, noMeatDays: event.target.checked ? [...days, day] : days.filter((item) => item !== day) }); }} />{day}</label>)}</div></fieldset><button className="save-profile-button" type="submit">Save profile</button></form>{!localStorage.getItem('token') && <p className="community-signin">Sign in to add your cooked meals to shared community trends. <a href="/login">Sign in</a></p>}</section></div>}
    </div>
  );
}
