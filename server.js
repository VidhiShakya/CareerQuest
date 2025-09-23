const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = 'careerquest-secret-key-2025';

// File-based storage paths
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const QUIZ_FILE = path.join(DATA_DIR, 'quiz_responses.json');
const TIMELINE_FILE = path.join(DATA_DIR, 'timeline.json');
const COLLEGES_FILE = path.join(DATA_DIR, 'colleges.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// File storage utilities
function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR);
    }
}

function readJSONFile(filepath, defaultValue = []) {
    try {
        if (fs.existsSync(filepath)) {
            return JSON.parse(fs.readFileSync(filepath, 'utf8'));
        }
        return defaultValue;
    } catch (error) {
        console.error(`Error reading ${filepath}:`, error);
        return defaultValue;
    }
}

function writeJSONFile(filepath, data) {
    try {
        fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error(`Error writing ${filepath}:`, error);
        return false;
    }
}

// Initialize storage
function initializeStorage() {
    ensureDataDir();
    
    // Initialize users file with demo user
    const users = readJSONFile(USERS_FILE, []);
    const demoUser = users.find(u => u.email === 'demo@careerquest.com');
    
    if (!demoUser) {
        const hashedPassword = bcrypt.hashSync('demo123', 10);
        users.push({
            id: Date.now(),
            email: 'demo@careerquest.com',
            password: hashedPassword,
            name: 'Demo User',
            role: 'student',
            created_at: new Date().toISOString()
        });
        writeJSONFile(USERS_FILE, users);
        console.log('✅ Demo user created: demo@careerquest.com / demo123');
    }
    
    // Initialize other files
    readJSONFile(QUIZ_FILE, []);
    readJSONFile(TIMELINE_FILE, []);
}

// Authentication middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
}

// Mock Data
const careers = [
    {
        id: 1,
        title: "Software Engineer",
        description: "Design and develop software applications",
        requirements: ["Programming", "Problem Solving", "Computer Science"],
        salary: "$70,000 - $150,000",
        growth: "22% (Much faster than average)"
    },
    {
        id: 2,
        title: "Data Scientist",
        description: "Analyze complex data to help organizations make decisions",
        requirements: ["Statistics", "Programming", "Machine Learning"],
        salary: "$80,000 - $160,000",
        growth: "31% (Much faster than average)"
    },
    {
        id: 3,
        title: "UX Designer",
        description: "Design user experiences for digital products",
        requirements: ["Design Thinking", "Prototyping", "User Research"],
        salary: "$60,000 - $130,000",
        growth: "13% (Faster than average)"
    }
];

const colleges = [
    {
        id: 1,
        name: "MIT",
        location: "Cambridge, MA",
        programs: ["Computer Science", "Engineering", "Data Science"],
        ranking: 1,
        tuition: "$53,450"
    },
    {
        id: 2,
        name: "Stanford University",
        location: "Stanford, CA",
        programs: ["Computer Science", "Engineering", "Business"],
        ranking: 2,
        tuition: "$56,169"
    },
    {
        id: 3,
        name: "Carnegie Mellon",
        location: "Pittsburgh, PA",
        programs: ["Computer Science", "Robotics", "AI"],
        ranking: 3,
        tuition: "$57,560"
    }
];

// Routes

// Serve main pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/colleges', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'colleges.html'));
});

app.get('/quiz', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'quiz.html'));
});

app.get('/careers', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'careers.html'));
});

app.get('/settings', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'settings.html'));
});

// API Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'CareerQuest API is running',
        timestamp: new Date().toISOString(),
        database: 'JSON file storage',
        version: '2.0.0'
    });
});

