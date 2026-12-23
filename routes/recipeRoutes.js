const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const recipeController = require('../controllers/recipeController');

// Every recipe route requires the user to be logged in
router.use(requireAuth);

// IMPORTANT: /stats must be declared BEFORE /:id, otherwise Express would treat "stats" as an id
router.get('/stats', recipeController.getStats);

router.get('/', recipeController.getRecipes);
router.get('/:id', recipeController.getRecipeById);
router.post('/', recipeController.createRecipe);
router.put('/:id', recipeController.updateRecipe);
router.delete('/:id', recipeController.deleteRecipe);
router.post('/:id/favorite', recipeController.toggleFavorite);

module.exports = router;