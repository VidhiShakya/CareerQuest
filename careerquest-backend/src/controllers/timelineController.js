const Timeline = require('../models/Timeline');
const User = require('../models/User');
const logger = require('../utils/logger');

// Get user's timeline
const getUserTimeline = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get user's timeline entries
    const timeline = await Timeline.find({ userId })
      .sort({ date: 1 })
      .populate('relatedCareer', 'title industryType')
      .populate('relatedCollege', 'name location.city location.state');

    // Group by categories and upcoming/past
    const currentDate = new Date();
    const categorizedTimeline = {
      upcoming: {
        exams: [],
        applications: [],
        milestones: [],
        deadlines: []
      },
      past: {
        exams: [],
        applications: [],
        milestones: [],
        deadlines: []
      },
      stats: {
        totalEvents: timeline.length,
        upcomingEvents: 0,
        completedEvents: 0,
        overdueEvents: 0
      }
    };

    timeline.forEach(event => {
      const isPast = event.date < currentDate;
      const isOverdue = isPast && !event.isCompleted && event.type !== 'milestone';
      
      if (isPast) {
        categorizedTimeline.past[event.category].push(event);
        if (event.isCompleted || event.type === 'milestone') {
          categorizedTimeline.stats.completedEvents++;
        } else {
          categorizedTimeline.stats.overdueEvents++;
        }
      } else {
        categorizedTimeline.upcoming[event.category].push(event);
        categorizedTimeline.stats.upcomingEvents++;
      }
    });

    res.status(200).json({
      success: true,
      data: categorizedTimeline
    });

  } catch (error) {
    logger.error('Get user timeline error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching timeline'
    });
  }
};

// Add timeline event
const addTimelineEvent = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      title,
      description,
      date,
      type,
      category,
      priority,
      location,
      relatedCareer,
      relatedCollege,
      metadata
    } = req.body;

    // Validation
    if (!title || !date || !type || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, date, type, and category are required'
      });
    }

    const eventDate = new Date(date);
    if (eventDate < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Event date must be in the future'
      });
    }

    // Create timeline event
    const timelineEvent = new Timeline({
      userId,
      title,
      description,
      date: eventDate,
      type,
      category,
      priority: priority || 'medium',
      location,
      relatedCareer,
      relatedCollege,
      metadata: {
        ...metadata,
        createdBy: 'user'
      }
    });

    await timelineEvent.save();

    // Update user's timeline count
    await User.findByIdAndUpdate(userId, {
      $inc: { 'progress.timelineEvents': 1 }
    });

    logger.info(`Timeline event added by user ${userId}: ${title}`);

    res.status(201).json({
      success: true,
      data: timelineEvent,
      message: 'Timeline event added successfully'
    });

  } catch (error) {
    logger.error('Add timeline event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error adding timeline event'
    });
  }
};

// Update timeline event
const updateTimelineEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;
    const updates = req.body;

    // Find and verify ownership
    const event = await Timeline.findOne({ _id: eventId, userId });
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Timeline event not found'
      });
    }

    // Prevent updating past events unless marking as completed
    if (event.date < new Date() && !updates.isCompleted) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update past events except completion status'
      });
    }

    // Update allowed fields
    const allowedUpdates = [
      'title', 'description', 'date', 'priority', 'location', 
      'isCompleted', 'completedAt', 'notes', 'reminder'
    ];
    
    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) {
        if (key === 'isCompleted' && updates[key] && !event.isCompleted) {
          event.completedAt = new Date();
        }
        event[key] = updates[key];
      }
    });

    event.updatedAt = new Date();
    await event.save();

    res.status(200).json({
      success: true,
      data: event,
      message: 'Timeline event updated successfully'
    });

  } catch (error) {
    logger.error('Update timeline event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating timeline event'
    });
  }
};

