const express = require('express');
const router = express.Router();
const {
  register, login, getProfile, updateProfile,
  changePassword, deleteAccount, verifyForgotEmail, resetForgotPassword
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.put('/password', authenticate, changePassword);
router.delete('/profile', authenticate, deleteAccount);

// Forgot password (no auth needed)
router.post('/forgot-password/verify', verifyForgotEmail);
router.post('/forgot-password/reset', resetForgotPassword);

module.exports = router;