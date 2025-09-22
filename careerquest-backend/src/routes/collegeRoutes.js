const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  searchColleges,
  findNearbyColleges,
  getCollegeDetails,
  compareColleges,
  bookmarkCollege,
  removeBookmarkedCollege,
  getBookmarkedColleges,
  getCollegeRecommendations
} = require('../controllers/collegeController');

// Public routes
// GET /api/colleges/search - Search colleges with filters
router.get('/search', searchColleges);

// GET /api/colleges/nearby - Find nearby colleges using GPS
router.get('/nearby', findNearbyColleges);

// GET /api/colleges/:collegeId - Get detailed college information
router.get('/:collegeId', getCollegeDetails);

// POST /api/colleges/compare - Compare multiple colleges
router.post('/compare', compareColleges);

// Protected routes (require authentication)
// POST /api/colleges/recommendations - Get personalized college recommendations
router.post('/recommendations', auth, getCollegeRecommendations);

// GET /api/colleges/user/bookmarks - Get user's bookmarked colleges (must come before parameterized routes)
router.get('/user/bookmarks', auth, getBookmarkedColleges);

// POST /api/colleges/:collegeId/bookmark - Bookmark a college
router.post('/:collegeId/bookmark', auth, bookmarkCollege);

// DELETE /api/colleges/:collegeId/bookmark - Remove bookmarked college
router.delete('/:collegeId/bookmark', auth, removeBookmarkedCollege);

module.exports = router;