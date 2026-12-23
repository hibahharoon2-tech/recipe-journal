// Run manually once with: node db/seed.js
require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./index');

const demoRecipes = [
  {
    title: 'Creamy Garlic Butter Pasta',
    description: 'A quick weeknight pasta with toasted garlic, parmesan, and butter.',
    instructions:
      'Boil salted water and cook pasta until al dente.\nReserve half a cup of pasta water before draining.\nSaute minced garlic in butter over low heat for 2 minutes.\nToss pasta with garlic butter, parmesan, and a splash of pasta water.\nSeason with black pepper and serve warm.',
    prep_time: 10,
    cook_time: 15,
    category: 'Dinner',
    difficulty: 'Easy',
    image_url: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=800',
    journal_notes: 'Adding a squeeze of lemon at the end balances the richness nicely.',
    ingredients: [
      { name: 'Spaghetti', quantity: '250g' },
      { name: 'Butter', quantity: '3 tbsp' },
      { name: 'Garlic cloves', quantity: '4 minced' },
      { name: 'Parmesan cheese', quantity: '1/2 cup' },
    ],
  },
  {
    title: 'Classic Banana Oat Pancakes',
    description: 'Fluffy, naturally sweetened pancakes made with rolled oats.',
    instructions:
      'Blend oats into a rough flour.\nAdd ripe banana, egg, milk, and baking powder and blend until smooth.\nHeat a lightly greased skillet on medium-low.\nPour small circles of batter and cook until bubbles form.\nFlip and cook for 2 more minutes.',
    prep_time: 10,
    cook_time: 12,
    category: 'Breakfast',
    difficulty: 'Easy',
    image_url: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=800',
    journal_notes: 'Spotted bananas make these sweet enough that I barely need syrup.',
    ingredients: [
      { name: 'Rolled oats', quantity: '1 cup' },
      { name: 'Ripe banana', quantity: '1 large' },
      { name: 'Egg', quantity: '1' },
      { name: 'Milk', quantity: '1/2 cup' },
    ],
  },
  {
    title: 'Chicken Karahi',
    description: 'A bold, tomato-based skillet dish finished with fresh ginger and chilies.',
    instructions:
      'Heat oil in a wok or deep skillet and brown the chicken pieces.\nStir in ginger-garlic paste and cook until fragrant.\nAdd halved tomatoes, salt, and red chili powder; cover until softened.\nMash tomatoes into a thick masala and simmer on high heat.\nGarnish with sliced ginger, green chilies, and coriander.',
    prep_time: 15,
    cook_time: 30,
    category: 'Dinner',
    difficulty: 'Medium',
    image_url: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800',
    journal_notes: 'Cooking on high heat at the end gives it that authentic restaurant finish.',
    ingredients: [
      { name: 'Chicken', quantity: '750g' },
      { name: 'Tomatoes', quantity: '4 large' },
      { name: 'Ginger-garlic paste', quantity: '1.5 tbsp' },
      { name: 'Green chilies', quantity: '3' },
    ],
  },
  {
    title: 'Lemon Herb Chickpea Salad',
    description: 'Bright, crunchy lunch salad that holds up great in the fridge.',
    instructions:
      'Drain and rinse the chickpeas thoroughly.\nDice cucumber, cherry tomatoes, and red onion.\nWhisk olive oil, lemon juice, salt, and dried oregano.\nToss everything together with chopped parsley.\nChill for 15 minutes before serving.',
    prep_time: 15,
    cook_time: 0,
    category: 'Lunch',
    difficulty: 'Easy',
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
    journal_notes: 'Good for meal prep—tastes even better on day two.',
    ingredients: [
      { name: 'Chickpeas', quantity: '1 can' },
      { name: 'Cucumber', quantity: '1 medium' },
      { name: 'Lemon juice', quantity: '2 tbsp' },
      { name: 'Olive oil', quantity: '2 tbsp' },
    ],
  },
  {
    title: 'Fudgy One-Bowl Brownies',
    description: 'Rich, crinkly-top chocolate brownies without needing a mixer.',
    instructions:
      'Preheat oven to 175°C and line an 8x8 inch pan.\nWhisk melted butter and sugar until glossy.\nBeat in eggs and vanilla extract.\nFold in cocoa powder, flour, and a pinch of salt just until combined.\nBake for 22-25 minutes until a toothpick comes out with moist crumbs.',
    prep_time: 12,
    cook_time: 25,
    category: 'Dessert',
    difficulty: 'Medium',
    image_url: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=800',
    journal_notes: 'Do not overbake! Take them out while the center still looks slightly soft.',
    ingredients: [
      { name: 'Butter', quantity: '1/2 cup' },
      { name: 'Sugar', quantity: '1 cup' },
      { name: 'Cocoa powder', quantity: '1/2 cup' },
      { name: 'All-purpose flour', quantity: '1/2 cup' },
    ],
  },
  {
    title: 'Spiced Masala Chai',
    description: 'Warm, aromatic black tea simmered with cardamom, ginger, and milk.',
    instructions:
      'Crush cardamom pods and slice fresh ginger.\nBoil water with spices for 3 minutes.\nAdd black tea leaves and simmer until deep amber.\nPour in milk and sugar, bringing it to a gentle foam.\nStrain into mugs and serve hot.',
    prep_time: 5,
    cook_time: 10,
    category: 'Drinks',
    difficulty: 'Easy',
    image_url: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=800',
    journal_notes: 'Simmering the milk twice makes it extra creamy.',
    ingredients: [
      { name: 'Water', quantity: '1 cup' },
      { name: 'Milk', quantity: '1 cup' },
      { name: 'Black tea leaves', quantity: '2 tsp' },
      { name: 'Green cardamom pods', quantity: '3' },
    ],
  },
  {
    title: 'Crispy Roasted Potato Wedges',
    description: 'Golden outside, fluffy inside—great as a snack or side dish.',
    instructions:
      'Preheat oven to 220°C.\nCut potatoes into even wedges and pat completely dry.\nToss with olive oil, paprika, garlic powder, and salt.\nSpread in a single layer on a baking sheet.\nRoast for 30-35 minutes, flipping halfway through.',
    prep_time: 10,
    cook_time: 35,
    category: 'Snacks',
    difficulty: 'Easy',
    image_url: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=800',
    journal_notes: 'Crowding the pan steams them instead of crisping them.',
    ingredients: [
      { name: 'Potatoes', quantity: '4 medium' },
      { name: 'Olive oil', quantity: '2 tbsp' },
      { name: 'Paprika', quantity: '1 tsp' },
      { name: 'Garlic powder', quantity: '1/2 tsp' },
    ],
  },
  {
    title: 'Slow-Simmered Mushroom Risotto',
    description: 'Comforting, creamy Arborio rice stirred slowly with warm broth.',
    instructions:
      'Keep vegetable broth warm in a separate saucepan.\nSaute sliced mushrooms in olive oil and set aside.\nCook diced onion and garlic, then toast Arborio rice for 2 minutes.\nAdd warm broth one ladle at a time, stirring until absorbed before adding the next.\nFold in mushrooms, butter, and parmesan off the heat.',
    prep_time: 15,
    cook_time: 35,
    category: 'Dinner',
    difficulty: 'Hard',
    image_url: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=800',
    journal_notes: 'Patience is everything here—rushing the broth ruins the texture.',
    ingredients: [
      { name: 'Arborio rice', quantity: '1 cup' },
      { name: 'Vegetable broth', quantity: '4 cups' },
      { name: 'Mushrooms', quantity: '250g' },
      { name: 'Parmesan cheese', quantity: '1/2 cup' },
    ],
  },
];

