const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../src/models/User');
const QuizQuestion = require('../src/models/QuizQuestion');
const CareerProfile = require('../src/models/CareerProfile');
const College = require('../src/models/College');
const CourseCareerMapping = require('../src/models/CourseCareerMapping');

// Connect to database
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/careerquest', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

// Sample data
const sampleUsers = [
  {
    email: 'admin@careerquest.com',
    password: 'admin123',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    profile: {
      dateOfBirth: new Date('1990-01-01'),
      gender: 'other',
      phone: '+91-9999999999',
      address: {
        city: 'New Delhi',
        state: 'Delhi',
        country: 'India',
        pincode: '110001'
      }
    },
    isEmailVerified: true
  },
  {
    email: 'student@example.com',
    password: 'student123',
    firstName: 'Priya',
    lastName: 'Sharma',
    role: 'student',
    profile: {
      dateOfBirth: new Date('2005-06-15'),
      gender: 'female',
      phone: '+91-9876543210',
      address: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        pincode: '400001'
      }
    },
    academic: {
      currentClass: '12th',
      board: 'CBSE',
      stream: 'Science',
      subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'],
      percentage: 88.5
    },
    isEmailVerified: true
  }
];

const sampleQuizQuestions = [
  // Realistic (R) questions
  {
    questionText: "I would like to work with my hands to build or repair things",
    questionTextHindi: "मैं चीजों को बनाने या मरम्मत करने के लिए अपने हाथों से काम करना चाहूंगा",
    riasecDimension: "realistic",
    difficulty: "easy",
    category: "work_preferences",
    metadata: {
      keywords: ["hands-on", "building", "repair", "mechanical"],
      relatedCareers: ["engineer", "technician", "mechanic"]
    }
  },
  {
    questionText: "I enjoy working outdoors and being close to nature",
    questionTextHindi: "मैं बाहर काम करना और प्रकृति के करीब रहना पसंद करता हूं",
    riasecDimension: "realistic",
    difficulty: "easy",
    category: "work_environment"
  },
  {
    questionText: "I prefer working with machines and tools rather than people",
    questionTextHindi: "मैं लोगों के बजाय मशीनों और उपकरणों के साथ काम करना पसंद करता हूं",
    riasecDimension: "realistic",
    difficulty: "medium",
    category: "work_preferences"
  },
  
  // Investigative (I) questions
  {
    questionText: "I enjoy solving complex mathematical problems",
    questionTextHindi: "मैं जटिल गणित की समस्याओं को हल करना पसंद करता हूं",
    riasecDimension: "investigative",
    difficulty: "easy",
    category: "problem_solving"
  },
  {
    questionText: "I like to analyze data and find patterns",
    questionTextHindi: "मैं डेटा का विश्लेषण करना और पैटर्न खोजना पसंद करता हूं",
    riasecDimension: "investigative",
    difficulty: "medium",
    category: "analytical_thinking"
  },
  {
    questionText: "I would enjoy conducting scientific research",
    questionTextHindi: "मैं वैज्ञानिक अनुसंधान करना पसंद करूंगा",
    riasecDimension: "investigative",
    difficulty: "medium",
    category: "research"
  },
  
  // Artistic (A) questions
  {
    questionText: "I enjoy expressing myself through creative activities",
    questionTextHindi: "मैं रचनात्मक गतिविधियों के माध्यम से खुद को व्यक्त करना पसंद करता हूं",
    riasecDimension: "artistic",
    difficulty: "easy",
    category: "creativity"
  },
  {
    questionText: "I like to design things that are both beautiful and functional",
    questionTextHindi: "मैं ऐसी चीजें डिज़ाइन करना पसंद करता हूं जो सुंदर और कार्यात्मक दोनों हों",
    riasecDimension: "artistic",
    difficulty: "medium",
    category: "design"
  },
  
  // Social (S) questions
  {
    questionText: "I enjoy helping others and making a positive impact",
    questionTextHindi: "मैं दूसरों की मदद करना और सकारात्मक प्रभाव डालना पसंद करता हूं",
    riasecDimension: "social",
    difficulty: "easy",
    category: "helping_others"
  },
  {
    questionText: "I would like to teach or train people",
    questionTextHindi: "मैं लोगों को पढ़ाना या प्रशिक्षित करना चाहूंगा",
    riasecDimension: "social",
    difficulty: "easy",
    category: "teaching"
  },
  {
    questionText: "I enjoy working in teams and collaborating with others",
    questionTextHindi: "मैं टीमों में काम करना और दूसरों के साथ सहयोग करना पसंद करता हूं",
    riasecDimension: "social",
    difficulty: "easy",
    category: "teamwork"
  },
  
  // Enterprising (E) questions
  {
    questionText: "I enjoy leading projects and managing teams",
    questionTextHindi: "मैं परियोजनाओं का नेतृत्व करना और टीमों का प्रबंधन करना पसंद करता हूं",
    riasecDimension: "enterprising",
    difficulty: "medium",
    category: "leadership"
  },
  {
    questionText: "I would like to start my own business",
    questionTextHindi: "मैं अपना खुद का व्यवसाय शुरू करना चाहूंगा",
    riasecDimension: "enterprising",
    difficulty: "easy",
    category: "entrepreneurship"
  },
  {
    questionText: "I enjoy persuading others and influencing decisions",
    questionTextHindi: "मैं दूसरों को मनाना और निर्णयों को प्रभावित करना पसंद करता हूं",
    riasecDimension: "enterprising",
    difficulty: "medium",
    category: "influence"
  },
  
  // Conventional (C) questions
  {
    questionText: "I prefer working with clear procedures and guidelines",
    questionTextHindi: "मैं स्पष्ट प्रक्रियाओं और दिशानिर्देशों के साथ काम करना पसंद करता हूं",
    riasecDimension: "conventional",
    difficulty: "easy",
    category: "organization"
  },
  {
    questionText: "I enjoy organizing information and maintaining records",
    questionTextHindi: "मैं जानकारी व्यवस्थित करना और रिकॉर्ड बनाए रखना पसंद करता हूं",
    riasecDimension: "conventional",
    difficulty: "easy",
    category: "data_management"
  },
  {
    questionText: "I like working with numbers and financial data",
    questionTextHindi: "मैं संख्याओं और वित्तीय डेटा के साथ काम करना पसंद करता हूं",
    riasecDimension: "conventional",
    difficulty: "medium",
    category: "numerical_analysis"
  }
];

