const express = require('express');
const authController = require('../controllers/authController');
const { protect, refreshToken, logout } = require('../middleware/auth');
const { validateRegistration, validateLogin } = require('../middleware/validation');

const router = express.Router();

// Public routes
router.post('/register', validateRegistration, authController.register);
router.post('/login', validateLogin, authController.login);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', authController.forgotPassword);
router.patch('/reset-password/:token', authController.resetPassword);
router.patch('/verify-email/:token', authController.verifyEmail);

// Protected routes (require authentication)
router.use(protect); // All routes after this middleware are protected

router.get('/profile', authController.getProfile);
router.patch('/update-profile', authController.updateProfile);
router.patch('/change-password', authController.changePassword);
router.post('/resend-verification', authController.resendVerificationEmail);
router.delete('/delete-account', authController.deleteAccount);
router.post('/logout', logout);

module.exports = router;