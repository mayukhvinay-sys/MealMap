import { correctCommonTypos, localAnswer } from './assistant';

const recipes = [
  { meal: ['Egg curry', '🥚', '30 min'], ingredients: ['eggs', 'tomatoes'], steps: ['Cook eggs.'], diet: 'egg' },
  { meal: ['Masala omelette', '🥚', '15 min'], ingredients: ['eggs', 'onion'], steps: ['Beat and cook.'], diet: 'egg' },
  { meal: ['Sambar with idli', '🥣', '40 min'], ingredients: ['idli', 'sambar'], steps: ['Steam idli.'], diet: 'vegan' },
];

describe('MealMap assistant language handling', () => {
  test('corrects common ingredient and recipe spelling mistakes', () => {
    expect(correctCommonTypos('add 2 pice tomatos to pantry', recipes)).toMatch(/add 2 piece tomatoes to pantry/i);
    expect(correctCommonTypos('recipie for pannerr', recipes)).toMatch(/recipe for paneer/i);
  });

  test('turns budget requests into saved budget actions', () => {
    expect(localAnswer('edit budget to 5000', recipes).actions).toEqual([{ type: 'set_budget', amount: 5000 }]);
  });

  test('understands shopping list requests', () => {
    expect(localAnswer('make me a grocery list', recipes).actions).toEqual([{ type: 'build_list' }]);
    expect(localAnswer('remove onion from shopping list', recipes).actions[0]).toMatchObject({ type: 'remove_grocery', name: 'onion' });
  });

  test('answers misspelled recipe questions from the catalog', () => {
    expect(localAnswer('how to mke egg currry', recipes).reply).toMatch(/Egg curry/);
  });

  test('remembers the topic for different recipe follow-ups', () => {
    const memory = {};
    localAnswer('egg recipes', recipes, memory);
    expect(localAnswer('different one', recipes, memory).reply).toMatch(/Masala omelette/);
  });
});
