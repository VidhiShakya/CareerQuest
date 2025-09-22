const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  
  date: {
    type: Date,
    required: true,
    index: true
  },
  
  type: {
    type: String,
    enum: ['exam', 'application', 'deadline', 'milestone', 'reminder', 'interview', 'event'],
    required: true
  },
  
  category: {
    type: String,
    enum: ['exams', 'applications', 'deadlines', 'milestones'],
    required: true
  },
  
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  
  isCompleted: {
    type: Boolean,
    default: false
  },
  
  completedAt: {
    type: Date
  },
  
  location: {
    type: String,
    trim: true
  },
  
  // Related entities
  relatedCareer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CareerProfile'
  },
  
  relatedCollege: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College'
  },
  
  // Reminder settings
  reminder: {
    enabled: {
      type: Boolean,
      default: false
    },
    daysBefore: {
      type: Number,
      default: 1
    },
    sent: {
      type: Boolean,
      default: false
    }
  },
  
  // Additional notes
  notes: {
    type: String,
    maxlength: 500
  },
  
  // Metadata for different event types
  metadata: {
    // For exams
    examName: String,
    examType: String,
    center: String,
    registrationNumber: String,
    
    // For applications
    applicationId: String,
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'accepted', 'rejected', 'waitlisted']
    },
    
    // For interviews
    interviewType: String,
    interviewMode: {
      type: String,
      enum: ['online', 'offline', 'phone']
    },
    
    // System metadata
    createdBy: {
      type: String,
      enum: ['user', 'system', 'import'],
      default: 'user'
    },
    
    isRecurring: {
      type: Boolean,
      default: false
    },
    
    recurringPattern: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly']
    },
    
    // Related event for reminders
    relatedEventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Timeline'
    },
    
    // Import source
    importSource: String,
    externalId: String,
    
    // Analytics
    views: {
      type: Number,
      default: 0
    },
    
    updates: {
      type: Number,
      default: 0
    }
  },
  
  // Audit fields
  createdAt: {
    type: Date,
    default: Date.now
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
timelineSchema.index({ userId: 1, date: 1 });
timelineSchema.index({ userId: 1, type: 1 });
timelineSchema.index({ userId: 1, category: 1 });
timelineSchema.index({ userId: 1, isCompleted: 1 });
timelineSchema.index({ date: 1, type: 1 });
timelineSchema.index({ 'reminder.enabled': 1, 'reminder.sent': 1, date: 1 });

// Virtual properties
timelineSchema.virtual('isUpcoming').get(function() {
  return this.date > new Date() && !this.isCompleted;
});

timelineSchema.virtual('isPast').get(function() {
  return this.date < new Date();
});

timelineSchema.virtual('isOverdue').get(function() {
  return this.date < new Date() && !this.isCompleted && this.type !== 'milestone';
});

timelineSchema.virtual('daysUntil').get(function() {
  const now = new Date();
  const eventDate = new Date(this.date);
  const diffTime = eventDate - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

timelineSchema.virtual('timeStatus').get(function() {
  const daysUntil = this.daysUntil;
  
  if (this.isCompleted) return 'completed';
  if (daysUntil < 0) return 'overdue';
  if (daysUntil === 0) return 'today';
  if (daysUntil === 1) return 'tomorrow';
  if (daysUntil <= 7) return 'this_week';
  if (daysUntil <= 30) return 'this_month';
  return 'future';
});

// Instance methods
timelineSchema.methods.markCompleted = function() {
  this.isCompleted = true;
  this.completedAt = new Date();
  return this.save();
};

timelineSchema.methods.addNote = function(note) {
  this.notes = note;
  this.metadata.updates = (this.metadata.updates || 0) + 1;
  return this.save();
};

timelineSchema.methods.setReminder = function(daysBefore = 1) {
  this.reminder.enabled = true;
  this.reminder.daysBefore = daysBefore;
  this.reminder.sent = false;
  return this.save();
};

// Static methods
timelineSchema.statics.getUpcomingEvents = function(userId, days = 30) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(startDate.getDate() + days);
  
  return this.find({
    userId,
    date: { $gte: startDate, $lte: endDate },
    isCompleted: false
  }).sort({ date: 1 });
};

timelineSchema.statics.getOverdueEvents = function(userId) {
  return this.find({
    userId,
    date: { $lt: new Date() },
    isCompleted: false,
    type: { $ne: 'milestone' }
  }).sort({ date: 1 });
};

timelineSchema.statics.getEventsByCategory = function(userId, category) {
  return this.find({ userId, category }).sort({ date: 1 });
};

timelineSchema.statics.getEventsByDateRange = function(userId, startDate, endDate) {
  return this.find({
    userId,
    date: { $gte: startDate, $lte: endDate }
  }).sort({ date: 1 });
};

timelineSchema.statics.createExamReminders = async function(userId, examName, examDate, reminderDays = [1, 7, 15, 30]) {
  const reminders = [];
  const examDateTime = new Date(examDate);
  
  for (const days of reminderDays) {
    const reminderDate = new Date(examDateTime);
    reminderDate.setDate(reminderDate.getDate() - days);
    
    if (reminderDate > new Date()) {
      reminders.push({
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
          createdBy: 'system'
        }
      });
    }
  }
  
  return await this.insertMany(reminders);
};

// Pre-save middleware
timelineSchema.pre('save', function(next) {
  if (this.isModified('isCompleted') && this.isCompleted && !this.completedAt) {
    this.completedAt = new Date();
  }
  
  if (this.isModified()) {
    this.updatedAt = new Date();
    this.metadata.updates = (this.metadata.updates || 0) + 1;
  }
  
  next();
});

// Pre-find middleware to populate related entities
timelineSchema.pre(/^find/, function() {
  this.populate({
    path: 'relatedCareer',
    select: 'title industryType'
  }).populate({
    path: 'relatedCollege',
    select: 'name location.city location.state'
  });
});

module.exports = mongoose.model('Timeline', timelineSchema);