# 🚀 CareerQuest - Career Exploration Platform

**Full-Stack Web Application for Career Discovery**

## 🚀 **Quick Start**
```bash
git clone https://github.com/VidhiShakya/CareerQuest.git
cd CareerQuest
npm install
npm start
```
**Demo**: http://localhost:3001 | `demo@careerquest.com` / `demo123`

## 🎯 **What This Project Does**
CareerQuest is a complete web application that helps students discover careers and colleges with personalized recommendations.

## 🛠 **How It Works (Technical Architecture)**

### **Frontend → Backend → Database Flow**
1. **User Action** (search careers) → **Frontend** (HTML/CSS/JS)
2. **API Request** → **Express.js Server** (Node.js backend)
3. **Data Query** → **JSON Files** (local database)
4. **Response** → **User Interface** (displays results)

### **Technology Stack**
- **Backend**: Node.js + Express.js (632 lines of code)
- **Frontend**: HTML5 + CSS3 + JavaScript + Tailwind CSS
- **Database**: JSON files (careers.json, colleges.json, users.json)
- **Security**: JWT authentication + bcrypt password encryption
- **APIs**: 15+ RESTful endpoints

### **Database Structure (JSON Files)**
```
data/
├── careers.json      # 6 careers with complete roadmaps
├── colleges.json     # 12+ colleges with NIRF rankings
├── users.json        # User accounts and encrypted passwords
└── timeline.json     # User goals and progress tracking
```

## ⚡ **Key Features & How They Work**

### **1. Career Explorer**
- **Frontend**: Real-time search with debounced filtering
- **Backend**: `/api/careers` endpoint with search parameters
- **Data**: 6 complete career paths with salary progression
- **Feature**: Interactive roadmaps (education → entry → mid → senior)

### **2. College Finder** 
- **Frontend**: Advanced filtering (location, fees, rankings)
- **Backend**: `/api/colleges` with NIRF ranking integration
- **Data**: 12+ colleges with official government data

### **3. Career Assessment Quiz**
- **Frontend**: Multi-step form with progress tracking
- **Backend**: `/api/quiz/submit` with recommendation algorithm
- **Security**: JWT-protected endpoint
- **Feature**: AI-powered career matching

### **4. User Authentication**
- **Frontend**: Login/register forms with validation
- **Backend**: JWT token generation and bcrypt password hashing
- **Security**: Protected routes and session management

### **5. Personal Dashboard**
- **Frontend**: Goal tracking and progress visualization
- **Backend**: `/api/timeline` for CRUD operations
- **Feature**: Personal milestone management

## 🔧 **Core API Endpoints (What Your Server Does)**

### **Career APIs**
```javascript
GET /api/careers                    // Returns all 6 careers with roadmaps
GET /api/careers/search?q=developer // Real-time search through careers
GET /api/careers/:id                // Get specific career details
GET /api/careers/:id/roadmap        // Get career progression timeline
```

### **College APIs**
```javascript
GET /api/colleges                   // All colleges with NIRF rankings
GET /api/colleges/search?q=mumbai   // Filter by location/name
GET /api/colleges/:id               // Detailed college information
```

### **Authentication APIs**
```javascript
POST /api/auth/register             // Create new user (with bcrypt encryption)
POST /api/auth/login               // Login user (returns JWT token)
POST /api/quiz/submit              // Submit quiz, get recommendations
GET /api/timeline                  // User's career goals (JWT protected)
POST /api/timeline                 // Add new goal (JWT protected)
```

## 🔐 **Security Implementation**
- **Password Encryption**: bcrypt hashing (industry standard)
- **Session Management**: JWT tokens for authentication
- **Protected Routes**: Dashboard and quiz require valid tokens
- **Input Validation**: Prevents malicious data entry
- **CORS Protection**: Controls cross-origin requests

## 📊 **Data Structure & Storage**

### **careers.json Structure**
```json
{
  "id": "ai-engineer",
  "title": "AI/ML Engineer",
  "category": "Technology", 
  "salary": {"entry": 800000, "senior": 2500000},
  "skills": ["Python", "TensorFlow", "Machine Learning"],
  "roadmap": {
    "education": "B.Tech Computer Science + AI/ML courses",
    "entry": "Junior ML Engineer (₹8-12 LPA)",
    "mid": "Senior ML Engineer (₹15-20 LPA)", 
    "senior": "Lead AI Architect (₹25+ LPA)"
  }
}
```

### **Performance Features**
- **Debounced Search**: 300ms delay for smooth real-time filtering
- **In-Memory Caching**: Frequently accessed data cached in RAM
- **Error Handling**: Graceful failure recovery without crashes
- **Async Operations**: Non-blocking file operations for better performance

## 🎯 **Presentation Quick Reference**

### **Key Numbers to Mention**
- 632 lines of server code
- 15+ API endpoints
- 6 complete career roadmaps
- 12+ colleges with verified data
- 100% offline functionality
- JWT + bcrypt security

### **Live Demo Flow**
1. **Start Server**: `npm start` → http://localhost:3001
2. **Career Search**: Type "AI Engineer" → show real-time results
3. **Roadmap View**: Click career → show progression timeline
4. **College Filter**: Search "Mumbai" → location-based results
5. **Login Demo**: Use `demo@careerquest.com` / `demo123`
6. **Mobile Test**: Resize browser → responsive design

### **Technical Questions & Answers**

**Q: How does the backend work?**
**A: Node.js server with Express.js framework. 632 lines handling 15+ API endpoints. Uses JSON files for data storage - fast, portable, zero-setup database.**

**Q: How is data stored?**
**A: JSON file system. careers.json (6 careers), colleges.json (12+ institutions), users.json (encrypted accounts). All local, no external dependencies.**

**Q: How is it secured?**
**A: JWT token authentication + bcrypt password encryption. Industry-standard security protecting user data and dashboard access.**

**Q: How does real-time search work?**
**A: Frontend sends debounced requests to /api/careers/search endpoint. Backend filters JSON data and returns matching results instantly.**

**Q: Can it scale?**
**A: Current JSON system handles hundreds of users. For thousands, easy migration to PostgreSQL/MongoDB without changing API structure.**

---

**Repository**: https://github.com/VidhiShakya/CareerQuest
**Tech Stack**: Node.js + Express.js + JSON Database + JWT Security
**Features**: Career exploration, college search, AI quiz, secure dashboard