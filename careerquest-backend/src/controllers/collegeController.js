const College = require('../models/College');
const User = require('../models/User');
const logger = require('../utils/logger');

// Search colleges with various filters
const searchColleges = async (req, res, next) => {
  try {
    const {
      state,
      city,
      type,
      category,
      course,
      maxFees,
      minPlacement,
      sortBy,
      page,
      limit,
      latitude,
      longitude,
      radius
    } = req.query;

    let query = { isVerified: true };
    let sort = {};

    // Location filters
    if (state) {
      query['location.state'] = new RegExp(state, 'i');
    }
    if (city) {
      query['location.city'] = new RegExp(city, 'i');
    }

    // Type and category filters
    if (type) {
      query.type = type;
    }
    if (category) {
      query.category = category;
    }

    // Course filter
    if (course) {
      query['courses.name'] = new RegExp(course, 'i');
    }

    // Fees filter
    if (maxFees) {
      query['courses.fees.tuition.annual'] = { $lte: parseInt(maxFees) };
    }

    // Placement filter
    if (minPlacement) {
      query['placements.placementPercentage'] = { $gte: parseInt(minPlacement) };
    }

    // Geospatial search for nearby colleges
    if (latitude && longitude) {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      const radiusInMeters = (radius || 50) * 1000; // Convert km to meters

      query['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          $maxDistance: radiusInMeters
        }
      };
    }

    // Sorting
    switch (sortBy) {
      case 'ranking':
        sort = { 'rankings.nirf.overall': 1, 'rankings.nirf.category': 1 };
        break;
      case 'placement':
        sort = { 'placements.placementPercentage': -1 };
        break;
      case 'fees':
        sort = { 'courses.fees.tuition.annual': 1 };
        break;
      case 'name':
        sort = { name: 1 };
        break;
      default:
        sort = { 'rankings.nirf.overall': 1, 'analytics.views': -1 };
    }

    const skip = (page - 1) * limit;

    // Execute search
    const colleges = await College.find(query)
      .select(`
        name type category location.city location.state establishedYear
        courses.name courses.level courses.fees.tuition.annual
        placements.placementPercentage placements.averagePackage
        rankings.nirf facilities.hostel.available
        media.logo analytics.views
      `)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await College.countDocuments(query);

    // Update search analytics
    const collegeIds = colleges.map(c => c._id);
    await College.updateMany(
      { _id: { $in: collegeIds } },
      { $inc: { 'analytics.searches': 1 } }
    );

    res.status(200).json({
      success: true,
      data: {
        colleges: colleges.map(college => ({
          ...college.toObject(),
          // Calculate distance if coordinates provided
          ...(latitude && longitude && college.location.coordinates && {
            distance: calculateDistance(
              latitude, longitude,
              college.location.coordinates.latitude,
              college.location.coordinates.longitude
            )
          })
        })),
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          count: colleges.length,
          totalColleges: total
        },
        filters: {
          state, city, type, category, course, maxFees, minPlacement, sortBy
        }
      }
    });

  } catch (error) {
    logger.error('Search colleges error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error searching colleges'
    });
  }
};

// Find nearby colleges using GPS coordinates
const findNearbyColleges = async (req, res, next) => {
  try {
    const { latitude, longitude, radius = 50, limit = 20 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const radiusInMeters = parseInt(radius) * 1000; // Convert km to meters

    const colleges = await College.findNearby(lat, lng, radiusInMeters, limit);

    // Calculate exact distances and add to response
    const collegesWithDistance = colleges.map(college => {
      const distance = college.location.coordinates ? 
        calculateDistance(
          lat, lng,
          college.location.coordinates.latitude,
          college.location.coordinates.longitude
        ) : null;

      return {
        ...college.toObject(),
        distance
      };
    });

    res.status(200).json({
      success: true,
      data: {
        colleges: collegesWithDistance,
        center: { latitude: lat, longitude: lng },
        radius: parseInt(radius),
        total: colleges.length
      }
    });

  } catch (error) {
    logger.error('Find nearby colleges error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error finding nearby colleges'
    });
  }
};

// Get detailed college information
const getCollegeDetails = async (req, res, next) => {
  try {
    const { collegeId } = req.params;
    const userId = req.user?.id;

    const college = await College.findById(collegeId);

    if (!college) {
      return res.status(404).json({
        success: false,
        message: 'College not found'
      });
    }

    // Update view count
    college.analytics.views += 1;
    await college.save();

    // Check if user has bookmarked this college
    let isBookmarked = false;
    if (userId) {
      const user = await User.findById(userId);
      isBookmarked = user.savedColleges.some(sc => sc.collegeId.toString() === collegeId);
    }

    // Get similar colleges (same state, type, category)
    const similarColleges = await College.find({
      _id: { $ne: collegeId },
      'location.state': college.location.state,
      type: college.type,
      category: college.category,
      isVerified: true
    })
    .select('name location.city placements.placementPercentage rankings.nirf.overall')
    .limit(5);

    res.status(200).json({
      success: true,
      data: {
        college: {
          ...college.toObject(),
          isBookmarked
        },
        similarColleges
      }
    });

  } catch (error) {
    logger.error('Get college details error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching college details'
    });
  }
};