async function seed() {
  try {
    console.log('Seeding database...');

    // Hash the demo password with bcrypt (salt rounds = 10 is a good balance of speed and security)
    const passwordHash = await bcrypt.hash('password123', 10);

    // Insert demo user (ON CONFLICT lets us avoid duplicate errors if re-run)
    const userResult = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Demo Chef', 'demo@recipejournal.com', passwordHash]
    );

    const userId = userResult.rows[0].id;

    // Clear existing recipes for the demo user so re-seeding doesn't duplicate them
    await db.query('DELETE FROM recipes WHERE user_id = $1', [userId]);

    for (const r of demoRecipes) {
      const recipeResult = await db.query(
        `INSERT INTO recipes
         (user_id, title, description, instructions, prep_time, cook_time, category, difficulty, image_url, journal_notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id`,
        [
          userId,
          r.title,
          r.description,
          r.instructions,
          r.prep_time,
          r.cook_time,
          r.category,
          r.difficulty,
          r.image_url,
          r.journal_notes,
        ]
      );

      const recipeId = recipeResult.rows[0].id;

      for (const ing of r.ingredients) {
        await db.query(
          `INSERT INTO ingredients (recipe_id, name, quantity)
           VALUES ($1, $2, $3)`,
          [recipeId, ing.name, ing.quantity]
        );
      }

      // Mark the first 2 recipes as favorites so the dashboard stats look lively
      if (r.title === 'Creamy Garlic Butter Pasta' || r.title === 'Chicken Karahi') {
        await db.query(
          `INSERT INTO favorites (user_id, recipe_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [userId, recipeId]
        );
      }
    }

    console.log('Seed complete! Demo login: demo@recipejournal.com / password123');
  } catch (err) {
    console.error('Seed failed:', err);
  } finally {
    // Close the pool so Node exits cleanly instead of hanging
    await db.pool.end();
  }
}

seed();