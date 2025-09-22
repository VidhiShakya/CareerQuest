const express = require('express');
const quizController = require('../controllers/quizController');
const { protect, restrictTo } = require('../middleware/auth');
const { validateQuizAnswer } = require('../middleware/validation');

const router = express.Router();

// All quiz routes require authentication
router.use(protect);

// Student/Parent routes
router.post('/start', quizController.startQuiz);
router.post('/submit-answer', validateQuizAnswer, quizController.submitAnswer);
router.get('/results/:sessionId', quizController.getQuizResults);
router.post('/save-results', quizController.saveQuizResults);
router.get('/history', quizController.getQuizHistory);

// Admin routes
router.get('/analytics', restrictTo('admin'), quizController.getQuizAnalytics);

module.exports = router;