// Delete timeline event
const deleteTimelineEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    const event = await Timeline.findOneAndDelete({ _id: eventId, userId });
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Timeline event not found'
      });
    }

    // Update user's timeline count
    await User.findByIdAndUpdate(userId, {
      $inc: { 'progress.timelineEvents': -1 }
    });

    res.status(200).json({
      success: true,
      message: 'Timeline event deleted successfully'
    });

  } catch (error) {
    logger.error('Delete timeline event error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting timeline event'
    });
  }
};

// Get upcoming events (next 30 days)
const getUpcomingEvents = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { days = 30 } = req.query;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + parseInt(days));

    const events = await Timeline.find({
      userId,
      date: { $gte: startDate, $lte: endDate },
      isCompleted: false
    })
    .sort({ date: 1 })
    .populate('relatedCareer', 'title')
    .populate('relatedCollege', 'name');

    // Group by urgency
    const urgent = events.filter(e => {
      const timeDiff = e.date - startDate;
      const daysDiff = timeDiff / (1000 * 60 * 60 * 24);
      return daysDiff <= 7;
    });

    const upcoming = events.filter(e => {
      const timeDiff = e.date - startDate;
      const daysDiff = timeDiff / (1000 * 60 * 60 * 24);
      return daysDiff > 7 && daysDiff <= 30;
    });

    res.status(200).json({
      success: true,
      data: {
        urgent,
        upcoming,
        total: events.length,
        period: `${days} days`
      }
    });

  } catch (error) {
    logger.error('Get upcoming events error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching upcoming events'
    });
  }
};

