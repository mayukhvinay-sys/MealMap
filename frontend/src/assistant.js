const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const stem = (text = '') => text.toLowerCase().split(/[^a-z]+/).filter(Boolean).map((w) => w.replace(/oes$/, 'o').replace(/([^s])s$/, '$1'));
const filler = new Set(['how', 'to', 'do', 'i', 'make', 'cook', 'recipe', 'for', 'with', 'using', 'other', 'more', 'any', 'show', 'me', 'dish', 'dishe', 'some', 'a', 'an', 'the', 'can', 'you', 'give', 'please', 'related', 'about', 'different', 'one', 'another', 'find', 'list']);
const vectorize = (text = '') => {
  const clean = `  ${text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ')}  `.replace(/\s+/g, ' ');
  const vector = new Map();
  for (let i = 0; i < clean.length - 2; i += 1) {
    const gram = clean.slice(i, i + 3);
    vector.set(gram, (vector.get(gram) || 0) + 1);
  }
  return vector;
};
const cosine = (a, b) => {
  let dot = 0; let aa = 0; let bb = 0;
  a.forEach((value, key) => { dot += value * (b.get(key) || 0); aa += value * value; });
  b.forEach((value) => { bb += value * value; });
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
};
const editDistance = (a, b) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
};
const wordBank = new Set('add put bought buy got purchased include stock remove delete use ate used up take off cross out pantry fridge refrigerator freezer kitchen inventory shopping grocery groceries list buylist meal meals dinner lunch breakfast suggest recommend idea ideas cook cooking make recipe recipes dish dishes expiry expire expiration days week today tomorrow plan week sambar besan paneer tomato tomatoes onion onions potato potatoes rice dal lentils poha upma egg eggs chicken fish spinach spices piece pieces'.split(' '));
export function correctCommonTypos(text, recipes = [], pantry = []) {
  const vocab = new Set(wordBank);
  pantry.forEach((item) => stem(item.name).forEach((w) => vocab.add(w)));
  recipes.forEach((recipe) => stem(`${recipe.meal[0]} ${recipe.ingredients.join(' ')}`).forEach((w) => vocab.add(w)));
  let normalized = text.trim().replace(/^(?:please\s+|can you\s+|could you\s+|would you\s+|hey\s+|hi\s+|just\s+)+/i, '').replace(/[’]/g, "'");
  const listVerbs = '(?:build|make|create|generate|refresh|update|prepare|put together|compile|draft|show me|give me|start|do)';
  const listObjects = '(?:(?:a|the|my)\\s+)?(?:(?:shopping|grocery|buying|groceries)\\s+)?list';
  if (new RegExp(`^${listVerbs}\\s+(?:me\\s+)?${listObjects}[!.? ]*$`, 'i').test(normalized)) return 'build list';
  if (/^(?:what should i (?:cook|make|eat)|what can i (?:cook|make|eat)|give me (?:a )?(?:meal )?(?:idea|suggestion)|pick (?:a )?meal|choose (?:a )?meal|recommend (?:a )?meal|suggest (?:a )?meal|meal idea|dinner idea)[!.? ]*$/i.test(normalized)) return 'suggest meal';
  normalized = normalized.replace(/\b(?:grocerie|groccery|grossery)\b/gi, 'grocery').replace(/\b(?:pantrie|pantryy)\b/gi, 'pantry').replace(/\b(?:recipie|recipies|receipe|recepies)\b/gi, 'recipe').replace(/\bpice\b/gi, 'piece').replace(/\btomatos\b/gi, 'tomatoes').replace(/\bpannerr?\b/gi, 'paneer').replace(/\bsabmar\b/gi, 'sambar');
  return normalized.replace(/[a-z]+/gi, (word) => {
    const lower = word.toLowerCase();
    if (vocab.has(lower) || lower.length < 4 || /^\d+$/.test(lower)) return word;
    let best = lower; let score = Infinity;
    vocab.forEach((candidate) => {
      if (Math.abs(candidate.length - lower.length) > 2) return;
      const distance = editDistance(lower, candidate);
      if (distance < score) { score = distance; best = candidate; }
    });
    const max = lower.length >= 6 ? 2 : 1;
    return score <= max ? (word[0] === word[0].toUpperCase() ? best[0].toUpperCase() + best.slice(1) : best) : word;
  });
}
// Small local vector index over recipe names and ingredients; all matching stays on-device.
const findRecipeMatches = (query, recipes) => {
  const needle = vectorize(query);
  return recipes.map((recipe) => ({ recipe, score: cosine(needle, vectorize(`${recipe.meal[0]} ${recipe.ingredients.join(' ')}`)) }))
    .filter((entry) => entry.score >= 0.14).sort((a, b) => b.score - a.score).map((entry) => entry.recipe);
};

