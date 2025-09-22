const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getUserTimeline,
  addTimelineEvent,
  updateTimelineEvent,
  deleteTimelineEvent,
  getUpcomingEvents,
  getExamSchedules,
  addExamToTimeline,
  getTimelineAnalytics
} = require('../controllers/timelineController');

// All timeline routes require authentication
router.use(auth);

// GET /api/timeline - Get user's complete timeline
router.get('/', getUserTimeline);

// POST /api/timeline - Add new timeline event
router.post('/', addTimelineEvent);

// PUT /api/timeline/:eventId - Update timeline event
router.put('/:eventId', updateTimelineEvent);

// DELETE /api/timeline/:eventId - Delete timeline event
router.delete('/:eventId', deleteTimelineEvent);

// GET /api/timeline/upcoming - Get upcoming events
router.get('/upcoming', getUpcomingEvents);

// GET /api/timeline/analytics - Get timeline analytics
router.get('/analytics', getTimelineAnalytics);

// Exam-specific routes
// GET /api/timeline/exams/schedules - Get popular exam schedules
router.get('/exams/schedules', getExamSchedules);

// POST /api/timeline/exams - Add exam to timeline with reminders
router.post('/exams', addExamToTimeline);

module.exports = router;