const sampleCareerProfiles = [
  {
    title: "Software Engineer",
    description: "Design, develop, and maintain software applications and systems",
    industryType: "Technology",
    riasecProfile: {
      realistic: 20,
      investigative: 85,
      artistic: 35,
      social: 25,
      enterprising: 30,
      conventional: 40
    },
    education: {
      minimumQualification: "Bachelor's degree in Computer Science or related field",
      preferredQualifications: ["B.Tech in Computer Science", "B.E. in Information Technology", "MCA"],
      skills: ["Programming", "Problem Solving", "System Design", "Database Management"],
      certifications: ["AWS Certified", "Oracle Certified", "Microsoft Certified"]
    },
    salary: {
      fresher: { min: 300000, max: 800000 },
      experienced: { min: 800000, max: 2500000 },
      senior: { min: 2500000, max: 5000000 }
    },
    jobProspects: {
      demand: "Very High",
      growth: "15% annually",
      stability: "High",
      locations: ["Bangalore", "Hyderabad", "Mumbai", "Pune", "Chennai", "Delhi NCR"]
    },
    workEnvironment: {
      type: "Office/Remote",
      schedule: "Flexible",
      travel: "Minimal",
      teamWork: "High"
    },
    governmentOpportunities: [
      {
        sector: "Public Sector",
        positions: ["Scientist/Engineer in ISRO", "Technical Officer in Railways", "Software Developer in NIC"],
        examRequired: "GATE, Direct Recruitment"
      }
    ]
  },
  {
    title: "Doctor (MBBS)",
    description: "Diagnose and treat patients, provide medical care and health advice",
    industryType: "Healthcare",
    riasecProfile: {
      realistic: 30,
      investigative: 80,
      artistic: 15,
      social: 90,
      enterprising: 25,
      conventional: 35
    },
    education: {
      minimumQualification: "MBBS degree",
      preferredQualifications: ["MBBS", "MD/MS (Specialization)", "Fellowship"],
      skills: ["Medical Knowledge", "Patient Care", "Diagnosis", "Surgery", "Communication"],
      certifications: ["Medical Council Registration", "Specialty Board Certification"]
    },
    salary: {
      fresher: { min: 400000, max: 1000000 },
      experienced: { min: 1000000, max: 3000000 },
      senior: { min: 3000000, max: 8000000 }
    },
    jobProspects: {
      demand: "Very High",
      growth: "10% annually",
      stability: "Very High",
      locations: ["All major cities", "Rural areas (government postings)"]
    },
    workEnvironment: {
      type: "Hospital/Clinic",
      schedule: "Shift-based",
      travel: "Moderate",
      teamWork: "High"
    },
    governmentOpportunities: [
      {
        sector: "Healthcare",
        positions: ["Medical Officer", "Specialist Doctor", "Chief Medical Officer"],
        examRequired: "NEET, State Medical Services Exam"
      }
    ]
  },
  {
    title: "Civil Services Officer (IAS/IPS/IFS)",
    description: "Serve in administrative, police, or foreign services of the government",
    industryType: "Public Administration",
    riasecProfile: {
      realistic: 20,
      investigative: 65,
      artistic: 25,
      social: 85,
      enterprising: 80,
      conventional: 70
    },
    education: {
      minimumQualification: "Bachelor's degree in any discipline",
      preferredQualifications: ["Any graduation", "Post-graduation (preferred)"],
      skills: ["Leadership", "Public Administration", "Communication", "Policy Making", "Crisis Management"],
      certifications: ["UPSC Civil Services Examination"]
    },
    salary: {
      fresher: { min: 800000, max: 1200000 },
      experienced: { min: 1200000, max: 2500000 },
      senior: { min: 2500000, max: 4000000 }
    },
    jobProspects: {
      demand: "High",
      growth: "Stable",
      stability: "Very High",
      locations: ["All states and UTs", "International postings (IFS)"]
    },
    workEnvironment: {
      type: "Government Office/Field",
      schedule: "Regular with emergency duties",
      travel: "High",
      teamWork: "High"
    },
    governmentOpportunities: [
      {
        sector: "Civil Services",
        positions: ["District Collector", "Superintendent of Police", "Ambassador"],
        examRequired: "UPSC Civil Services Examination"
      }
    ]
  },
  {
    title: "Teacher/Professor",
    description: "Educate students at various levels from primary to university",
    industryType: "Education",
    riasecProfile: {
      realistic: 15,
      investigative: 60,
      artistic: 40,
      social: 95,
      enterprising: 30,
      conventional: 45
    },
    education: {
      minimumQualification: "Bachelor's degree with B.Ed",
      preferredQualifications: ["B.Ed", "M.Ed", "Ph.D (for college/university)", "Subject expertise"],
      skills: ["Teaching", "Communication", "Curriculum Development", "Student Assessment", "Classroom Management"],
      certifications: ["Teaching License", "UGC NET/SET (for college)", "TET (for schools)"]
    },
    salary: {
      fresher: { min: 250000, max: 600000 },
      experienced: { min: 600000, max: 1500000 },
      senior: { min: 1500000, max: 3000000 }
    },
    jobProspects: {
      demand: "High",
      growth: "8% annually",
      stability: "High",
      locations: ["All cities and towns", "Rural areas"]
    },
    workEnvironment: {
      type: "School/College/University",
      schedule: "Regular with vacation breaks",
      travel: "Minimal",
      teamWork: "Moderate"
    },
    governmentOpportunities: [
      {
        sector: "Education",
        positions: ["Government School Teacher", "University Professor", "Education Officer"],
        examRequired: "TET, UGC NET, State Teacher Eligibility Tests"
      }
    ]
  },
  {
    title: "Chartered Accountant (CA)",
    description: "Provide accounting, taxation, auditing and financial advisory services",
    industryType: "Finance",
    riasecProfile: {
      realistic: 10,
      investigative: 75,
      artistic: 20,
      social: 35,
      enterprising: 60,
      conventional: 90
    },
    education: {
      minimumQualification: "CA qualification from ICAI",
      preferredQualifications: ["CA", "CPA", "MBA Finance"],
      skills: ["Accounting", "Taxation", "Auditing", "Financial Analysis", "Compliance"],
      certifications: ["CA Certification", "CPA", "CFA"]
    },
    salary: {
      fresher: { min: 400000, max: 1000000 },
      experienced: { min: 1000000, max: 2500000 },
      senior: { min: 2500000, max: 6000000 }
    },
    jobProspects: {
      demand: "High",
      growth: "12% annually",
      stability: "High",
      locations: ["Mumbai", "Delhi", "Bangalore", "Chennai", "All business hubs"]
    },
    workEnvironment: {
      type: "Office/Client locations",
      schedule: "Regular with busy seasons",
      travel: "Moderate",
      teamWork: "Moderate"
    },
    governmentOpportunities: [
      {
        sector: "Finance",
        positions: ["Income Tax Officer", "Auditor in CAG", "Financial Advisor"],
        examRequired: "SSC CGL, Banking Exams, Direct Recruitment"
      }
    ]
  }
];

