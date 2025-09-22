const express = require('express');
const careerController = require('../controllers/careerController');
const { protect, optionalAuth } = require('../middleware/auth');
const { validateCareerRecommendation } = require('../middleware/validation');

const router = express.Router();

// Public routes (work with or without authentication)
router.use(optionalAuth);

// Career search and discovery
router.get('/search', careerController.searchCareers);
router.get('/government-jobs', careerController.getGovernmentJobs);
router.get('/details/:careerId', careerController.getCareerDetails);
router.get('/pathways/:courseId', careerController.getCareerPathways);

// Career recommendations
router.post('/recommend', validateCareerRecommendation, careerController.getCareerRecommendations);

// Protected routes (require authentication)
router.use(protect);

// User-specific career management
router.post('/save/:careerId', careerController.saveCareer);
router.delete('/save/:careerId', careerController.removeSavedCareer);
router.get('/saved', careerController.getSavedCareers);

module.exports = router;