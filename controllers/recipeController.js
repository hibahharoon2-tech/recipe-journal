const db = require('../db');

const ALLOWED_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

// Helper to validate recipe fields on the server (never rely only on HTML validation)
function validateRecipeInput(body) {
  const { title, instructions, prep_time, cook_time, category, difficulty } = body;

  if (!title || !title.trim()) {
    return 'Recipe title is required.';
  }
  if (!instructions || !instructions.trim()) {
    return 'Instructions are required.';
  }
  if (!category || !category.trim()) {
    return 'Category is required.';
  }
  if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
    return 'Difficulty must be Easy, Medium, or Hard.';
  }

  const prep = Number(prep_time ?? 0);
  const cook = Number(cook_time ?? 0);
  if (Number.isNaN(prep) || prep < 0 || Number.isNaN(cook) || cook < 0) {
    return 'Prep time and cook time must be non-negative numbers.';
  }

  return null;
}

// GET /api/recipes
// Supports optional query params: ?search=...&category=...&sort=newest|oldest|quickest&favorites=true
async function getRecipes(req, res) {
  const userId = req.session.userId;
  const { search, category, sort, favorites } = req.query;

  // Build query conditions dynamically while ALWAYS using parameterized values ($1, $2...)
  const params = [userId];
  const conditions = ['r.user_id = $1'];

  // Filter by category
  if (category && category !== 'All') {
    params.push(category);
    conditions.push(`r.category = $${params.length}`);
  }

  // Filter by favorites only
  if (favorites === 'true') {
    conditions.push('f.user_id IS NOT NULL');
  }

  // Search using ILIKE (case-insensitive) on recipe title OR any ingredient name
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const pIndex = params.length;
    conditions.push(
      `(r.title ILIKE $${pIndex} OR EXISTS (
        SELECT 1 FROM ingredients i
        WHERE i.recipe_id = r.id AND i.name ILIKE $${pIndex}
      ))`
    );
  }

  // Whitelist sort options so user input is never interpolated straight into SQL
  let orderBy = 'r.created_at DESC'; // default: newest
  if (sort === 'oldest') {
    orderBy = 'r.created_at ASC';
  } else if (sort === 'quickest') {
    orderBy = '(COALESCE(r.prep_time, 0) + COALESCE(r.cook_time, 0)) ASC';
  }

  // LEFT JOIN favorites so we know whether the current user favorited each recipe
  const sql = `
    SELECT
      r.id,
      r.title,
      r.description,
      r.prep_time,
      r.cook_time,
      r.category,
      r.difficulty,
      r.image_url,
      r.created_at,
      (f.user_id IS NOT NULL) AS is_favorite
    FROM recipes r
    LEFT JOIN favorites f
      ON f.recipe_id = r.id AND f.user_id = $1
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
  `;

  const result = await db.query(sql, params);
  res.status(200).json({ recipes: result.rows });
}

// GET /api/recipes/stats
// Uses COUNT aggregates to power the dashboard summary cards
async function getStats(req, res) {
  const userId = req.session.userId;

  const totalResult = await db.query(
    'SELECT COUNT(*)::int AS total FROM recipes WHERE user_id = $1',
    [userId]
  );

  const favResult = await db.query(
    `SELECT COUNT(*)::int AS favorites
     FROM favorites f
     JOIN recipes r ON r.id = f.recipe_id
     WHERE f.user_id = $1 AND r.user_id = $1`,
    [userId]
  );

  const byCategoryResult = await db.query(
    `SELECT category, COUNT(*)::int AS count
     FROM recipes
     WHERE user_id = $1
     GROUP BY category
     ORDER BY count DESC, category ASC`,
    [userId]
  );

  res.status(200).json({
    totalRecipes: totalResult.rows[0].total,
    totalFavorites: favResult.rows[0].favorites,
    byCategory: byCategoryResult.rows,
  });
}

// GET /api/recipes/:id
// Returns a single recipe WITH its ingredients and favorite status
async function getRecipeById(req, res) {
  const userId = req.session.userId;
  const recipeId = Number(req.params.id);

  if (Number.isNaN(recipeId)) {
    return res.status(400).json({ error: 'Invalid recipe ID.' });
  }

  // JOIN favorites to include is_favorite in a single query
  const recipeResult = await db.query(
    `SELECT
       r.*,
       (f.user_id IS NOT NULL) AS is_favorite
     FROM recipes r
     LEFT JOIN favorites f
       ON f.recipe_id = r.id AND f.user_id = $1
     WHERE r.id = $2 AND r.user_id = $1`,
    [userId, recipeId]
  );

  if (recipeResult.rows.length === 0) {
    return res.status(404).json({ error: 'Recipe not found.' });
  }

  // Fetch the recipe's ingredients (1-to-many relationship)
  const ingredientsResult = await db.query(
    `SELECT id, name, quantity
     FROM ingredients
     WHERE recipe_id = $1
     ORDER BY id ASC`,
    [recipeId]
  );

  res.status(200).json({
    recipe: {
      ...recipeResult.rows[0],
      ingredients: ingredientsResult.rows,
    },
  });
}