const sampleColleges = [
  {
    name: "Indian Institute of Technology Delhi",
    shortName: "IIT Delhi",
    type: "government",
    category: "engineering",
    establishedYear: 1961,
    location: {
      address: "Hauz Khas, New Delhi",
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      pincode: "110016",
      coordinates: {
        latitude: 28.5458,
        longitude: 77.1932
      }
    },
    contact: {
      phone: ["+91-11-2659-1341"],
      email: ["info@admin.iitd.ac.in"],
      website: "https://home.iitd.ac.in",
      fax: "+91-11-2658-1606"
    },
    courses: [
      {
        name: "Computer Science and Engineering",
        level: "B.Tech",
        duration: "4 years",
        fees: {
          tuition: { annual: 250000, total: 1000000 },
          hostel: { annual: 50000, total: 200000 }
        },
        eligibility: "JEE Advanced",
        seats: 60
      },
      {
        name: "Electrical Engineering",
        level: "B.Tech",
        duration: "4 years",
        fees: {
          tuition: { annual: 250000, total: 1000000 },
          hostel: { annual: 50000, total: 200000 }
        },
        eligibility: "JEE Advanced",
        seats: 60
      },
      {
        name: "Computer Science and Engineering",
        level: "M.Tech",
        duration: "2 years",
        fees: {
          tuition: { annual: 50000, total: 100000 },
          hostel: { annual: 30000, total: 60000 }
        },
        eligibility: "GATE",
        seats: 50
      }
    ],
    admissions: {
      process: "JEE Advanced for B.Tech, GATE for M.Tech",
      applicationStart: "2024-04-01",
      applicationEnd: "2024-05-15",
      examDate: "2024-05-28",
      counsellingStart: "2024-06-15"
    },
    rankings: {
      nirf: {
        overall: 2,
        category: 1,
        year: 2024
      },
      qs: {
        world: 197,
        india: 3,
        year: 2024
      }
    },
    placements: {
      placementPercentage: 95,
      averagePackage: 1800000,
      highestPackage: 8500000,
      medianPackage: 1500000,
      topRecruiters: ["Microsoft", "Google", "Amazon", "Goldman Sachs", "Adobe"],
      placementYear: 2024
    },
    facilities: {
      hostel: {
        available: true,
        capacity: 8000,
        type: "boys_and_girls",
        facilities: ["Wi-Fi", "Mess", "Recreation Room", "Study Room"]
      },
      library: {
        books: 450000,
        journals: 1200,
        digitalResources: true,
        timings: "24/7"
      },
      labs: {
        computerLabs: 25,
        researchLabs: 150,
        equipmentValue: 5000000000
      },
      sports: {
        indoor: ["Badminton", "Table Tennis", "Chess", "Gymnasium"],
        outdoor: ["Cricket", "Football", "Basketball", "Tennis", "Swimming"]
      },
      wifi: {
        available: true,
        coverage: "campus-wide",
        speed: "1 Gbps"
      },
      medical: {
        available: true,
        facilities: ["Hospital", "Ambulance", "Emergency Care"]
      }
    },
    accreditation: {
      naac: {
        grade: "A++",
        score: 3.92,
        validUntil: "2029-03-15"
      },
      nba: {
        accredited: true,
        programs: ["All Engineering Programs"],
        validUntil: "2027-06-30"
      }
    },
    isVerified: true,
    media: {
      logo: "/images/colleges/iit-delhi-logo.png",
      photos: ["/images/colleges/iit-delhi-1.jpg", "/images/colleges/iit-delhi-2.jpg"],
      virtualTour: "https://vtour.iitd.ac.in"
    },
    analytics: {
      views: 15000,
      searches: 5000,
      saves: 2500
    }
  },
  {
    name: "All India Institute of Medical Sciences Delhi",
    shortName: "AIIMS Delhi",
    type: "government",
    category: "medical",
    establishedYear: 1956,
    location: {
      address: "Ansari Nagar, New Delhi",
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      pincode: "110029",
      coordinates: {
        latitude: 28.5672,
        longitude: 77.2100
      }
    },
    contact: {
      phone: ["+91-11-2659-3333"],
      email: ["info@aiims.edu"],
      website: "https://www.aiims.edu",
      fax: "+91-11-2658-8641"
    },
    courses: [
      {
        name: "Bachelor of Medicine and Bachelor of Surgery",
        level: "MBBS",
        duration: "5.5 years",
        fees: {
          tuition: { annual: 5000, total: 27500 },
          hostel: { annual: 12000, total: 66000 }
        },
        eligibility: "NEET UG",
        seats: 100
      },
      {
        name: "Doctor of Medicine",
        level: "MD",
        duration: "3 years",
        fees: {
          tuition: { annual: 10000, total: 30000 },
          hostel: { annual: 15000, total: 45000 }
        },
        eligibility: "NEET PG",
        seats: 200
      }
    ],
    admissions: {
      process: "NEET UG for MBBS, NEET PG for MD/MS",
      applicationStart: "2024-02-01",
      applicationEnd: "2024-03-15",
      examDate: "2024-05-05",
      counsellingStart: "2024-07-01"
    },
    rankings: {
      nirf: {
        overall: 1,
        category: 1,
        year: 2024
      }
    },
    placements: {
      placementPercentage: 100,
      averagePackage: 1200000,
      highestPackage: 3000000,
      medianPackage: 1000000,
      topRecruiters: ["Government Hospitals", "Private Hospitals", "Medical Colleges", "Research Institutes"],
      placementYear: 2024
    },
    facilities: {
      hostel: {
        available: true,
        capacity: 2000,
        type: "boys_and_girls",
        facilities: ["Wi-Fi", "Mess", "Study Room", "Medical Facility"]
      },
      library: {
        books: 180000,
        journals: 800,
        digitalResources: true,
        timings: "24/7"
      },
      labs: {
        researchLabs: 100,
        teachingLabs: 50,
        equipmentValue: 2000000000
      },
      hospital: {
        beds: 2478,
        departments: 42,
        patients: "1000+ daily OPD"
      },
      sports: {
        indoor: ["Badminton", "Table Tennis", "Gymnasium"],
        outdoor: ["Cricket", "Football", "Basketball"]
      },
      wifi: {
        available: true,
        coverage: "campus-wide",
        speed: "500 Mbps"
      }
    },
    accreditation: {
      naac: {
        grade: "A++",
        score: 3.95,
        validUntil: "2028-12-31"
      }
    },
    isVerified: true,
    media: {
      logo: "/images/colleges/aiims-delhi-logo.png",
      photos: ["/images/colleges/aiims-delhi-1.jpg"],
      virtualTour: "https://vtour.aiims.edu"
    },
    analytics: {
      views: 20000,
      searches: 8000,
      saves: 4000
    }
  },
  {
    name: "Delhi University",
    shortName: "DU",
    type: "government",
    category: "general",
    establishedYear: 1922,
    location: {
      address: "University of Delhi, Delhi",
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      pincode: "110007",
      coordinates: {
        latitude: 28.6969,
        longitude: 77.2087
      }
    },
    contact: {
      phone: ["+91-11-2766-7725"],
      email: ["info@du.ac.in"],
      website: "https://du.ac.in",
      fax: "+91-11-2766-7942"
    },
    courses: [
      {
        name: "Bachelor of Arts",
        level: "B.A.",
        duration: "3 years",
        fees: {
          tuition: { annual: 15000, total: 45000 },
          hostel: { annual: 25000, total: 75000 }
        },
        eligibility: "12th pass",
        seats: 5000
      },
      {
        name: "Bachelor of Science",
        level: "B.Sc.",
        duration: "3 years",
        fees: {
          tuition: { annual: 20000, total: 60000 },
          hostel: { annual: 25000, total: 75000 }
        },
        eligibility: "12th pass with Science",
        seats: 3000
      },
      {
        name: "Bachelor of Commerce",
        level: "B.Com.",
        duration: "3 years",
        fees: {
          tuition: { annual: 18000, total: 54000 },
          hostel: { annual: 25000, total: 75000 }
        },
        eligibility: "12th pass",
        seats: 2000
      }
    ],
    admissions: {
      process: "Merit-based and Entrance Test",
      applicationStart: "2024-04-15",
      applicationEnd: "2024-06-30",
      examDate: "2024-07-15",
      counsellingStart: "2024-08-01"
    },
    rankings: {
      nirf: {
        overall: 12,
        category: 8,
        year: 2024
      }
    },
    placements: {
      placementPercentage: 75,
      averagePackage: 600000,
      highestPackage: 2500000,
      medianPackage: 500000,
      topRecruiters: ["TCS", "Infosys", "Wipro", "Banking Sector", "Government Jobs"],
      placementYear: 2024
    },
    facilities: {
      hostel: {
        available: true,
        capacity: 15000,
        type: "boys_and_girls",
        facilities: ["Wi-Fi", "Mess", "Recreation", "Study Hall"]
      },
      library: {
        books: 1500000,
        journals: 1500,
        digitalResources: true,
        timings: "8 AM - 10 PM"
      },
      sports: {
        indoor: ["Badminton", "Table Tennis", "Chess", "Gymnasium"],
        outdoor: ["Cricket", "Football", "Hockey", "Athletics"]
      },
      wifi: {
        available: true,
        coverage: "most areas",
        speed: "100 Mbps"
      }
    },
    accreditation: {
      naac: {
        grade: "A+",
        score: 3.62,
        validUntil: "2027-03-31"
      }
    },
    isVerified: true,
    media: {
      logo: "/images/colleges/du-logo.png",
      photos: ["/images/colleges/du-1.jpg", "/images/colleges/du-2.jpg"]
    },
    analytics: {
      views: 25000,
      searches: 10000,
      saves: 5000
    }
  }
];

