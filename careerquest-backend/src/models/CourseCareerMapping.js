const mongoose = require('mongoose');

const courseCareerMappingSchema = new mongoose.Schema({
  // Course Information
  courseName: {
    type: String,
    required: [true, 'Course name is required'],
    trim: true
  },
  
  level: {
    type: String,
    enum: ['diploma', 'undergraduate', 'postgraduate', 'doctorate', 'certification'],
    required: true
  },
  
  stream: {
    type: String,
    enum: ['engineering', 'medical', 'business', 'arts', 'science', 'commerce', 'law', 'agriculture'],
    required: true
  },
  
  specialization: String, // e.g., 'Computer Science', 'Mechanical', 'Cardiology'
  
  // Course Prerequisites
  prerequisites: {
    class12Subjects: [{
      subject: String, // 'Physics', 'Chemistry', 'Mathematics', etc.
      isRequired: Boolean,
      minimumMarks: Number
    }],
    
    minimumPercentage: {
      general: Number,
      obc: Number,
      sc: Number,
      st: Number
    },
    
    entranceExams: [String], // 'JEE Main', 'NEET', 'CAT', etc.
    
    preferredStream: {
      type: String,
      enum: ['science', 'commerce', 'arts', 'any']
    }
  },
  
  // Course Details
  duration: {
    years: Number,
    months: Number
  },
  
  curriculum: {
    core: [String], // Core subjects
    electives: [String], // Elective subjects
    practical: [String], // Lab/practical components
    internship: {
      required: Boolean,
      duration: String,
      semester: Number
    },
    project: {
      required: Boolean,
      duration: String,
      type: String // 'individual', 'group', 'industry'
    }
  },
  
  // Career Options
  careerOptions: [{
    careerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CareerProfile',
      required: true
    },
    
    // Probability of getting this career with this course
    probability: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    
    // Additional requirements beyond the course
    additionalRequirements: {
      certifications: [String],
      experience: String, // '0-2 years', '2-5 years', etc.
      skills: [String],
      examinations: [String] // Professional exams like CA, CFA, etc.
    },
    
    // Career progression timeline
    progression: {
      immediate: { // 0-2 years after graduation
        roles: [String],
        averageSalary: Number
      },
      
      midTerm: { // 3-7 years
        roles: [String],
        averageSalary: Number
      },
      
      longTerm: { // 8+ years
        roles: [String],
        averageSalary: Number
      }
    },
    
    // Success rate data
    statistics: {
      graduatesEntered: Number, // How many graduates enter this career
      averageTimeToEmployment: Number, // In months
      jobSatisfactionRating: Number // 1-5 scale
    }
  }],
  
  // Further Education Options
  furtherEducation: [{
    courseType: String, // 'Masters', 'MBA', 'Certification', etc.
    courseName: String,
    eligibility: String,
    duration: String,
    careerImpact: String, // How it enhances career prospects
    popularColleges: [String]
  }],
  
  // Industry Connections
  industryPartners: [{
    companyName: String,
    partnershipType: String, // 'placement', 'internship', 'research', 'curriculum'
    description: String
  }],
  
  // Skills Developed
  skillsDeveloped: {
    technical: [String],
    soft: [String],
    domain: [String], // Domain-specific skills
    tools: [String] // Software/tools proficiency
  },
  
  // Market Analysis
  marketAnalysis: {
    demandTrend: {
      type: String,
      enum: ['increasing', 'stable', 'decreasing'],
      default: 'stable'
    },
    
    saturation: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    
    emergingOpportunities: [String],
    
    geographicalDemand: [{
      region: String, // 'North India', 'South India', 'Mumbai', etc.
      demand: String, // 'High', 'Medium', 'Low'
      growthRate: Number // Annual growth percentage
    }],
    
    salaryTrends: {
      averageStarting: Number,
      growthRate: Number, // Annual salary growth percentage
      peakSalary: Number,
      lastUpdated: Date
    }
  },
  
  // Success Stories
  successStories: [{
    graduateName: String,
    graduationYear: Number,
    currentRole: String,
    company: String,
    achievement: String,
    advice: String
  }],
  
  // Data Sources and Validation
  dataSource: {
    survey: Boolean,
    industryReports: Boolean,
    alumniData: Boolean,
    governmentStats: Boolean,
    lastUpdated: Date
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  isVerified: {
    type: Boolean,
    default: false
  },
  
  // Analytics
  analytics: {
    views: { type: Number, default: 0 },
    searches: { type: Number, default: 0 },
    pathwaysGenerated: { type: Number, default: 0 }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
courseCareerMappingSchema.index({ courseName: 1, level: 1 });
courseCareerMappingSchema.index({ stream: 1, specialization: 1 });
courseCareerMappingSchema.index({ 'careerOptions.careerId': 1 });
courseCareerMappingSchema.index({ 'prerequisites.preferredStream': 1 });
courseCareerMappingSchema.index({ isActive: 1, isVerified: 1 });

// Virtual for average career probability
courseCareerMappingSchema.virtual('averageCareerProbability').get(function() {
  if (this.careerOptions && this.careerOptions.length > 0) {
    const totalProbability = this.careerOptions.reduce((sum, option) => sum + option.probability, 0);
    return totalProbability / this.careerOptions.length;
  }
  return 0;
});

// Static method to find courses by career interest
courseCareerMappingSchema.statics.findByCareerId = function(careerId) {
  return this.find({
    'careerOptions.careerId': careerId,
    isActive: true,
    isVerified: true
  })
  .populate('careerOptions.careerId')
  .sort({ 'careerOptions.probability': -1 });
};

// Static method to get pathway from class 12 stream to careers
courseCareerMappingSchema.statics.getPathwaysByStream = function(stream, class12Subjects = []) {
  const query = {
    'prerequisites.preferredStream': { $in: [stream, 'any'] },
    isActive: true,
    isVerified: true
  };
  
  // If specific subjects are provided, match them
  if (class12Subjects.length > 0) {
    query['prerequisites.class12Subjects.subject'] = { $in: class12Subjects };
  }
  
  return this.find(query)
    .populate('careerOptions.careerId')
    .sort({ 'marketAnalysis.demandTrend': -1, averageCareerProbability: -1 });
};

// Method to calculate course-career compatibility score
courseCareerMappingSchema.methods.getCompatibilityScore = function(userProfile) {
  let score = 0;
  let maxScore = 100;
  
  // Check stream compatibility (30 points)
  if (userProfile.academicHistory.stream === this.prerequisites.preferredStream || 
      this.prerequisites.preferredStream === 'any') {
    score += 30;
  }
  
  // Check subject compatibility (25 points)
  const userSubjects = userProfile.academicHistory.preferredSubjects || [];
  const requiredSubjects = this.prerequisites.class12Subjects
    .filter(sub => sub.isRequired)
    .map(sub => sub.subject);
  
  const subjectMatch = requiredSubjects.filter(subject => 
    userSubjects.some(userSub => userSub.toLowerCase().includes(subject.toLowerCase()))
  );
  
  if (requiredSubjects.length > 0) {
    score += (subjectMatch.length / requiredSubjects.length) * 25;
  } else {
    score += 25; // No specific requirements
  }
  
  // Check percentage eligibility (20 points)
  const userPercentage = userProfile.academicHistory.previousResults
    .find(result => result.exam === '12th')?.percentage || 0;
  
  const requiredPercentage = this.prerequisites.minimumPercentage?.general || 50;
  
  if (userPercentage >= requiredPercentage) {
    score += 20;
  } else if (userPercentage >= requiredPercentage * 0.9) {
    score += 15; // Close to requirement
  } else if (userPercentage >= requiredPercentage * 0.8) {
    score += 10; // Somewhat below requirement
  }
  
  // Market demand factor (15 points)
  if (this.marketAnalysis.demandTrend === 'increasing') {
    score += 15;
  } else if (this.marketAnalysis.demandTrend === 'stable') {
    score += 10;
  } else {
    score += 5;
  }
  
  // Career probability factor (10 points)
  const avgProbability = this.averageCareerProbability;
  score += (avgProbability / 100) * 10;
  
  return Math.round((score / maxScore) * 100);
};

module.exports = mongoose.model('CourseCareerMapping', courseCareerMappingSchema);