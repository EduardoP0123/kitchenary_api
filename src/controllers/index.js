const express = require('express');
const router = express.Router();

// Import controller functions
const categoryController = require('../controllers/categoryController');
const ingredientController = require('../controllers/ingredientController');
const recipeController = require('../controllers/recipeController');
const userController = require('../controllers/userController');
const notificationController = require('../controllers/notificationController');

// Define routes for categories
router.get('/categories', categoryController.getAllCategories);
router.post('/categories', categoryController.createCategory);
router.get('/categories/:id', categoryController.getCategoryById);
router.put('/categories/:id', categoryController.updateCategory);
router.delete('/categories/:id', categoryController.deleteCategory);

// Define routes for ingredients
router.get('/ingredients', ingredientController.getAllIngredients);
router.post('/ingredients', ingredientController.createIngredient);
router.get('/ingredients/:id', ingredientController.getIngredientById);
router.put('/ingredients/:id', ingredientController.updateIngredient);
router.delete('/ingredients/:id', ingredientController.deleteIngredient);

// Define routes for recipes
router.get('/recipes', recipeController.getAllRecipes);
router.post('/recipes', recipeController.createRecipe);
router.get('/recipes/:id', recipeController.getRecipeById);
router.put('/recipes/:id', recipeController.updateRecipe);
router.delete('/recipes/:id', recipeController.deleteRecipe);

// Define routes for users
router.get('/users', userController.getAllUsers);
router.post('/users', userController.createUser);
router.get('/users/:id', userController.getUserById);
router.put('/users/:id', userController.updateUser);
router.delete('/users/:id', userController.deleteUser);

// Define routes for notifications
router.get('/notifications', notificationController.getAllNotifications);
router.post('/notifications', notificationController.createNotification);
router.get('/notifications/:id', notificationController.getNotificationById);
router.put('/notifications/:id', notificationController.updateNotification);
router.delete('/notifications/:id', notificationController.deleteNotification);

module.exports = router;