const sampleCourseMappings = [
  {
    courseName: "Computer Science and Engineering",
    level: "B.Tech",
    relatedCareers: ["Software Engineer", "Data Scientist", "Product Manager"],
    skills: ["Programming", "Algorithms", "Data Structures", "Software Design"],
    prerequisites: ["Mathematics", "Physics", "Chemistry"],
    entranceExams: ["JEE Main", "JEE Advanced", "BITSAT"],
    careerOutcomes: {
      averageSalary: 800000,
      placementRate: 95,
      topRecruiters: ["Google", "Microsoft", "Amazon", "Meta"]
    }
  },
  {
    courseName: "Medicine",
    level: "MBBS",
    relatedCareers: ["Doctor (MBBS)", "Surgeon", "Medical Researcher"],
    skills: ["Medical Knowledge", "Patient Care", "Diagnosis", "Surgery"],
    prerequisites: ["Physics", "Chemistry", "Biology"],
    entranceExams: ["NEET UG"],
    careerOutcomes: {
      averageSalary: 1000000,
      placementRate: 100,
      topRecruiters: ["Hospitals", "Medical Colleges", "Research Institutes"]
    }
  },
  {
    courseName: "Arts",
    level: "B.A.",
    relatedCareers: ["Teacher/Professor", "Civil Services Officer (IAS/IPS/IFS)", "Journalist"],
    skills: ["Communication", "Critical Thinking", "Research", "Writing"],
    prerequisites: ["Any stream in 12th"],
    entranceExams: ["University specific"],
    careerOutcomes: {
      averageSalary: 400000,
      placementRate: 60,
      topRecruiters: ["Government", "NGOs", "Media Houses", "Educational Institutions"]
    }
  }
];