// Authentication
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password, name } = req.body;

        if (!email || !password || !name) {
            return res.status(400).json({ error: 'All fields required' });
        }

        // Check if user exists
        const users = readJSONFile(USERS_FILE, []);
        const existingUser = users.find(u => u.email === email);
        if (existingUser) {
            return res.status(409).json({ error: 'User already exists' });
        }

        // Hash password and create user
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: Date.now(),
            email,
            password: hashedPassword,
            name,
            role: 'student',
            created_at: new Date().toISOString()
        };
        
        users.push(newUser);
        writeJSONFile(USERS_FILE, users);

        // Generate token
        const token = jwt.sign(
            { userId: newUser.id, email, name },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            message: 'User created successfully',
            token,
            user: { id: newUser.id, email, name }
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password required' });
        }

        // Find user
        const users = readJSONFile(USERS_FILE, []);
        const user = users.find(u => u.email === email);
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Check password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate token
        const token = jwt.sign(
            { userId: user.id, email: user.email, name: user.name },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: { id: user.id, email: user.email, name: user.name }
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Quiz
app.post('/api/quiz/submit', authenticateToken, (req, res) => {
    try {
        const { responses } = req.body;
        const userId = req.user.userId;

        // Simple career matching logic
        let recommendedCareer = careers[0]; // Default to Software Engineer
        
        if (responses && responses.length > 0) {
            const interests = responses.join(' ').toLowerCase();
            if (interests.includes('data') || interests.includes('analysis')) {
                recommendedCareer = careers[1]; // Data Scientist
            } else if (interests.includes('design') || interests.includes('user')) {
                recommendedCareer = careers[2]; // UX Designer
            }
        }

        // Save quiz response
        const quizResponses = readJSONFile(QUIZ_FILE, []);
        quizResponses.push({
            id: Date.now(),
            user_id: userId,
            responses: JSON.stringify(responses),
            result: JSON.stringify(recommendedCareer),
            created_at: new Date().toISOString()
        });
        writeJSONFile(QUIZ_FILE, quizResponses);

        res.json({
            message: 'Quiz completed',
            result: recommendedCareer,
            recommendations: [recommendedCareer]
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Careers
app.get('/api/careers', (req, res) => {
    try {
        const { search, category, skill, minSalary, maxSalary } = req.query;
        let careers = readJSONFile(path.join(DATA_DIR, 'careers.json'), []);

        // Apply search filters
        if (search) {
            const searchTerm = search.toLowerCase();
            careers = careers.filter(career => 
                career.title.toLowerCase().includes(searchTerm) ||
                career.description.toLowerCase().includes(searchTerm) ||
                career.skills.some(skill => skill.toLowerCase().includes(searchTerm))
            );
        }

        if (category) {
            careers = careers.filter(career => 
                career.category.toLowerCase() === category.toLowerCase()
            );
        }

        if (skill) {
            careers = careers.filter(career => 
                career.skills.some(s => s.toLowerCase().includes(skill.toLowerCase()))
            );
        }

        if (minSalary || maxSalary) {
            careers = careers.filter(career => {
                const entrySalary = career.salaryRange.entry;
                const midSalary = career.salaryRange.mid;
                
                let meetsCriteria = true;
                
                if (minSalary) {
                    meetsCriteria = meetsCriteria && (entrySalary >= parseInt(minSalary) || midSalary >= parseInt(minSalary));
                }
                
                if (maxSalary) {
                    meetsCriteria = meetsCriteria && (entrySalary <= parseInt(maxSalary) || midSalary <= parseInt(maxSalary));
                }
                
                return meetsCriteria;
            });
        }

        res.json(careers);
    } catch (error) {
        console.error('Error fetching careers:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/careers/:id', (req, res) => {
    try {
        const careers = readJSONFile(path.join(DATA_DIR, 'careers.json'), []);
        const career = careers.find(c => c.id === req.params.id);
        
        if (!career) {
            return res.status(404).json({ error: 'Career not found' });
        }
        
        res.json(career);
    } catch (error) {
        console.error('Error fetching career details:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/careers/:id/roadmap', (req, res) => {
    try {
        const careers = readJSONFile(path.join(DATA_DIR, 'careers.json'), []);
        const career = careers.find(c => c.id === req.params.id);
        
        if (!career) {
            return res.status(404).json({ error: 'Career not found' });
        }
        
        res.json({
            careerId: career.id,
            title: career.title,
            roadmap: career.roadmap,
            entranceExams: career.entranceExams,
            certifications: career.certifications
        });
    } catch (error) {
        console.error('Error fetching career roadmap:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/careers/categories', (req, res) => {
    try {
        const careers = readJSONFile(path.join(DATA_DIR, 'careers.json'), []);
        const categories = [...new Set(careers.map(career => career.category))];
        res.json(categories);
    } catch (error) {
        console.error('Error fetching career categories:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/entrance-exams', (req, res) => {
    try {
        const careers = readJSONFile(path.join(DATA_DIR, 'careers.json'), []);
        const allExams = careers.flatMap(career => career.entranceExams || []);
        
        // Remove duplicates based on exam name
        const uniqueExams = allExams.filter((exam, index, self) => 
            index === self.findIndex(e => e.name === exam.name)
        );
        
        // Sort by nearest date
        const upcomingExams = uniqueExams.filter(exam => 
            exam.dates && exam.dates.length > 0
        ).sort((a, b) => {
            const dateA = new Date(a.dates[0]);
            const dateB = new Date(b.dates[0]);
            return dateA - dateB;
        });
        
        res.json(upcomingExams);
    } catch (error) {
        console.error('Error fetching entrance exams:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Colleges
// Colleges API
app.get('/api/colleges', (req, res) => {
    try {
        const { search, type, state, minRanking, maxRanking } = req.query;
        let colleges = readJSONFile(COLLEGES_FILE, []);

        // Apply filters
        if (search) {
            const searchTerm = search.toLowerCase();
            colleges = colleges.filter(college => 
                college.name.toLowerCase().includes(searchTerm) ||
                college.location.city.toLowerCase().includes(searchTerm) ||
                college.location.state.toLowerCase().includes(searchTerm) ||
                college.specializations.some(spec => spec.toLowerCase().includes(searchTerm))
            );
        }

        if (type) {
            colleges = colleges.filter(college => 
                college.type.toLowerCase() === type.toLowerCase()
            );
        }

        if (state) {
            colleges = colleges.filter(college => 
                college.location.state.toLowerCase().includes(state.toLowerCase())
            );
        }

        if (minRanking) {
            colleges = colleges.filter(college => 
                college.nirfRanking.overall >= parseInt(minRanking)
            );
        }

        if (maxRanking) {
            colleges = colleges.filter(college => 
                college.nirfRanking.overall <= parseInt(maxRanking)
            );
        }

        res.json(colleges);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/colleges/:id', (req, res) => {
    try {
        const colleges = readJSONFile(COLLEGES_FILE, []);
        const college = colleges.find(c => c.id === parseInt(req.params.id));
        
        if (!college) {
            return res.status(404).json({ error: 'College not found' });
        }
        
        res.json(college);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/colleges/search', (req, res) => {
    try {
        const { program, location, ranking } = req.query;
        let colleges = readJSONFile(COLLEGES_FILE, []);

        if (program) {
            colleges = colleges.filter(c => 
                c.specializations.some(p => p.toLowerCase().includes(program.toLowerCase())) ||
                c.courses.some(course => course.toLowerCase().includes(program.toLowerCase()))
            );
        }

        if (location) {
            colleges = colleges.filter(c => 
                c.location.city.toLowerCase().includes(location.toLowerCase()) ||
                c.location.state.toLowerCase().includes(location.toLowerCase())
            );
        }

        if (ranking) {
            colleges = colleges.filter(c => 
                c.nirfRanking.overall <= parseInt(ranking)
            );
        }

        res.json(colleges);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Timeline/Goals
app.get('/api/timeline', authenticateToken, (req, res) => {
    try {
        const timeline = readJSONFile(TIMELINE_FILE, []);
        const userGoals = timeline.filter(g => g.user_id === req.user.userId);
        res.json(userGoals);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/timeline', authenticateToken, (req, res) => {
    try {
        const { title, description, target_date } = req.body;
        const userId = req.user.userId;

        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        const timeline = readJSONFile(TIMELINE_FILE, []);
        const newGoal = {
            id: Date.now(),
            user_id: userId,
            title,
            description,
            target_date,
            status: 'pending',
            created_at: new Date().toISOString()
        };
        
        timeline.push(newGoal);
        writeJSONFile(TIMELINE_FILE, timeline);

        res.status(201).json(newGoal);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

app.put('/api/timeline/:id', authenticateToken, (req, res) => {
    try {
        const { status } = req.body;
        const goalId = parseInt(req.params.id);
        const userId = req.user.userId;

        const timeline = readJSONFile(TIMELINE_FILE, []);
        const goalIndex = timeline.findIndex(g => g.id === goalId && g.user_id === userId);
        
        if (goalIndex === -1) {
            return res.status(404).json({ error: 'Goal not found' });
        }

        timeline[goalIndex].status = status;
        writeJSONFile(TIMELINE_FILE, timeline);

        res.json(timeline[goalIndex]);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// User profile
app.get('/api/user/profile', authenticateToken, (req, res) => {
    try {
        const users = readJSONFile(USERS_FILE, []);
        const user = users.find(u => u.id === req.user.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        const { password, ...userProfile } = user;
        res.json(userProfile);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// User Settings APIs
// GET /api/user/settings - fetch current user details
app.get('/api/user/settings', authenticateToken, (req, res) => {
    try {
        const users = readJSONFile(USERS_FILE, []);
        const user = users.find(u => u.id === req.user.userId);
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        const userSettings = {
            id: user.id,
            name: user.name || '',
            email: user.email,
            profileImage: user.profileImage || ''
        };
        
        res.json({
            success: true,
            message: 'Settings retrieved successfully',
            data: userSettings
        });
    } catch (error) {
        console.error('Error fetching user settings:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error while fetching settings' 
        });
    }
});

// PUT /api/user/settings - update user details
app.put('/api/user/settings', authenticateToken, (req, res) => {
    try {
        const { name, profileImage } = req.body;
        
        // Validation
        if (!name || typeof name !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Name is required and must be a string'
            });
        }
        
        if (name.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'Name must be 50 characters or less'
            });
        }
        
        if (profileImage && typeof profileImage !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Profile image must be a valid URL string'
            });
        }
        
        // Read users
        const users = readJSONFile(USERS_FILE, []);
        const userIndex = users.findIndex(u => u.id === req.user.userId);
        
        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Update user data
        users[userIndex].name = name.trim();
        users[userIndex].profileImage = profileImage ? profileImage.trim() : '';
        users[userIndex].updated_at = new Date().toISOString();
        
        // Save to file
        if (!writeJSONFile(USERS_FILE, users)) {
            return res.status(500).json({
                success: false,
                message: 'Failed to save user settings'
            });
        }
        
        // Return updated user data
        const updatedUserData = {
            id: users[userIndex].id,
            name: users[userIndex].name,
            email: users[userIndex].email,
            profileImage: users[userIndex].profileImage
        };
        
        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: updatedUserData
        });
        
    } catch (error) {
        console.error('Error updating user settings:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while updating settings'
        });
    }
});

// Initialize storage and start server
initializeStorage();

app.listen(PORT, () => {
    console.log(`🚀 CareerQuest Unified Server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🌐 Main site: http://localhost:${PORT}`);
    console.log(`🔑 Demo login: demo@careerquest.com / demo123`);
    console.log(`💾 Database: JSON file storage`);
    console.log(`📁 Data directory: ${DATA_DIR}`);
});

module.exports = app;