// Get popular exam schedules and important dates
const getExamSchedules = async (req, res, next) => {
  try {
    const { year, examType, state } = req.query;
    const currentYear = year || new Date().getFullYear();

    // Common Indian entrance exams and their typical schedules
    const examSchedules = [
      {
        name: 'JEE Main',
        type: 'Engineering',
        attempts: 2,
        sessions: [
          { session: 'Session 1', applicationStart: `${currentYear}-12-15`, applicationEnd: `${currentYear + 1}-01-15`, examDate: `${currentYear + 1}-01-24` },
          { session: 'Session 2', applicationStart: `${currentYear + 1}-02-01`, applicationEnd: `${currentYear + 1}-03-01`, examDate: `${currentYear + 1}-04-08` }
        ],
        eligibility: '12th pass or appearing',
        website: 'https://jeemain.nta.nic.in',
        syllabus: ['Physics', 'Chemistry', 'Mathematics']
      },
      {
        name: 'JEE Advanced',
        type: 'Engineering',
        attempts: 2,
        sessions: [
          { session: 'Annual', applicationStart: `${currentYear + 1}-04-25`, applicationEnd: `${currentYear + 1}-05-05`, examDate: `${currentYear + 1}-05-28` }
        ],
        eligibility: 'JEE Main qualified',
        website: 'https://jeeadv.ac.in',
        syllabus: ['Physics', 'Chemistry', 'Mathematics']
      },
      {
        name: 'NEET UG',
        type: 'Medical',
        attempts: 1,
        sessions: [
          { session: 'Annual', applicationStart: `${currentYear}-12-08`, applicationEnd: `${currentYear + 1}-01-08`, examDate: `${currentYear + 1}-05-05` }
        ],
        eligibility: '12th with PCB',
        website: 'https://neet.nta.nic.in',
        syllabus: ['Physics', 'Chemistry', 'Biology']
      },
      {
        name: 'CBSE 12th',
        type: 'Board',
        attempts: 1,
        sessions: [
          { session: 'Annual', applicationStart: `${currentYear}-09-01`, applicationEnd: `${currentYear}-10-15`, examDate: `${currentYear + 1}-02-15` }
        ],
        eligibility: 'Class 12 student',
        website: 'https://cbse.gov.in',
        syllabus: ['All subjects']
      },
      {
        name: 'CAT',
        type: 'Management',
        attempts: 1,
        sessions: [
          { session: 'Annual', applicationStart: `${currentYear}-07-30`, applicationEnd: `${currentYear}-09-15`, examDate: `${currentYear}-11-26` }
        ],
        eligibility: 'Graduation degree',
        website: 'https://iimcat.ac.in',
        syllabus: ['Verbal Ability', 'Data Interpretation', 'Quantitative Ability']
      },
      {
        name: 'CLAT',
        type: 'Law',
        attempts: 1,
        sessions: [
          { session: 'Annual', applicationStart: `${currentYear + 1}-01-01`, applicationEnd: `${currentYear + 1}-04-30`, examDate: `${currentYear + 1}-05-13` }
        ],
        eligibility: '12th pass (45% for general)',
        website: 'https://consortiumofnlus.ac.in',
        syllabus: ['English', 'Current Affairs', 'Legal Reasoning', 'Logical Reasoning', 'Quantitative Techniques']
      },
      {
        name: 'GATE',
        type: 'Engineering',
        attempts: 1,
        sessions: [
          { session: 'Annual', applicationStart: `${currentYear}-08-30`, applicationEnd: `${currentYear}-09-30`, examDate: `${currentYear + 1}-02-03` }
        ],
        eligibility: 'B.Tech or final year',
        website: 'https://gate.iisc.ac.in',
        syllabus: ['Engineering Mathematics', 'Subject specific']
      }
    ];

    // Filter by exam type if specified
    let filteredExams = examSchedules;
    if (examType) {
      filteredExams = examSchedules.filter(exam => 
        exam.type.toLowerCase() === examType.toLowerCase()
      );
    }

    // Add important academic dates
    const academicCalendar = {
      [`${currentYear}-04-01`]: 'New Academic Year begins',
      [`${currentYear}-06-15`]: 'Summer vacation begins',
      [`${currentYear}-07-01`]: 'Monsoon session begins',
      [`${currentYear}-09-05`]: 'Teachers Day',
      [`${currentYear}-10-02`]: 'Gandhi Jayanti (Holiday)',
      [`${currentYear}-10-15`]: 'Mid-term exams period',
      [`${currentYear}-11-14`]: 'Childrens Day',
      [`${currentYear}-12-20`]: 'Winter vacation begins',
      [`${currentYear + 1}-01-15`]: 'Winter vacation ends',
      [`${currentYear + 1}-02-15`]: 'Annual exams begin',
      [`${currentYear + 1}-03-31`]: 'Academic year ends'
    };

    res.status(200).json({
      success: true,
      data: {
        examSchedules: filteredExams,
        academicCalendar,
        year: currentYear,
        totalExams: filteredExams.length,
        examTypes: ['Engineering', 'Medical', 'Management', 'Law', 'Board']
      }
    });

  } catch (error) {
    logger.error('Get exam schedules error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching exam schedules'
    });
  }
};

