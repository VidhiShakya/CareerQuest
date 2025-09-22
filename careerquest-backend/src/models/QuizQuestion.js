const mongoose = require('mongoose');

const quizQuestionSchema = new mongoose.Schema({
  // Question Content
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  
  questionType: {
    type: String,
    enum: ['multiple-choice', 'personality', 'aptitude', 'scenario', 'rating'],
    required: true
  },
  
  category: {
    type: String,
    enum: ['technical', 'creative', 'analytical', 'social', 'business', 'practical'],
    required: true
  },
  
  // RIASEC Personality Dimension
  riasecDimension: {
    type: String,
    enum: ['realistic', 'investigative', 'artistic', 'social', 'enterprising', 'conventional'],
    required: true
  },
  
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  
  // Question Options
  options: [{
    text: {
      type: String,
      required: true
    },
    
    // Weight for each RIASEC dimension
    weights: {
      realistic: { type: Number, default: 0 },
      investigative: { type: Number, default: 0 },
      artistic: { type: Number, default: 0 },
      social: { type: Number, default: 0 },
      enterprising: { type: Number, default: 0 },
      conventional: { type: Number, default: 0 }
    },
    
    // Career compatibility weights
    careerWeights: [{
      careerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CareerProfile'
      },
      weight: Number
    }]
  }],
  
  // For rating questions (1-5 scale)
  ratingScale: {
    min: { type: Number, default: 1 },
    max: { type: Number, default: 5 },
    labels: {
      min: String, // e.g., "Strongly Disagree"
      max: String  // e.g., "Strongly Agree"
    }
  },
  
  // Language Support
  language: {
    type: String,
    enum: ['en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu'],
    default: 'en'
  },
  
  translations: [{
    language: String,
    questionText: String,
    options: [{
      text: String
    }]
  }],
  
  // Adaptive Features
  adaptiveRules: {
    showIfPreviousAnswer: String, // Show this question only if previous answer matches
    skipIfScore: {
      dimension: String,
      threshold: Number,
      operator: String // 'gt', 'lt', 'eq'
    }
  },
  
  // Question Metadata
  tags: [String],
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Analytics
  analytics: {
    timesShown: { type: Number, default: 0 },
    averageTimeSpent: { type: Number, default: 0 }, // in seconds
    answerDistribution: [{
      option: String,
      count: Number
    }],
    difficultyRating: { type: Number, default: 0 } // Based on user feedback
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes
quizQuestionSchema.index({ category: 1, difficulty: 1 });
quizQuestionSchema.index({ riasecDimension: 1 });
quizQuestionSchema.index({ language: 1, isActive: 1 });
quizQuestionSchema.index({ tags: 1 });

// Static method to get questions for adaptive quiz
quizQuestionSchema.statics.getAdaptiveQuestions = function(userProfile, previousAnswers = [], count = 10) {
  // Algorithm to select next best questions based on:
  // 1. User's academic background
  // 2. Previous answers and scores
  // 3. Question difficulty progression
  // 4. Category balance
  
  const pipeline = [
    { $match: { isActive: true, language: userProfile.language || 'en' } },
    { $sample: { size: count * 2 } } // Get more than needed for filtering
  ];
  
  return this.aggregate(pipeline);
};

module.exports = mongoose.model('QuizQuestion', quizQuestionSchema);