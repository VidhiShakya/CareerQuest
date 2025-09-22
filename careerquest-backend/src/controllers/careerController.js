const CareerProfile = require('../models/CareerProfile');
const CourseCareerMapping = require('../models/CourseCareerMapping');
const User = require('../models/User');
const logger = require('../utils/logger');

// Get career recommendations based on various factors
const getCareerRecommendations = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { 
      riasecScores, 
      academicStream, 
      currentClass, 
      subjects = [], 
      interests = [], 
      limit = 10 
    } = req.body;

    let recommendations = [];

    // Method 1: RIASEC-based recommendations (if scores provided)
    if (riasecScores) {
      const riasecMatches = await CareerProfile.findByRiasecMatch(riasecScores, limit);
      recommendations = riasecMatches.map(career => ({
        ...career,
        matchType: 'personality',
        compatibilityScore: Math.round(career.compatibilityScore)
      }));
    } 
    // Method 2: Academic profile-based recommendations
    else if (academicStream || currentClass || subjects.length > 0) {
      const query = { isActive: true, isVerified: true };
      
      // Filter by category based on academic stream
      if (academicStream) {
        const streamCategoryMap = {
          'science': ['engineering', 'medical', 'science', 'technology'],
          'commerce': ['business', 'law', 'social-service'],
          'arts': ['arts', 'media', 'education', 'social-service'],
          'vocational': ['technology', 'agriculture', 'defense']
        };
        
        if (streamCategoryMap[academicStream]) {
          query.category = { $in: streamCategoryMap[academicStream] };
        }
      }

      let careers = await CareerProfile.find(query)
        .sort({ 'analytics.views': -1, 'jobMarket.demand': -1 })
        .limit(limit * 2);

      // Calculate compatibility based on academic profile
      recommendations = careers.map(career => {
        let score = 50; // Base score

        // Stream compatibility
        if (academicStream && career.category) {
          const streamCategoryMap = {
            'science': ['engineering', 'medical', 'science', 'technology'],
            'commerce': ['business', 'law'],
            'arts': ['arts', 'media', 'education']
          };
          
          if (streamCategoryMap[academicStream]?.includes(career.category)) {
            score += 30;
          }
        }

        // Subject matching
        if (subjects.length > 0 && career.skills?.technical) {
          const subjectMatch = subjects.filter(subject => 
            career.skills.technical.some(skill => 
              skill.toLowerCase().includes(subject.toLowerCase())
            )
          );
          score += (subjectMatch.length / subjects.length) * 20;
        }

        return {
          _id: career._id,
          title: career.title,
          category: career.category,
          description: career.shortDescription || career.description.substring(0, 200),
          salaryRange: career.averageSalary,
          jobMarket: career.jobMarket,
          matchType: 'academic',
          compatibilityScore: Math.min(Math.round(score), 100)
        };
      })
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
      .slice(0, limit);
    }
    // Method 3: Get popular careers for user's class
    else {
      const query = { isActive: true, isVerified: true };
      
      // For 12th class students, focus on immediate career paths
      if (currentClass === '12th') {
        query['educationPath.minimumQualification.class12'] = { $exists: true };
      }

      const careers = await CareerProfile.find(query)
        .sort({ 'analytics.views': -1, 'jobMarket.demand': -1 })
        .limit(limit);

      recommendations = careers.map(career => ({
        _id: career._id,
        title: career.title,
        category: career.category,
        description: career.shortDescription || career.description.substring(0, 200),
        salaryRange: career.averageSalary,
        jobMarket: career.jobMarket,
        matchType: 'popular',
        compatibilityScore: 75 // Default score for popular careers
      }));
    }

    // If user is logged in, check their saved careers and update analytics
    if (userId) {
      const user = await User.findById(userId);
      const savedCareerIds = user.savedCareers.map(sc => sc.careerId.toString());
      
      recommendations = recommendations.map(career => ({
        ...career,
        isSaved: savedCareerIds.includes(career._id.toString())
      }));
      
      // Update view analytics for recommended careers
      const careerIds = recommendations.map(r => r._id);
      await CareerProfile.updateMany(
        { _id: { $in: careerIds } },
        { $inc: { 'analytics.views': 1 } }
      );
    }

    res.status(200).json({
      success: true,
      data: {
        recommendations,
        total: recommendations.length,
        filters: {
          academicStream,
          currentClass,
          subjects,
          interests
        }
      }
    });

  } catch (error) {
    logger.error('Career recommendations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error generating career recommendations'
    });
  }
};

