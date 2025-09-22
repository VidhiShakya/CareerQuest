const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Information
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't include password in queries by default
  },
  
  role: {
    type: String,
    enum: ['student', 'parent', 'admin'],
    default: 'student'
  },
  
  // Profile Information
  profile: {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters']
    },
    
    age: {
      type: Number,
      min: [13, 'Age must be at least 13'],
      max: [25, 'Age cannot exceed 25']
    },
    
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    },
    
    phone: {
      type: String,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian phone number']
    },
    
    location: {
      state: String,
      city: String,
      pincode: {
        type: String,
        match: [/^\d{6}$/, 'Please enter a valid pincode']
      },
      coordinates: {
        latitude: Number,
        longitude: Number
      }
    },
    
    avatar: {
      type: String,
      default: null
    }
  },
  
  // Academic History
  academicHistory: {
    currentClass: {
      type: String,
      enum: ['10th', '11th', '12th', 'undergraduate', 'postgraduate', 'other']
    },
    
    stream: {
      type: String,
      enum: ['science', 'commerce', 'arts', 'vocational', 'other']
    },
    
    board: {
      type: String,
      enum: ['CBSE', 'ICSE', 'State Board', 'IB', 'Other']
    },
    
    previousResults: [{
      exam: String, // '10th', '12th', 'JEE Main', etc.
      percentage: Number,
      year: Number,
      subjects: [{
        name: String,
        marks: Number,
        maxMarks: Number
      }]
    }],
    
    preferredSubjects: [String],
    strengths: [String],
    weaknesses: [String]
  },
  
  // Quiz Results
  quizResults: [{
    sessionId: {
      type: String,
      required: true
    },
    
    quizType: {
      type: String,
      enum: ['personality', 'aptitude', 'interest', 'comprehensive'],
      default: 'comprehensive'
    },
    
    completedAt: {
      type: Date,
      default: Date.now
    },
    
    totalQuestions: Number,
    answeredQuestions: Number,
    
    // RIASEC Personality Scores
    personalityScores: {
      realistic: { type: Number, default: 0 }, // Practical, hands-on
      investigative: { type: Number, default: 0 }, // Research, analysis
      artistic: { type: Number, default: 0 }, // Creative, expressive
      social: { type: Number, default: 0 }, // Helping, teaching
      enterprising: { type: Number, default: 0 }, // Leadership, business
      conventional: { type: Number, default: 0 } // Organization, detail
    },
    
    // Career Compatibility Scores
    careerMatches: [{
      careerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CareerProfile'
      },
      compatibilityScore: Number, // 0-100
      reasons: [String]
    }],
    
    responses: [{
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'QuizQuestion'
      },
      answer: String,
      timeSpent: Number, // in seconds
      confidence: Number // 1-5 scale
    }]
  }],
  
  // Saved/Bookmarked Items
  savedColleges: [{
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College'
    },
    savedAt: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  
  savedCareers: [{
    careerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CareerProfile'
    },
    savedAt: {
      type: Date,
      default: Date.now
    },
    interest: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium'
    }
  }],
  
  // Career Progress Tracking
  careerProgress: {
    currentMilestone: String,
    completedMilestones: [{
      milestone: String,
      completedAt: Date,
      notes: String
    }],
    
    targetCareer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CareerProfile'
    },
    
    targetColleges: [{
      collegeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'College'
      },
      priority: {
        type: String,
        enum: ['high', 'medium', 'low'],
        default: 'medium'
      }
    }],
    
    upcomingExams: [{
      examName: String,
      examDate: Date,
      registrationDeadline: Date,
      preparation: {
        type: String,
        enum: ['not-started', 'beginner', 'intermediate', 'advanced'],
        default: 'not-started'
      }
    }]
  },
  
  // Account Status
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  lastLoginAt: Date,
  
  preferences: {
    language: {
      type: String,
      enum: ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu'],
      default: 'en'
    },
    
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: true }
    },
    
    privacy: {
      profileVisible: { type: Boolean, default: false },
      shareProgress: { type: Boolean, default: true }
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
userSchema.index({ email: 1 });
userSchema.index({ 'profile.location.state': 1, 'profile.location.city': 1 });
userSchema.index({ 'academicHistory.currentClass': 1, 'academicHistory.stream': 1 });
userSchema.index({ 'quizResults.completedAt': -1 });

// Virtual for user's latest quiz result
userSchema.virtual('latestQuizResult').get(function() {
  if (this.quizResults && this.quizResults.length > 0) {
    return this.quizResults[this.quizResults.length - 1];
  }
  return null;
});

// Virtual for completion percentage
userSchema.virtual('profileCompleteness').get(function() {
  let completed = 0;
  const total = 10;
  
  if (this.profile.name) completed++;
  if (this.profile.age) completed++;
  if (this.profile.phone) completed++;
  if (this.profile.location.state) completed++;
  if (this.academicHistory.currentClass) completed++;
  if (this.academicHistory.stream) completed++;
  if (this.quizResults.length > 0) completed++;
  if (this.savedColleges.length > 0) completed++;
  if (this.careerProgress.targetCareer) completed++;
  if (this.isEmailVerified) completed++;
  
  return Math.round((completed / total) * 100);
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();
  
  // Hash the password with cost of 12
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Instance method to check password
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Instance method to check if password was changed after JWT was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Instance method to create password reset token
userSchema.methods.createPasswordResetToken = function() {
  const resetToken = require('crypto').randomBytes(32).toString('hex');
  
  this.passwordResetToken = require('crypto')
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
    
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  
  return resetToken;
};

module.exports = mongoose.model('User', userSchema);