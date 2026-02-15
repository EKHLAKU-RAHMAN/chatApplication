const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { register, login, getUsers, logout, getMe } = require('../controllers/authController');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', auth, getMe);
router.get('/users', auth, getUsers);
router.post('/logout', auth, logout);

module.exports = router;