// Compare multiple colleges
const compareColleges = async (req, res, next) => {
  try {
    const { collegeIds } = req.body;

    if (!collegeIds || collegeIds.length < 2 || collegeIds.length > 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide 2-5 college IDs for comparison'
      });
    }

    const colleges = await College.find({
      _id: { $in: collegeIds },
      isVerified: true
    })
    .select(`
      name type category location.state location.city establishedYear
      courses placements rankings accreditation facilities
      fees contact media.logo
    `);

    if (colleges.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No colleges found for comparison'
      });
    }

    // Structure comparison data
    const comparison = {
      colleges: colleges.map(college => ({
        id: college._id,
        name: college.name,
        type: college.type,
        category: college.category,
        location: `${college.location.city}, ${college.location.state}`,
        established: college.establishedYear,
        logo: college.media?.logo,
        
        // Academic information
        totalCourses: college.courses?.length || 0,
        coursesOffered: college.courses?.map(c => ({
          name: c.name,
          level: c.level,
          fees: c.fees?.tuition?.annual
        })) || [],
        
        // Placements
        placementRate: college.placements?.placementPercentage,
        averagePackage: college.placements?.averagePackage,
        highestPackage: college.placements?.highestPackage,
        topRecruiters: college.placements?.topRecruiters?.slice(0, 5) || [],
        
        // Rankings
        nirfRanking: college.rankings?.nirf?.overall,
        naacGrade: college.accreditation?.naac?.grade,
        
        // Facilities
        hostelAvailable: college.facilities?.hostel?.available,
        libraryBooks: college.facilities?.library?.books,
        sportsInoor: college.facilities?.sports?.indoor?.length || 0,
        sportsOutdoor: college.facilities?.sports?.outdoor?.length || 0,
        wifiAvailable: college.facilities?.wifi?.available,
        
        // Contact
        website: college.contact?.website,
        phone: college.contact?.phone?.[0]
      })),
      
      // Summary comparison
      summary: {
        bestPlacement: colleges.reduce((best, current) => 
          (current.placements?.placementPercentage || 0) > (best.placements?.placementPercentage || 0) ? current : best
        ).name,
        
        bestRanking: colleges.reduce((best, current) => {
          const currentRank = current.rankings?.nirf?.overall || 999;
          const bestRank = best.rankings?.nirf?.overall || 999;
          return currentRank < bestRank ? current : best;
        }).name,
        
        mostAffordable: colleges.reduce((cheapest, current) => {
          const currentMinFees = Math.min(...(current.courses?.map(c => c.fees?.tuition?.annual).filter(Boolean) || [Infinity]));
          const cheapestMinFees = Math.min(...(cheapest.courses?.map(c => c.fees?.tuition?.annual).filter(Boolean) || [Infinity]));
          return currentMinFees < cheapestMinFees ? current : cheapest;
        }).name
      }
    };

    res.status(200).json({
      success: true,
      data: comparison
    });

  } catch (error) {
    logger.error('Compare colleges error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error comparing colleges'
    });
  }
};

// Bookmark/save a college
const bookmarkCollege = async (req, res, next) => {
  try {
    const { collegeId } = req.params;
    const { notes = '' } = req.body;
    const userId = req.user.id;

    // Check if college exists
    const college = await College.findById(collegeId);
    if (!college) {
      return res.status(404).json({
        success: false,
        message: 'College not found'
      });
    }

    // Check if already bookmarked
    const user = await User.findById(userId);
    const existingBookmark = user.savedColleges.find(sc => sc.collegeId.toString() === collegeId);

    if (existingBookmark) {
      return res.status(400).json({
        success: false,
        message: 'College already bookmarked'
      });
    }

    // Add to bookmarks
    user.savedColleges.push({
      collegeId,
      notes,
      savedAt: new Date()
    });

    await user.save();

    // Update college analytics
    college.analytics.saves += 1;
    await college.save();

    logger.info(`College ${collegeId} bookmarked by user ${userId}`);

    res.status(200).json({
      success: true,
      message: 'College bookmarked successfully'
    });

  } catch (error) {
    logger.error('Bookmark college error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error bookmarking college'
    });
  }
};

