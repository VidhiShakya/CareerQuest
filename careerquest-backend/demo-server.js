const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
  origin: ["http://localhost:8000", "http://127.0.0.1:8000"],
  credentials: true
}));
app.use(express.json());
app.use(express.static('public'));

// Mock data for demonstration
const mockUsers = [
  {
    id: '1',
    email: 'admin@careerquest.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    quizResults: [],
    savedCareers: [],
    savedColleges: []
  },
  {
    id: '2',
    email: 'student@example.com',
    firstName: 'Priya',
    lastName: 'Sharma',
    role: 'student',
    quizResults: [{
      riasecProfile: {
        realistic: 20,
        investigative: 85,
        artistic: 35,
        social: 75,
        enterprising: 60,
        conventional: 40
      },
      completedAt: new Date()
    }],
    savedCareers: [],
    savedColleges: []
  }
];

const mockCareers = [
  {
    id: '1',
    title: 'Software Engineer',
    industryType: 'Technology',
    description: 'Design, develop, and maintain software applications',
    riasecProfile: { realistic: 20, investigative: 85, artistic: 35, social: 25, enterprising: 30, conventional: 40 },
    salary: { fresher: { min: 300000, max: 800000 } },
    jobProspects: { demand: 'Very High', growth: '15% annually' }
  },
  {
    id: '2',
    title: 'Doctor (MBBS)',
    industryType: 'Healthcare',
    description: 'Diagnose and treat patients, provide medical care',
    riasecProfile: { realistic: 30, investigative: 80, artistic: 15, social: 90, enterprising: 25, conventional: 35 },
    salary: { fresher: { min: 400000, max: 1000000 } },
    jobProspects: { demand: 'Very High', growth: '10% annually' }
  },
  {
    id: '3',
    title: 'Civil Services Officer',
    industryType: 'Public Administration',
    description: 'Serve in administrative services of the government',
    riasecProfile: { realistic: 20, investigative: 65, artistic: 25, social: 85, enterprising: 80, conventional: 70 },
    salary: { fresher: { min: 800000, max: 1200000 } },
    jobProspects: { demand: 'High', growth: 'Stable' }
  }
];

const mockColleges = [
  {
    id: '1',
    name: 'Indian Institute of Technology Delhi',
    shortName: 'IIT Delhi',
    type: 'government',
    category: 'engineering',
    location: { city: 'New Delhi', state: 'Delhi' },
    rankings: { nirf: { overall: 2 } },
    placements: { placementPercentage: 95, averagePackage: 1800000 }
  },
  {
    id: '2',
    name: 'All India Institute of Medical Sciences Delhi',
    shortName: 'AIIMS Delhi',
    type: 'government',
    category: 'medical',
    location: { city: 'New Delhi', state: 'Delhi' },
    rankings: { nirf: { overall: 1 } },
    placements: { placementPercentage: 100, averagePackage: 1200000 }
  }
];

const mockQuizQuestions = [
  {
    id: '1',
    questionText: 'I would like to work with my hands to build or repair things',
    riasecDimension: 'realistic',
    options: [
      { text: 'Strongly Disagree', value: 1 },
      { text: 'Disagree', value: 2 },
      { text: 'Neutral', value: 3 },
      { text: 'Agree', value: 4 },
      { text: 'Strongly Agree', value: 5 }
    ]
  },
  {
    id: '2',
    questionText: 'I enjoy solving complex mathematical problems',
    riasecDimension: 'investigative',
    options: [
      { text: 'Strongly Disagree', value: 1 },
      { text: 'Disagree', value: 2 },
      { text: 'Neutral', value: 3 },
      { text: 'Agree', value: 4 },
      { text: 'Strongly Agree', value: 5 }
    ]
  },
  {
    id: '3',
    questionText: 'I enjoy expressing myself through creative activities',
    riasecDimension: 'artistic',
    options: [
      { text: 'Strongly Disagree', value: 1 },
      { text: 'Disagree', value: 2 },
      { text: 'Neutral', value: 3 },
      { text: 'Agree', value: 4 },
      { text: 'Strongly Agree', value: 5 }
    ]
  }
];

// Mock authentication middleware
const mockAuth = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token === 'mock-admin-token') {
    req.user = mockUsers[0];
    next();
  } else if (token === 'mock-student-token') {
    req.user = mockUsers[1];
    next();
  } else {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
};

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'CareerQuest Demo API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0-demo'
  });
});

// Authentication routes
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email === 'admin@careerquest.com' && password === 'admin123') {
    return res.json({
      success: true,
      data: {
        token: 'mock-admin-token',
        user: { ...mockUsers[0], password: undefined }
      }
    });
  } else if (email === 'student@example.com' && password === 'student123') {
    return res.json({
      success: true,
      data: {
        token: 'mock-student-token',
        user: { ...mockUsers[1], password: undefined }
      }
    });
  } else {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { email, firstName, lastName } = req.body;
  
  res.json({
    success: true,
    message: 'User registered successfully (demo mode)',
    data: {
      user: { id: Date.now().toString(), email, firstName, lastName }
    }
  });
});