// POST /api/recipes
// Creates a recipe and all of its ingredient rows
async function createRecipe(req, res) {
  const userId = req.session.userId;
  const validationError = validateRecipeInput(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const {
    title,
    description,
    instructions,
    prep_time,
    cook_time,
    category,
    difficulty,
    image_url,
    journal_notes,
    ingredients,
  } = req.body;

  // Insert recipe first so we get its generated id
  const recipeResult = await db.query(
    `INSERT INTO recipes
       (user_id, title, description, instructions, prep_time, cook_time, category, difficulty, image_url, journal_notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      userId,
      title.trim(),
      description ? description.trim() : null,
      instructions.trim(),
      Number(prep_time ?? 0),
      Number(cook_time ?? 0),
      category.trim(),
      difficulty,
      image_url ? image_url.trim() : null,
      journal_notes ? journal_notes.trim() : null,
    ]
  );

  const recipe = recipeResult.rows[0];
  const savedIngredients = [];

  if (Array.isArray(ingredients)) {
    for (const ing of ingredients) {
      if (ing && ing.name && ing.name.trim()) {
        const ingResult = await db.query(
          `INSERT INTO ingredients (recipe_id, name, quantity)
           VALUES ($1, $2, $3)
           RETURNING id, name, quantity`,
          [recipe.id, ing.name.trim(), ing.quantity ? ing.quantity.trim() : '']
        );
        savedIngredients.push(ingResult.rows[0]);
      }
    }
  }

  res.status(201).json({
    recipe: {
      ...recipe,
      is_favorite: false,
      ingredients: savedIngredients,
    },
  });
}

// PUT /api/recipes/:id
// Updates a recipe and replaces its ingredient list
async function updateRecipe(req, res) {
  const userId = req.session.userId;
  const recipeId = Number(req.params.id);

  if (Number.isNaN(recipeId)) {
    return res.status(400).json({ error: 'Invalid recipe ID.' });
  }

  const validationError = validateRecipeInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const {
    title,
    description,
    instructions,
    prep_time,
    cook_time,
    category,
    difficulty,
    image_url,
    journal_notes,
    ingredients,
  } = req.body;

  // WHERE id = $10 AND user_id = $11 ensures users can only edit their OWN recipes
  const recipeResult = await db.query(
    `UPDATE recipes
     SET title = $1,
         description = $2,
         instructions = $3,
         prep_time = $4,
         cook_time = $5,
         category = $6,
         difficulty = $7,
         image_url = $8,
         journal_notes = $9
     WHERE id = $10 AND user_id = $11
     RETURNING *`,
    [
      title.trim(),
      description ? description.trim() : null,
      instructions.trim(),
      Number(prep_time ?? 0),
      Number(cook_time ?? 0),
      category.trim(),
      difficulty,
      image_url ? image_url.trim() : null,
      journal_notes ? journal_notes.trim() : null,
      recipeId,
      userId,
    ]
  );

  if (recipeResult.rows.length === 0) {
    return res.status(404).json({ error: 'Recipe not found.' });
  }

  // Replace ingredients cleanly: delete old ones, then insert the updated list
  await db.query('DELETE FROM ingredients WHERE recipe_id = $1', [recipeId]);

  const savedIngredients = [];
  if (Array.isArray(ingredients)) {
    for (const ing of ingredients) {
      if (ing && ing.name && ing.name.trim()) {
        const ingResult = await db.query(
          `INSERT INTO ingredients (recipe_id, name, quantity)
           VALUES ($1, $2, $3)
           RETURNING id, name, quantity`,
          [recipeId, ing.name.trim(), ing.quantity ? ing.quantity.trim() : '']
        );
        savedIngredients.push(ingResult.rows[0]);
      }
    }
  }

  res.status(200).json({
    recipe: {
      ...recipeResult.rows[0],
      ingredients: savedIngredients,
    },
  });
}

// DELETE /api/recipes/:id
async function deleteRecipe(req, res) {
  const userId = req.session.userId;
  const recipeId = Number(req.params.id);

  if (Number.isNaN(recipeId)) {
    return res.status(400).json({ error: 'Invalid recipe ID.' });
  }

  // ON DELETE CASCADE in schema.sql automatically removes linked ingredients & favorites
  const result = await db.query(
    'DELETE FROM recipes WHERE id = $1 AND user_id = $2 RETURNING id',
    [recipeId, userId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Recipe not found.' });
  }

  res.status(200).json({ message: 'Recipe deleted successfully.' });
}

// POST /api/recipes/:id/favorite
// Toggles a recipe in the favorites join table (many-to-many)
async function toggleFavorite(req, res) {
  const userId = req.session.userId;
  const recipeId = Number(req.params.id);

  if (Number.isNaN(recipeId)) {
    return res.status(400).json({ error: 'Invalid recipe ID.' });
  }

  // First verify the recipe exists and belongs to the logged-in user
  const recipeCheck = await db.query(
    'SELECT id FROM recipes WHERE id = $1 AND user_id = $2',
    [recipeId, userId]
  );
  if (recipeCheck.rows.length === 0) {
    return res.status(404).json({ error: 'Recipe not found.' });
  }

  const existingFav = await db.query(
    'SELECT 1 FROM favorites WHERE user_id = $1 AND recipe_id = $2',
    [userId, recipeId]
  );

  if (existingFav.rows.length > 0) {
    await db.query('DELETE FROM favorites WHERE user_id = $1 AND recipe_id = $2', [
      userId,
      recipeId,
    ]);
    return res.status(200).json({ is_favorite: false });
  }

  await db.query('INSERT INTO favorites (user_id, recipe_id) VALUES ($1, $2)', [
    userId,
    recipeId,
  ]);
  res.status(200).json({ is_favorite: true });
}

module.exports = {
  getRecipes,
  getStats,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  toggleFavorite,
};