// Offline answers, used when the AI cannot be reached. memory keeps the last topic for "other recipes".
export function localAnswer(command, recipes, memory = {}) {
  const text = command.trim().toLowerCase().replace(/[?!.]+$/, '');
  const say = (reply, actions = []) => ({ reply, actions });
  if (/^(hi|hello|hey)\d*$/.test(text)) return say('Hi! Ask me for a recipe, or tell me what to add to your pantry.');
  if (/^(ok|okay|thanks|thank you|cool|great)$/.test(text)) return say('You’re welcome.');
  const sum = text.match(/^(-?\d+(?:\.\d+)?)\s*([+*/-])\s*(-?\d+(?:\.\d+)?)$/);
  if (sum) {
    const [a, b] = [Number(sum[1]), Number(sum[3])];
    const result = { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[sum[2]];
    return say(Number.isFinite(result) ? `That’s ${result}.` : 'I can’t divide by zero.');
  }
  if (/^((build|make|create|generate|refresh|update|prepare|compile|draft|put together|show me|give me|start|do)( me)?( a| the| my)? )?((shopping|grocery|buying|groceries|buy) )?list$/.test(text)) return say('I added the missing ingredients to your shopping list.', [{ type: 'build_list' }]);
  const budget = text.match(/^(?:set|change|edit|update|make)\s+(?:my\s+)?(?:weekly\s+)?budget\s+(?:to|at|as)\s*(?:₹|rs\.?\s*)?([\d,]+)$/i) || text.match(/^(?:budget)\s*(?:to|at|=)\s*(?:₹|rs\.?\s*)?([\d,]+)$/i);
  if (budget) { const amount = Number(budget[1].replace(/,/g, '')); return say(`Set your weekly grocery budget to ₹${amount.toLocaleString('en-IN')}.`, [{ type: 'set_budget', amount }]); }
  if (/^(different|differ\w*|another|anothr|other)( one| recipe| dish)?$/.test(text) && memory.topic?.length) {
    const matches = recipes.filter((r) => memory.topic.some((w) => stem(`${r.meal[0]} ${r.ingredients.join(' ')}`).includes(w)) && !memory.lastRecipe?.includes(r.meal[0]));
    const next = matches[0];
    if (next) { memory.lastRecipe = [next.meal[0]]; return say(`${next.meal[0]} (${next.meal[2]})\n\nIngredients: ${next.ingredients.join(', ')}\n\n${next.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`); }
    return say('I don’t have another matching recipe yet. Ask for a different ingredient or dish.');
  }
  const avoid = text.match(/^(?:no|without|not|avoid|skip)\s+(.+?)(?:\s+(?:please|thanks))?$/);
  if (avoid) {
    const excluded = avoid[1].trim();
    const alternatives = recipes.filter((recipe) => !`${recipe.meal[0]} ${recipe.ingredients.join(' ')}`.toLowerCase().includes(excluded));
    const choice = alternatives.find((recipe) => recipe.diet === 'vegetarian' || recipe.diet === 'vegan') || alternatives[0];
    if (choice) {
      memory.topic = stem(choice.meal[0]); memory.lastRecipe = [choice.meal[0]];
      return say(`No ${excluded} — try ${choice.meal[0]} instead (${choice.meal[2]}).\n\nIngredients: ${choice.ingredients.join(', ')}\n\n${choice.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`);
    }
  }
  const correction = text.match(/^(?:change|correct|fix|replace)\s+(.+?)\s+to\s+(.+?)$/);
  if (correction && memory.lastPantryItem) {
    const replacement = correction[2].trim();
    const amount = `${memory.lastPantryAmount || ''} ${replacement}`.trim();
    return say(`Corrected the quantity to ${amount} for ${memory.lastPantryItem}.`, [{ type: 'add_pantry', name: memory.lastPantryItem, amount, days: memory.lastPantryDays || 7 }]);
  }
  const add = text.match(/^(?:add|put|bought|buy|got|include|stock|picked up)\s+([\d.]+\s*(?:kg|g|ml|l|litres?|packs?|pieces?|piece|bunch(?:es)?)?\b)?\s*(.+?)\s+(?:to|in|into|on)\s+(?:my\s+)?(pantry|fridge|shopping list|grocery list|list)$/);
  if (add) {
    const amount = add[1]?.trim() || '1 item';
    if (add[3] === 'pantry') { memory.lastPantryItem = add[2]; memory.lastPantryAmount = amount.match(/[\d.]+/)?.[0] || ''; memory.lastPantryDays = 7; }
    return say(`Added ${amount} ${add[2]} to your ${add[3]}.`, [{ type: add[3] === 'pantry' ? 'add_pantry' : 'add_grocery', name: add[2], amount }]);
  }
  const remove = text.match(/^(?:remove|delete|use up|take off|cross out)\s+(.+?)\s+from\s+(?:my\s+)?(pantry|fridge|shopping list|grocery list|list)$/);
  if (remove) return remove[2] === 'pantry' || remove[2] === 'fridge'
    ? say(`Removed ${remove[1]} from your pantry.`, [{ type: 'remove_pantry', name: remove[1] }])
    : say(`Removed ${remove[1]} from your shopping list.`, [{ type: 'remove_grocery', name: remove[1] }]);
  if (/suggest|recommend|what (can|should) i (cook|make|eat)|meal idea|give me (an? )?(idea|suggestion)|pick (a )?meal|choose (a )?meal|what'?s for (dinner|lunch)|dinner idea|lunch idea/.test(text)) return say('Here is a suggestion for you.', [{ type: 'suggest' }]);

  if (/recip|dish|how (do i |to )?(make|cook)|^(make|cook)\s/.test(text)) {
    const more = /\b(other|more|different|another)\b/.test(text);
    let topic = stem(text).filter((w) => !filler.has(w) && !['recipie', 'recipies', 'recipe'].includes(w));
    if (!topic.length && more) topic = memory.topic || [];
    const phrase = topic.join(' ');
    const matches = topic.length
      ? recipes.filter((r) => topic.every((w) => stem(`${r.meal[0]} ${r.ingredients.join(' ')}`).includes(w)))
      : recipes;
    const fuzzyRaw = topic.length && !matches.length ? findRecipeMatches(phrase, recipes) : matches;
    const fuzzy = [...new Map(fuzzyRaw.map((recipe) => [recipe.meal[0].toLowerCase(), recipe])).values()];
    const exact = matches.find((r) => stem(r.meal[0]).join(' ') === topic.join(' ')) || (topic.length && matches.length === 1 ? matches[0] : undefined);
    memory.topic = topic;
    if (exact && !more) { memory.lastRecipe = [exact.meal[0]]; return say(`${exact.meal[0]} (${exact.meal[2]})\n\nIngredients: ${exact.ingredients.join(', ')}\n\n${exact.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`); }
    if (!fuzzy.length) return say(`I couldn’t find a recipe matching “${phrase}”. Try the dish name or a main ingredient.`);
    const seen = memory.seen || (memory.seen = new Set());
    const fresh = fuzzy.filter((r) => !seen.has(r.meal[0]));
    const list = [...new Map((more && fresh.length ? fresh : fuzzy).map((recipe) => [recipe.meal[0].toLowerCase(), recipe])).values()].slice(0, 6);
    if (more && list.length === 1) { const r = list[0]; memory.lastRecipe = [r.meal[0]]; return say(`${r.meal[0]} (${r.meal[2]})\n\nIngredients: ${r.ingredients.join(', ')}\n\n${r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`); }
    if (list.length) memory.lastRecipe = [list[0].meal[0]];
    list.forEach((r) => seen.add(r.meal[0]));
    return say(`${list.map((r) => `• ${r.meal[0]} (${r.meal[2]})`).join('\n')}\n\nAsk “how to make” followed by a dish name.`);
  }
  if (text.includes('?') || /\b(and|with)\b/.test(text)) {
    const terms = stem(text).filter((w) => !filler.has(w) && !['and', 'or'].includes(w));
    if (terms.length) {
      const matches = recipes.filter((r) => terms.some((term) => stem(`${r.meal[0]} ${r.ingredients.join(' ')}`).includes(term)));
      if (matches.length) return say(`I don’t see an exact recipe with all of those ingredients, but these may help:\n${matches.slice(0, 6).map((r) => `• ${r.meal[0]} (${r.meal[2]})`).join('\n')}\n\nAsk “how to make [dish]” for the steps.`);
    }
  }
  const dishQuery = text.replace(/^(how to|how do i|make|cook)\s+/, '').replace(/\b(mke|maek)\b/g, '').trim();
  if (dishQuery && dishQuery.split(/\s+/).length <= 6 && !/^(hi|hello|hey|yo|sup|wassup|ok|okay|thanks)$/.test(dishQuery)) {
    const matches = findRecipeMatches(dishQuery, recipes);
    if (matches.length) {
      const recipe = matches[0];
      memory.topic = stem(dishQuery).filter((word) => !filler.has(word));
      memory.lastRecipe = [recipe.meal[0]];
      return say(`${recipe.meal[0]} (${recipe.meal[2]})\n\nIngredients: ${recipe.ingredients.join(', ')}\n\n${recipe.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}`);
    }
  }
  return say('I can find recipes, update your pantry or shopping list, and suggest meals.');
}

export async function askAssistant(command, { history, pantry, groceries, diet, recipes, memory }) {
  try {
    const response = await fetch(`${API}/assistant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        message: command, history: history.slice(-8), diet,
        pantry: pantry.map(({ name, amount, expiresAt }) => ({ name, amount, expiresAt })),
        groceries: groceries.map((g) => g.name),
        recipes: recipes.map((r) => r.meal[0]),
      }),
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    return { reply: data.reply, actions: data.actions || [] };
  } catch {
    const answer = localAnswer(command, recipes, memory);
    return { ...answer, reply: `${answer.reply}\n\n(Offline mode)` };
  }
}