// Get detailed career information
const getCareerDetails = async (req, res, next) => {
  try {
    const { careerId } = req.params;
    const userId = req.user?.id;

    const career = await CareerProfile.findById(careerId)
      .populate('relatedCareers', 'title category averageSalary jobMarket');

    if (!career) {
      return res.status(404).json({
        success: false,
        message: 'Career not found'
      });
    }

    // Update view count
    career.analytics.views += 1;
    await career.save();

    // Get course pathways leading to this career
    const courseMappings = await CourseCareerMapping.findByCareerId(careerId);

    // Check if user has saved this career
    let isSaved = false;
    if (userId) {
      const user = await User.findById(userId);
      isSaved = user.savedCareers.some(sc => sc.careerId.toString() === careerId);
    }

    res.status(200).json({
      success: true,
      data: {
        career: {
          ...career.toObject(),
          isSaved
        },
        pathways: courseMappings.map(mapping => ({
          courseName: mapping.courseName,
          level: mapping.level,
          duration: mapping.duration,
          probability: mapping.careerOptions.find(co => 
            co.careerId.toString() === careerId
          )?.probability || 0,
          prerequisites: mapping.prerequisites
        }))
      }
    });

  } catch (error) {
    logger.error('Get career details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching career details'
    });
  }
};

// Get career pathways (course-to-career mapping)
const getCareerPathways = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const userId = req.user?.id;

    // Get course-career mapping
    const mapping = await CourseCareerMapping.findById(courseId)
      .populate('careerOptions.careerId', 'title category description averageSalary jobMarket');

    if (!mapping) {
      return res.status(404).json({
        success: false,
        message: 'Course pathway not found'
      });
    }

    // Calculate compatibility if user is logged in
    let compatibilityScore = null;
    if (userId) {
      const user = await User.findById(userId);
      compatibilityScore = mapping.getCompatibilityScore(user);
    }

    // Format the response to match frontend expectations
    const pathwayData = {
      course: {
        name: mapping.courseName,
        level: mapping.level,
        duration: mapping.duration,
        stream: mapping.stream,
        specialization: mapping.specialization
      },
      prerequisites: mapping.prerequisites,
      careerOptions: mapping.careerOptions.map(option => ({
        career: option.careerId,
        probability: option.probability,
        progression: option.progression,
        additionalRequirements: option.additionalRequirements,
        statistics: option.statistics
      })),
      furtherEducation: mapping.furtherEducation,
      marketAnalysis: mapping.marketAnalysis,
      skillsDeveloped: mapping.skillsDeveloped,
      compatibilityScore
    };

    res.status(200).json({
      success: true,
      data: pathwayData
    });

  } catch (error) {
    logger.error('Get career pathways error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching career pathways'
    });
  }
};

// Get government job opportunities
const getGovernmentJobs = async (req, res, next) => {
  try {
    const { stream, class: userClass, examType } = req.query;
    
    let query = { 
      isActive: true, 
      isVerified: true,
      'governmentOpportunities.isAvailable': true
    };

    // Filter by stream/category
    if (stream) {
      const streamCategoryMap = {
        'science': ['engineering', 'medical', 'science', 'technology', 'defense'],
        'commerce': ['business', 'law', 'government'],
        'arts': ['arts', 'media', 'education', 'government', 'social-service']
      };
      
      if (streamCategoryMap[stream]) {
        query.category = { $in: streamCategoryMap[stream] };
      }
    }

    const careers = await CareerProfile.find(query)
      .select('title category governmentOpportunities salaryRange')
      .sort({ 'analytics.views': -1 });

    // Extract and format government opportunities
    const govJobs = [];
    careers.forEach(career => {
      if (career.governmentOpportunities?.exams) {
        career.governmentOpportunities.exams.forEach(exam => {
          // Filter by exam type if specified
          if (!examType || exam.name.toLowerCase().includes(examType.toLowerCase())) {
            govJobs.push({
              careerTitle: career.title,
              careerCategory: career.category,
              examName: exam.name,
              posts: exam.posts,
              payScale: exam.payScale,
              ageLimit: exam.ageLimit,
              frequency: exam.frequency,
              departments: career.governmentOpportunities.departments || []
            });
          }
        });
      }
    });

    // Group by exam name for better organization
    const groupedJobs = govJobs.reduce((acc, job) => {
      const examName = job.examName;
      if (!acc[examName]) {
        acc[examName] = {
          examName,
          frequency: job.frequency,
          ageLimit: job.ageLimit,
          careers: []
        };
      }
      acc[examName].careers.push({
        title: job.careerTitle,
        category: job.careerCategory,
        posts: job.posts,
        payScale: job.payScale,
        departments: job.departments
      });
      return acc;
    }, {});

    res.status(200).json({
      success: true,
      data: {
        governmentJobs: Object.values(groupedJobs),
        totalOpportunities: govJobs.length,
        filters: { stream, userClass, examType }
      }
    });

  } catch (error) {
    logger.error('Get government jobs error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching government job opportunities'
    });
  }
};

