const mongoose = require('mongoose');

const collegeSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: [true, 'College name is required'],
    trim: true
  },
  
  establishedYear: Number,
  
  type: {
    type: String,
    enum: ['government', 'private', 'deemed', 'autonomous'],
    required: true
  },
  
  category: {
    type: String,
    enum: ['engineering', 'medical', 'management', 'arts', 'science', 'commerce', 'law', 'agriculture', 'pharmacy', 'architecture', 'general']
  },
  
  // Location Information
  location: {
    address: {
      type: String,
      required: true
    },
    
    city: {
      type: String,
      required: true,
      index: true
    },
    
    state: {
      type: String,
      required: true,
      index: true
    },
    
    pincode: {
      type: String,
      match: [/^\d{6}$/, 'Please enter a valid pincode']
    },
    
    coordinates: {
      latitude: {
        type: Number,
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        min: -180,
        max: 180
      }
    },
    
    nearestRailway: String,
    nearestAirport: String,
    distanceFromCity: Number // in kilometers
  },
  
  // Contact Information
  contact: {
    website: {
      type: String,
      match: [/^https?:\/\/.+/, 'Please enter a valid website URL']
    },
    
    phone: [String],
    email: [String],
    
    admissionHelpline: {
      phone: String,
      email: String,
      hours: String // e.g., "9 AM - 6 PM"
    }
  },
  
  // Courses Offered
  courses: [{
    name: {
      type: String,
      required: true
    },
    
    level: {
      type: String,
      enum: ['diploma', 'undergraduate', 'postgraduate', 'doctorate'],
      required: true
    },
    
    duration: {
      type: String,
      required: true // e.g., "4 years", "2 years"
    },
    
    specializations: [String],
    
    // Admission Details
    admission: {
      totalSeats: Number,
      
      // Quota-wise seat distribution
      seatDistribution: {
        general: Number,
        obc: Number,
        sc: Number,
        st: Number,
        ews: Number,
        female: Number,
        pwd: Number,
        nri: Number,
        management: Number
      },
      
      // Entrance exams accepted
      entranceExams: [{
        name: String, // 'JEE Main', 'NEET', 'CAT', etc.
        isRequired: Boolean,
        weight: Number, // percentage weightage
        cutoffRanks: {
          general: { min: Number, max: Number },
          obc: { min: Number, max: Number },
          sc: { min: Number, max: Number },
          st: { min: Number, max: Number }
        }
      }],
      
      // Previous year cutoffs
      cutoffs: [{
        year: Number,
        category: String,
        rank: Number,
        score: Number,
        round: String // 'Round 1', 'Round 2', etc.
      }],
      
      admissionProcess: String,
      applicationDeadline: Date,
      counselingDates: [Date]
    },
    
    // Fee Structure
    fees: {
      tuition: {
        annual: Number,
        total: Number
      },
      
      hostel: {
        annual: Number,
        type: String // 'AC', 'Non-AC', 'Mixed'
      },
      
      other: {
        admission: Number,
        development: Number,
        examination: Number,
        library: Number,
        laboratory: Number,
        caution: Number
      },
      
      scholarships: [{
        name: String,
        amount: Number,
        eligibility: String,
        type: String // 'merit', 'need-based', 'government'
      }]
    },
    
    // Academic Information
    curriculum: String,
    accreditation: [String], // NBA, NAAC, etc.
    
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Facilities
  facilities: {
    hostel: {
      available: Boolean,
      capacity: {
        boys: Number,
        girls: Number
      },
      amenities: [String] // 'Wi-Fi', 'Mess', 'Laundry', etc.
    },
    
    library: {
      books: Number,
      digitalResources: Boolean,
      studyHalls: Number,
      hours: String
    },
    
    laboratories: [{
      name: String,
      type: String, // 'Computer', 'Physics', 'Chemistry', etc.
      equipment: [String]
    }],
    
    sports: {
      indoor: [String],
      outdoor: [String],
      gymnasium: Boolean
    },
    
    medical: {
      healthCenter: Boolean,
      ambulance: Boolean,
      doctor: Boolean
    },
    
    transport: {
      busService: Boolean,
      routes: [String]
    },
    
    cafeteria: {
      available: Boolean,
      capacity: Number,
      cuisines: [String]
    },
    
    wifi: {
      available: Boolean,
      coverage: String // 'Full Campus', 'Partial', etc.
    },
    
    security: {
      cctvCoverage: Boolean,
      securityGuards: Boolean,
      gatedCampus: Boolean
    }
  },
  
  // Faculty Information
  faculty: {
    total: Number,
    phd: Number,
    visiting: Number,
    studentFacultyRatio: String, // e.g., "15:1"
    
    departments: [{
      name: String,
      faculty: Number,
      head: String
    }]
  },
  
  // Placement Statistics
  placements: {
    placementPercentage: {
      type: Number,
      min: 0,
      max: 100
    },
    
    averagePackage: Number, // in INR
    highestPackage: Number,
    medianPackage: Number,
    
    // Year-wise placement data
    statistics: [{
      year: Number,
      totalStudents: Number,
      placed: Number,
      averagePackage: Number,
      highestPackage: Number,
      topRecruiters: [String]
    }],
    
    // Top recruiting companies
    topRecruiters: [String],
    
    // Sector-wise placement
    sectors: [{
      name: String, // 'IT', 'Core', 'Finance', etc.
      percentage: Number
    }],
    
    placementCell: {
      email: String,
      phone: String,
      head: String
    }
  },
  
  // Rankings and Accreditation
  rankings: {
    nirf: {
      overall: Number,
      category: Number,
      year: Number
    },
    
    other: [{
      agency: String, // 'Times', 'Outlook', 'India Today', etc.
      rank: Number,
      category: String,
      year: Number
    }]
  },
  
  accreditation: {
    naac: {
      grade: String, // 'A++', 'A+', 'A', 'B++', etc.
      score: Number,
      validUntil: Date
    },
    
    nba: {
      accreditedPrograms: [String],
      validUntil: Date
    },
    
    aicte: {
      approved: Boolean,
      approvalNumber: String
    },
    
    ugc: {
      recognized: Boolean
    },
    
    other: [String]
  },
  
  // Student Life
  studentLife: {
    totalStudents: Number,
    
    clubs: [{
      name: String,
      category: String, // 'Technical', 'Cultural', 'Sports', etc.
      activities: [String]
    }],
    
    events: [{
      name: String,
      type: String, // 'Technical', 'Cultural', 'Sports'
      frequency: String // 'Annual', 'Semester'
    }],
    
    alumni: {
      totalAlumni: Number,
      notableAlumni: [String],
      alumniNetwork: Boolean
    }
  },
  
  // Media
  media: {
    logo: String,
    images: [String], // Campus images
    virtualTour: String, // URL to virtual tour
    brochure: String, // URL to college brochure
    videos: [String]
  },
  
  // Admission Notifications
  notifications: [{
    title: String,
    content: String,
    type: String, // 'admission', 'exam', 'result', 'general'
    date: Date,
    isActive: Boolean
  }],
  
  // Verification Status
  isVerified: {
    type: Boolean,
    default: false
  },
  
  verificationDocuments: [String],
  
  // Analytics
  analytics: {
    views: { type: Number, default: 0 },
    saves: { type: Number, default: 0 },
    searches: { type: Number, default: 0 },
    applications: { type: Number, default: 0 }
  },
  
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  
  dataSource: String, // 'manual', 'scraping', 'api', etc.
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
collegeSchema.index({ 'location.state': 1, 'location.city': 1 });
collegeSchema.index({ type: 1, category: 1 });
collegeSchema.index({ 'location.coordinates': '2dsphere' }); // For geospatial queries
collegeSchema.index({ 'courses.name': 1, 'courses.level': 1 });
collegeSchema.index({ 'placements.placementPercentage': -1 });
collegeSchema.index({ 'rankings.nirf.overall': 1 });
collegeSchema.index({ isVerified: 1 });

// Virtual for distance calculation (will be set during queries)
collegeSchema.virtual('distance');

// Static method to find nearby colleges
collegeSchema.statics.findNearby = function(latitude, longitude, maxDistance = 50000, limit = 20) {
  return this.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance // in meters
      }
    },
    isVerified: true
  })
  .limit(limit);
};