// Seeding functions
const seedUsers = async () => {
  try {
    await User.deleteMany({});
    
    const hashedUsers = await Promise.all(
      sampleUsers.map(async (user) => ({
        ...user,
        password: await bcrypt.hash(user.password, 12)
      }))
    );
    
    await User.insertMany(hashedUsers);
    console.log('✅ Users seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding users:', error);
  }
};

const seedQuizQuestions = async () => {
  try {
    await QuizQuestion.deleteMany({});
    await QuizQuestion.insertMany(sampleQuizQuestions);
    console.log('✅ Quiz questions seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding quiz questions:', error);
  }
};

const seedCareerProfiles = async () => {
  try {
    await CareerProfile.deleteMany({});
    await CareerProfile.insertMany(sampleCareerProfiles);
    console.log('✅ Career profiles seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding career profiles:', error);
  }
};

const seedColleges = async () => {
  try {
    await College.deleteMany({});
    await College.insertMany(sampleColleges);
    console.log('✅ Colleges seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding colleges:', error);
  }
};

const seedCourseMappings = async () => {
  try {
    await CourseCareerMapping.deleteMany({});
    await CourseCareerMapping.insertMany(sampleCourseMappings);
    console.log('✅ Course mappings seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding course mappings:', error);
  }
};

// Main seeding function
const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...');
    
    await connectDB();
    
    await seedUsers();
    await seedQuizQuestions();
    await seedCareerProfiles();
    await seedColleges();
    await seedCourseMappings();
    
    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📋 Seeded data summary:');
    console.log(`- Users: ${sampleUsers.length}`);
    console.log(`- Quiz Questions: ${sampleQuizQuestions.length}`);
    console.log(`- Career Profiles: ${sampleCareerProfiles.length}`);
    console.log(`- Colleges: ${sampleColleges.length}`);
    console.log(`- Course Mappings: ${sampleCourseMappings.length}`);
    
    console.log('\n🔐 Login credentials:');
    console.log('Admin: admin@careerquest.com / admin123');
    console.log('Student: student@example.com / student123');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
};

// Run seeding if called directly
if (require.main === module) {
  seedDatabase();
}

module.exports = {
  seedDatabase,
  seedUsers,
  seedQuizQuestions,
  seedCareerProfiles,
  seedColleges,
  seedCourseMappings
};