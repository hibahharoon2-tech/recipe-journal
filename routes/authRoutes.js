const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// All routes here are mounted under /api/auth in server.js
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.get('/me', authController.getMe);

module.exports = router;