// Static method to search colleges with filters
collegeSchema.statics.searchWithFilters = function(filters) {
  let query = { isVerified: true };
  
  if (filters.state) query['location.state'] = new RegExp(filters.state, 'i');
  if (filters.city) query['location.city'] = new RegExp(filters.city, 'i');
  if (filters.type) query.type = filters.type;
  if (filters.category) query.category = filters.category;
  
  if (filters.course) {
    query['courses.name'] = new RegExp(filters.course, 'i');
  }
  
  if (filters.maxFees) {
    query['courses.fees.tuition.annual'] = { $lte: filters.maxFees };
  }
  
  if (filters.minPlacement) {
    query['placements.placementPercentage'] = { $gte: filters.minPlacement };
  }
  
  let sortOptions = {};
  if (filters.sortBy === 'ranking') {
    sortOptions['rankings.nirf.overall'] = 1;
  } else if (filters.sortBy === 'placement') {
    sortOptions['placements.placementPercentage'] = -1;
  } else if (filters.sortBy === 'fees') {
    sortOptions['courses.fees.tuition.annual'] = 1;
  }
  
  return this.find(query)
    .sort(sortOptions)
    .limit(filters.limit || 20);
};

// Method to calculate affordability score
collegeSchema.methods.getAffordabilityScore = function(familyIncome) {
  const totalFees = this.courses.reduce((min, course) => {
    const courseFees = course.fees.tuition.total || course.fees.tuition.annual * course.duration;
    return Math.min(min, courseFees);
  }, Infinity);
  
  if (totalFees === Infinity) return 0;
  
  const affordabilityRatio = totalFees / familyIncome;
  
  if (affordabilityRatio <= 0.2) return 100;
  if (affordabilityRatio <= 0.4) return 80;
  if (affordabilityRatio <= 0.6) return 60;
  if (affordabilityRatio <= 0.8) return 40;
  if (affordabilityRatio <= 1.0) return 20;
  return 0;
};

module.exports = mongoose.model('College', collegeSchema);