// Save/bookmark a career
const saveCareer = async (req, res, next) => {
  try {
    const { careerId } = req.params;
    const { interest = 'medium', notes = '' } = req.body;
    const userId = req.user.id;

    // Check if career exists
    const career = await CareerProfile.findById(careerId);
    if (!career) {
      return res.status(404).json({
        success: false,
        message: 'Career not found'
      });
    }

    // Check if already saved
    const user = await User.findById(userId);
    const existingSave = user.savedCareers.find(sc => sc.careerId.toString() === careerId);

    if (existingSave) {
      return res.status(400).json({
        success: false,
        message: 'Career already saved'
      });
    }

    // Add to saved careers
    user.savedCareers.push({
      careerId,
      interest,
      notes,
      savedAt: new Date()
    });

    await user.save();

    // Update career analytics
    career.analytics.saves += 1;
    await career.save();

    logger.info(`Career ${careerId} saved by user ${userId}`);

    res.status(200).json({
      success: true,
      message: 'Career saved successfully'
    });

  } catch (error) {
    logger.error('Save career error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error saving career'
    });
  }
};

// Remove saved career
const removeSavedCareer = async (req, res, next) => {
  try {
    const { careerId } = req.params;
    const userId = req.user.id;

    const user = await User.findById(userId);
    const savedIndex = user.savedCareers.findIndex(sc => sc.careerId.toString() === careerId);

    if (savedIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Saved career not found'
      });
    }

    user.savedCareers.splice(savedIndex, 1);
    await user.save();

    // Update career analytics
    await CareerProfile.findByIdAndUpdate(careerId, {
      $inc: { 'analytics.saves': -1 }
    });

    res.status(200).json({
      success: true,
      message: 'Saved career removed successfully'
    });

  } catch (error) {
    logger.error('Remove saved career error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error removing saved career'
    });
  }
};

// Get user's saved careers
const getSavedCareers = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId)
      .populate('savedCareers.careerId', 'title category description averageSalary jobMarket media')
      .select('savedCareers');

    const savedCareers = user.savedCareers
      .filter(sc => sc.careerId) // Filter out null careers (deleted careers)
      .map(sc => ({
        career: sc.careerId,
        interest: sc.interest,
        notes: sc.notes,
        savedAt: sc.savedAt
      }))
      .sort((a, b) => b.savedAt - a.savedAt);

    res.status(200).json({
      success: true,
      data: {
        savedCareers,
        total: savedCareers.length
      }
    });

  } catch (error) {
    logger.error('Get saved careers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching saved careers'
    });
  }
};

// Search careers
const searchCareers = async (req, res, next) => {
  try {
    const { 
      q, // search query
      category, 
      salaryRange, 
      demand, 
      growth,
      page = 1, 
      limit = 20 
    } = req.query;

    let query = { isActive: true, isVerified: true };

    // Text search
    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } }
      ];
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    // Demand filter
    if (demand) {
      query['jobMarket.demand'] = demand;
    }

    // Growth filter
    if (growth) {
      query['jobMarket.growth'] = growth;
    }

    // Salary range filter
    if (salaryRange) {
      const [min, max] = salaryRange.split('-').map(Number);
      if (min) query['salaryRange.entry.min'] = { $gte: min };
      if (max) query['salaryRange.entry.max'] = { $lte: max };
    }

    const skip = (page - 1) * limit;
    
    const careers = await CareerProfile.find(query)
      .select('title category description averageSalary jobMarket media analytics')
      .sort({ 'analytics.views': -1, 'jobMarket.demand': -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await CareerProfile.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        careers,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          count: careers.length,
          totalCareers: total
        }
      }
    });

  } catch (error) {
    logger.error('Search careers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error searching careers'
    });
  }
};

module.exports = {
  getCareerRecommendations,
  getCareerDetails,
  getCareerPathways,
  getGovernmentJobs,
  saveCareer,
  removeSavedCareer,
  getSavedCareers,
  searchCareers
};