// Remove bookmarked college
const removeBookmarkedCollege = async (req, res, next) => {
  try {
    const { collegeId } = req.params;
    const userId = req.user.id;

    const user = await User.findById(userId);
    const bookmarkIndex = user.savedColleges.findIndex(sc => sc.collegeId.toString() === collegeId);

    if (bookmarkIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Bookmarked college not found'
      });
    }

    user.savedColleges.splice(bookmarkIndex, 1);
    await user.save();

    // Update college analytics
    await College.findByIdAndUpdate(collegeId, {
      $inc: { 'analytics.saves': -1 }
    });

    res.status(200).json({
      success: true,
      message: 'Bookmark removed successfully'
    });

  } catch (error) {
    logger.error('Remove bookmarked college error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error removing bookmark'
    });
  }
};

// Get user's bookmarked colleges
const getBookmarkedColleges = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId)
      .populate({
        path: 'savedColleges.collegeId',
        select: 'name type category location.city location.state placements.placementPercentage rankings.nirf.overall media.logo'
      })
      .select('savedColleges');

    const bookmarkedColleges = user.savedColleges
      .filter(sc => sc.collegeId) // Filter out deleted colleges
      .map(sc => ({
        college: sc.collegeId,
        notes: sc.notes,
        savedAt: sc.savedAt
      }))
      .sort((a, b) => b.savedAt - a.savedAt);

    res.status(200).json({
      success: true,
      data: {
        bookmarkedColleges,
        total: bookmarkedColleges.length
      }
    });

  } catch (error) {
    logger.error('Get bookmarked colleges error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching bookmarked colleges'
    });
  }
};

// Get college recommendations based on user profile
const getCollegeRecommendations = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { 
      course,
      budget,
      preferredStates = [],
      priorities = ['placement', 'ranking', 'fees'],
      limit = 10
    } = req.body;

    let query = { isVerified: true };
    let sort = {};

    // Course filter
    if (course) {
      query['courses.name'] = new RegExp(course, 'i');
    }

    // Budget filter
    if (budget) {
      query['courses.fees.tuition.annual'] = { $lte: budget };
    }

    // State preference
    if (preferredStates.length > 0) {
      query['location.state'] = { $in: preferredStates };
    }

    // Priority-based sorting
    if (priorities.includes('placement')) {
      sort['placements.placementPercentage'] = -1;
    }
    if (priorities.includes('ranking')) {
      sort['rankings.nirf.overall'] = 1;
    }
    if (priorities.includes('fees')) {
      sort['courses.fees.tuition.annual'] = 1;
    }

    // Default sort if no priorities
    if (Object.keys(sort).length === 0) {
      sort = { 'rankings.nirf.overall': 1, 'placements.placementPercentage': -1 };
    }

    const colleges = await College.find(query)
      .select(`
        name type category location.state location.city
        courses.name courses.level courses.fees.tuition.annual
        placements.placementPercentage placements.averagePackage
        rankings.nirf.overall media.logo
      `)
      .sort(sort)
      .limit(limit);

    // Add recommendation reasons and calculate match scores
    const recommendations = colleges.map(college => {
      let matchScore = 50; // Base score
      const reasons = [];

      // Course match
      if (course && college.courses.some(c => 
        c.name.toLowerCase().includes(course.toLowerCase())
      )) {
        matchScore += 25;
        reasons.push('Offers your preferred course');
      }

      // Budget compatibility
      const minFees = Math.min(...college.courses.map(c => c.fees?.tuition?.annual).filter(Boolean));
      if (budget && minFees <= budget) {
        matchScore += 20;
        reasons.push('Within your budget');
      }

      // Good placement record
      if (college.placements?.placementPercentage >= 80) {
        matchScore += 15;
        reasons.push('Excellent placement record');
      }

      // Good ranking
      if (college.rankings?.nirf?.overall && college.rankings.nirf.overall <= 100) {
        matchScore += 10;
        reasons.push('Highly ranked institution');
      }

      return {
        college: college.toObject(),
        matchScore: Math.min(matchScore, 100),
        reasons: reasons.slice(0, 3)
      };
    });

    // Sort by match score
    recommendations.sort((a, b) => b.matchScore - a.matchScore);

    res.status(200).json({
      success: true,
      data: {
        recommendations,
        total: recommendations.length,
        criteria: { course, budget, preferredStates, priorities }
      }
    });

  } catch (error) {
    logger.error('Get college recommendations error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error generating college recommendations'
    });
  }
};

// Helper function to calculate distance between two coordinates
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c; // Distance in kilometers
  return Math.round(distance * 100) / 100; // Round to 2 decimal places
};

module.exports = {
  searchColleges,
  findNearbyColleges,
  getCollegeDetails,
  compareColleges,
  bookmarkCollege,
  removeBookmarkedCollege,
  getBookmarkedColleges,
  getCollegeRecommendations
};