// User profile routes
app.get('/api/user/profile', mockAuth, (req, res) => {
  res.json({
    success: true,
    data: req.user
  });
});

// Quiz routes
app.get('/api/quiz/questions', (req, res) => {
  res.json({
    success: true,
    data: {
      questions: mockQuizQuestions,
      total: mockQuizQuestions.length
    }
  });
});

app.post('/api/quiz/submit', mockAuth, (req, res) => {
  const { answers } = req.body;
  
  // Calculate RIASEC scores based on answers
  const riasecProfile = {
    realistic: Math.floor(Math.random() * 40) + 20,
    investigative: Math.floor(Math.random() * 40) + 60,
    artistic: Math.floor(Math.random() * 30) + 20,
    social: Math.floor(Math.random() * 40) + 40,
    enterprising: Math.floor(Math.random() * 35) + 30,
    conventional: Math.floor(Math.random() * 25) + 25
  };

  res.json({
    success: true,
    data: {
      riasecProfile,
      completedAt: new Date(),
      recommendations: mockCareers.slice(0, 3)
    }
  });
});

// Career routes
app.get('/api/careers', (req, res) => {
  const { search, industry, page = 1, limit = 10 } = req.query;
  let filteredCareers = [...mockCareers];
  
  if (search) {
    filteredCareers = filteredCareers.filter(career => 
      career.title.toLowerCase().includes(search.toLowerCase()) ||
      career.description.toLowerCase().includes(search.toLowerCase())
    );
  }
  
  if (industry) {
    filteredCareers = filteredCareers.filter(career => 
      career.industryType.toLowerCase() === industry.toLowerCase()
    );
  }

  res.json({
    success: true,
    data: {
      careers: filteredCareers,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(filteredCareers.length / parseInt(limit)),
        count: filteredCareers.length
      }
    }
  });
});

app.post('/api/careers/recommendations', mockAuth, (req, res) => {
  const recommendations = mockCareers.map(career => ({
    career,
    matchScore: Math.floor(Math.random() * 30) + 70,
    reasons: ['Based on your quiz results', 'Matches your interests', 'Good growth prospects']
  }));

  res.json({
    success: true,
    data: { recommendations }
  });
});

// College routes
app.get('/api/colleges/search', (req, res) => {
  const { state, city, type, page = 1, limit = 10 } = req.query;
  let filteredColleges = [...mockColleges];
  
  if (state) {
    filteredColleges = filteredColleges.filter(college => 
      college.location.state.toLowerCase().includes(state.toLowerCase())
    );
  }
  
  if (city) {
    filteredColleges = filteredColleges.filter(college => 
      college.location.city.toLowerCase().includes(city.toLowerCase())
    );
  }
  
  if (type) {
    filteredColleges = filteredColleges.filter(college => 
      college.type.toLowerCase() === type.toLowerCase()
    );
  }

  res.json({
    success: true,
    data: {
      colleges: filteredColleges,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(filteredColleges.length / parseInt(limit)),
        count: filteredColleges.length
      }
    }
  });
});

app.get('/api/colleges/:collegeId', (req, res) => {
  const { collegeId } = req.params;
  const college = mockColleges.find(c => c.id === collegeId);
  
  if (!college) {
    return res.status(404).json({
      success: false,
      message: 'College not found'
    });
  }

  res.json({
    success: true,
    data: { college }
  });
});

// Timeline routes
app.get('/api/timeline', mockAuth, (req, res) => {
  const mockEvents = [
    {
      id: '1',
      title: 'JEE Main 2024',
      date: '2024-01-24',
      type: 'exam',
      category: 'exams',
      priority: 'high'
    },
    {
      id: '2',
      title: 'NEET UG 2024',
      date: '2024-05-05',
      type: 'exam',
      category: 'exams',
      priority: 'high'
    }
  ];

  res.json({
    success: true,
    data: {
      upcoming: { exams: mockEvents, applications: [], milestones: [], deadlines: [] },
      past: { exams: [], applications: [], milestones: [], deadlines: [] },
      stats: { totalEvents: mockEvents.length, upcomingEvents: mockEvents.length }
    }
  });
});

// Serve frontend files
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'front', 'index.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'front', 'dashboard.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'front', 'login.html'));
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    availableEndpoints: [
      'GET /api/health',
      'POST /api/auth/login',
      'POST /api/auth/register',
      'GET /api/user/profile',
      'GET /api/quiz/questions',
      'POST /api/quiz/submit',
      'GET /api/careers',
      'POST /api/careers/recommendations',
      'GET /api/colleges/search',
      'GET /api/colleges/:collegeId',
      'GET /api/timeline'
    ]
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 CareerQuest Demo Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
  console.log(`📝 Login credentials:`);
  console.log(`   Admin: admin@careerquest.com / admin123`);
  console.log(`   Student: student@example.com / student123`);
  console.log(`🔗 Available API endpoints: http://localhost:${PORT}/api/health`);
});

module.exports = app;