const mongoose = require('mongoose');

const careerProfileSchema = new mongoose.Schema({
  // Basic Information
  title: {
    type: String,
    required: [true, 'Career title is required'],
    trim: true,
    unique: true
  },
  
  description: {
    type: String,
    required: [true, 'Career description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  
  shortDescription: {
    type: String,
    maxlength: [200, 'Short description cannot exceed 200 characters']
  },
  
  // Career Categories
  category: {
    type: String,
    enum: [
      'engineering', 'medical', 'business', 'arts', 'science', 
      'technology', 'education', 'government', 'defense', 
      'media', 'sports', 'agriculture', 'law', 'social-service'
    ],
    required: true
  },
  
  subcategory: String,
  
  // RIASEC Personality Match
  riasecMatch: {
    realistic: { type: Number, min: 0, max: 100, default: 0 },
    investigative: { type: Number, min: 0, max: 100, default: 0 },
    artistic: { type: Number, min: 0, max: 100, default: 0 },
    social: { type: Number, min: 0, max: 100, default: 0 },
    enterprising: { type: Number, min: 0, max: 100, default: 0 },
    conventional: { type: Number, min: 0, max: 100, default: 0 }
  },
  
  // Salary Information
  salaryRange: {
    entry: {
      min: Number, // in INR per annum
      max: Number
    },
    mid: {
      min: Number,
      max: Number
    },
    senior: {
      min: Number,
      max: Number
    },
    currency: {
      type: String,
      default: 'INR'
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  
  // Education Requirements
  educationPath: {
    requiredDegrees: [{
      level: {
        type: String,
        enum: ['diploma', 'undergraduate', 'postgraduate', 'doctorate', 'certification']
      },
      field: String, // 'Computer Science', 'Medicine', etc.
      duration: String, // '4 years', '2 years', etc.
      priority: {
        type: String,
        enum: ['essential', 'preferred', 'alternative'],
        default: 'essential'
      }
    }],
    
    alternativeRoutes: [{
      title: String,
      description: String,
      duration: String,
      certifications: [String]
    }],
    
    // Minimum academic requirements
    minimumQualification: {
      class12: {
        percentage: Number,
        requiredSubjects: [String],
        stream: {
          type: String,
          enum: ['science', 'commerce', 'arts', 'any']
        }
      },
      
      entranceExams: [{
        name: String, // 'JEE Main', 'NEET', 'CAT', etc.
        isRequired: Boolean,
        minimumScore: String,
        examDate: String,
        registrationDeadline: String
      }]
    }
  },
  
  // Skills Required
  skills: {
    technical: [String], // Programming, Lab techniques, etc.
    soft: [String], // Communication, Leadership, etc.
    certifications: [String], // Industry certifications
    tools: [String] // Software, equipment, etc.
  },
  
  // Job Market Information
  jobMarket: {
    demand: {
      type: String,
      enum: ['very-high', 'high', 'medium', 'low', 'very-low'],
      default: 'medium'
    },
    
    growth: {
      type: String,
      enum: ['rapidly-growing', 'growing', 'stable', 'declining'],
      default: 'stable'
    },
    
    // Top employment locations in India
    topLocations: [{
      city: String,
      state: String,
      opportunities: String, // 'High', 'Medium', 'Low'
      averageSalary: Number
    }],
    
    // Employment statistics
    statistics: {
      totalJobs: Number,
      annualOpenings: Number,
      unemploymentRate: Number,
      lastUpdated: Date
    }
  },
  
  // Government Opportunities
  governmentOpportunities: {
    isAvailable: {
      type: Boolean,
      default: false
    },
    
    exams: [{
      name: String, // 'UPSC', 'SSC', 'Banking', etc.
      posts: [String], // Specific job positions
      payScale: String,
      ageLimit: {
        min: Number,
        max: Number
      },
      frequency: String // 'Annual', 'Biannual', etc.
    }],
    
    departments: [String] // Railways, Defense, etc.
  },
  
  // Career Progression
  careerProgression: {
    entryLevel: {
      title: String,
      responsibilities: [String],
      experience: String // '0-2 years'
    },
    
    midLevel: {
      title: String,
      responsibilities: [String],
      experience: String // '3-7 years'
    },
    
    seniorLevel: {
      title: String,
      responsibilities: [String],
      experience: String // '8+ years'
    }
  },
  
  // Work Environment
  workEnvironment: {
    type: {
      type: String,
      enum: ['office', 'field', 'laboratory', 'hospital', 'factory', 'home', 'mixed'],
      default: 'office'
    },
    
    schedule: {
      type: String,
      enum: ['regular', 'flexible', 'shift', 'irregular'],
      default: 'regular'
    },
    
    travelRequired: {
      type: String,
      enum: ['none', 'occasional', 'frequent', 'extensive'],
      default: 'none'
    },
    
    teamWork: {
      type: String,
      enum: ['individual', 'small-team', 'large-team', 'mixed'],
      default: 'mixed'
    }
  },
  
  // Related Careers
  relatedCareers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CareerProfile'
  }],
  
  // Media and Resources
  media: {
    images: [String], // URLs to career-related images
    videos: [String], // Educational videos
    icon: String // Career icon URL
  },
  
  resources: {
    websites: [String],
    books: [String],
    courses: [String],
    professionalBodies: [String]
  },
  
  // Success Stories
  successStories: [{
    name: String,
    story: String,
    achievement: String,
    image: String
  }],
  
  // Validation and Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  isVerified: {
    type: Boolean,
    default: false
  },
  
  tags: [String],
  
  // Analytics
  analytics: {
    views: { type: Number, default: 0 },
    saves: { type: Number, default: 0 },
    quizMatches: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 }
  },
  
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
careerProfileSchema.index({ category: 1, subcategory: 1 });
careerProfileSchema.index({ 'riasecMatch.realistic': -1 });
careerProfileSchema.index({ 'riasecMatch.investigative': -1 });
careerProfileSchema.index({ 'riasecMatch.artistic': -1 });
careerProfileSchema.index({ 'riasecMatch.social': -1 });
careerProfileSchema.index({ 'riasecMatch.enterprising': -1 });
careerProfileSchema.index({ 'riasecMatch.conventional': -1 });
careerProfileSchema.index({ 'jobMarket.demand': 1, 'jobMarket.growth': 1 });
careerProfileSchema.index({ tags: 1 });
careerProfileSchema.index({ isActive: 1, isVerified: 1 });

// Virtual for average salary
careerProfileSchema.virtual('averageSalary').get(function() {
  if (this.salaryRange && this.salaryRange.entry) {
    return {
      entry: (this.salaryRange.entry.min + this.salaryRange.entry.max) / 2,
      mid: this.salaryRange.mid ? (this.salaryRange.mid.min + this.salaryRange.mid.max) / 2 : null,
      senior: this.salaryRange.senior ? (this.salaryRange.senior.min + this.salaryRange.senior.max) / 2 : null
    };
  }
  return null;
});

// Static method to find careers matching RIASEC scores
careerProfileSchema.statics.findByRiasecMatch = function(riasecScores, limit = 10) {
  // Calculate compatibility score for each career
  const pipeline = [
    {
      $match: { isActive: true, isVerified: true }
    },
    {
      $addFields: {
        compatibilityScore: {
          $add: [
            { $multiply: [riasecScores.realistic, '$riasecMatch.realistic'] },
            { $multiply: [riasecScores.investigative, '$riasecMatch.investigative'] },
            { $multiply: [riasecScores.artistic, '$riasecMatch.artistic'] },
            { $multiply: [riasecScores.social, '$riasecMatch.social'] },
            { $multiply: [riasecScores.enterprising, '$riasecMatch.enterprising'] },
            { $multiply: [riasecScores.conventional, '$riasecMatch.conventional'] }
          ]
        }
      }
    },
    {
      $sort: { compatibilityScore: -1 }
    },
    {
      $limit: limit
    }
  ];
  
  return this.aggregate(pipeline);
};

module.exports = mongoose.model('CareerProfile', careerProfileSchema);