// Add exam to user timeline
const addExamToTimeline = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { examName, examDate, reminderDays = 30 } = req.body;

    if (!examName || !examDate) {
      return res.status(400).json({
        success: false,
        message: 'Exam name and date are required'
      });
    }

    const examDateTime = new Date(examDate);
    if (examDateTime < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Exam date must be in the future'
      });
    }

    // Create main exam event
    const examEvent = new Timeline({
      userId,
      title: `${examName} Exam`,
      description: `Entrance examination: ${examName}`,
      date: examDateTime,
      type: 'exam',
      category: 'exams',
      priority: 'high',
      metadata: {
        examName,
        createdBy: 'user',
        isExam: true
      }
    });

    await examEvent.save();

    // Create reminder events
    const reminderEvents = [];
    const reminderDates = [1, 7, 15, 30].filter(days => days <= reminderDays);
    
    for (const days of reminderDates) {
      const reminderDate = new Date(examDateTime);
      reminderDate.setDate(reminderDate.getDate() - days);
      
      if (reminderDate > new Date()) {
        const reminderEvent = new Timeline({
          userId,
          title: `${examName} - ${days} day${days > 1 ? 's' : ''} reminder`,
          description: `Exam reminder: ${examName} in ${days} day${days > 1 ? 's' : ''}`,
          date: reminderDate,
          type: 'reminder',
          category: 'deadlines',
          priority: days <= 7 ? 'high' : 'medium',
          metadata: {
            examName,
            isReminder: true,
            daysBeforeExam: days,
            relatedEventId: examEvent._id
          }
        });
        
        reminderEvents.push(reminderEvent);
      }
    }

    if (reminderEvents.length > 0) {
      await Timeline.insertMany(reminderEvents);
    }

    // Update user progress
    await User.findByIdAndUpdate(userId, {
      $inc: { 'progress.timelineEvents': 1 + reminderEvents.length }
    });

    res.status(201).json({
      success: true,
      data: {
        examEvent,
        reminderEvents,
        total: 1 + reminderEvents.length
      },
      message: 'Exam added to timeline successfully'
    });

  } catch (error) {
    logger.error('Add exam to timeline error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error adding exam to timeline'
    });
  }
};

// Get timeline analytics
const getTimelineAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const events = await Timeline.find({ userId });
    const currentDate = new Date();

    const analytics = {
      overview: {
        totalEvents: events.length,
        completedEvents: events.filter(e => e.isCompleted).length,
        upcomingEvents: events.filter(e => e.date > currentDate && !e.isCompleted).length,
        overdueEvents: events.filter(e => e.date < currentDate && !e.isCompleted && e.type !== 'milestone').length
      },
      
      byCategory: {},
      byPriority: {},
      byMonth: {},
      
      completionRate: 0,
      streak: {
        current: 0,
        longest: 0
      },
      
      upcomingExams: events.filter(e => 
        e.category === 'exams' && 
        e.date > currentDate && 
        !e.isCompleted
      ).length
    };

    // Category breakdown
    ['exams', 'applications', 'milestones', 'deadlines'].forEach(category => {
      const categoryEvents = events.filter(e => e.category === category);
      analytics.byCategory[category] = {
        total: categoryEvents.length,
        completed: categoryEvents.filter(e => e.isCompleted).length,
        upcoming: categoryEvents.filter(e => e.date > currentDate && !e.isCompleted).length
      };
    });

    // Priority breakdown
    ['high', 'medium', 'low'].forEach(priority => {
      const priorityEvents = events.filter(e => e.priority === priority);
      analytics.byPriority[priority] = {
        total: priorityEvents.length,
        completed: priorityEvents.filter(e => e.isCompleted).length,
        upcoming: priorityEvents.filter(e => e.date > currentDate && !e.isCompleted).length
      };
    });

    // Monthly breakdown (last 12 months)
    for (let i = 0; i < 12; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = date.toISOString().slice(0, 7); // YYYY-MM format
      
      const monthEvents = events.filter(e => 
        e.date.toISOString().slice(0, 7) === monthKey
      );
      
      analytics.byMonth[monthKey] = {
        total: monthEvents.length,
        completed: monthEvents.filter(e => e.isCompleted).length
      };
    }

    // Completion rate
    const completableEvents = events.filter(e => e.type !== 'milestone' && e.date < currentDate);
    if (completableEvents.length > 0) {
      analytics.completionRate = Math.round(
        (analytics.overview.completedEvents / completableEvents.length) * 100
      );
    }

    res.status(200).json({
      success: true,
      data: analytics
    });

  } catch (error) {
    logger.error('Get timeline analytics error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching timeline analytics'
    });
  }
};

module.exports = {
  getUserTimeline,
  addTimelineEvent,
  updateTimelineEvent,
  deleteTimelineEvent,
  getUpcomingEvents,
  getExamSchedules,
  addExamToTimeline,
  getTimelineAnalytics
};