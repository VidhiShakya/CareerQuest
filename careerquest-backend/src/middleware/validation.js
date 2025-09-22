const Joi = require('joi');

// Validation middleware for user registration
const validateRegistration = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string()
      .min(2)
      .max(50)
      .required()
      .messages({
        'string.min': 'Name must be at least 2 characters long',
        'string.max': 'Name cannot exceed 50 characters',
        'any.required': 'Name is required'
      }),
    
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please enter a valid email address',
        'any.required': 'Email is required'
      }),
    
    password: Joi.string()
      .min(6)
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])'))
      .required()
      .messages({
        'string.min': 'Password must be at least 6 characters long',
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
        'any.required': 'Password is required'
      }),
    
    role: Joi.string()
      .valid('student', 'parent')
      .default('student'),
    
    age: Joi.number()
      .min(13)
      .max(25)
      .messages({
        'number.min': 'Age must be at least 13',
        'number.max': 'Age cannot exceed 25'
      }),
    
    phone: Joi.string()
      .pattern(new RegExp('^[6-9]\\d{9}$'))
      .messages({
        'string.pattern.base': 'Please enter a valid Indian phone number'
      }),
    
    currentClass: Joi.string()
      .valid('10th', '11th', '12th', 'undergraduate', 'postgraduate', 'other'),
    
    stream: Joi.string()
      .valid('science', 'commerce', 'arts', 'vocational', 'other')
  });

  const { error, value } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.body = value;
  next();
};

// Validation middleware for user login
const validateLogin = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please enter a valid email address',
        'any.required': 'Email is required'
      }),
    
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  });

  const { error, value } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.body = value;
  next();
};

// Validation for quiz answers
const validateQuizAnswer = (req, res, next) => {
  const schema = Joi.object({
    questionId: Joi.string()
      .required()
      .messages({
        'any.required': 'Question ID is required'
      }),
    
    answer: Joi.string()
      .required()
      .messages({
        'any.required': 'Answer is required'
      }),
    
    timeSpent: Joi.number()
      .min(0)
      .default(0),
    
    confidence: Joi.number()
      .min(1)
      .max(5)
      .default(3),
    
    sessionId: Joi.string()
      .required()
      .messages({
        'any.required': 'Session ID is required'
      })
  });

  const { error, value } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.body = value;
  next();
};

// Validation for college search
const validateCollegeSearch = (req, res, next) => {
  const schema = Joi.object({
    state: Joi.string().allow(''),
    city: Joi.string().allow(''),
    type: Joi.string().valid('government', 'private', 'deemed', 'autonomous'),
    category: Joi.string().valid('engineering', 'medical', 'management', 'arts', 'science', 'commerce', 'law', 'agriculture', 'pharmacy', 'architecture', 'general'),
    course: Joi.string().allow(''),
    maxFees: Joi.number().min(0),
    minPlacement: Joi.number().min(0).max(100),
    sortBy: Joi.string().valid('ranking', 'placement', 'fees', 'name').default('ranking'),
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(50).default(20),
    latitude: Joi.number().min(-90).max(90),
    longitude: Joi.number().min(-180).max(180),
    radius: Joi.number().min(1).max(1000).default(50) // in kilometers
  });

  const { error, value } = schema.validate(req.query);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.query = value;
  next();
};

// Validation for career recommendation request
const validateCareerRecommendation = (req, res, next) => {
  const schema = Joi.object({
    riasecScores: Joi.object({
      realistic: Joi.number().min(0).max(100).required(),
      investigative: Joi.number().min(0).max(100).required(),
      artistic: Joi.number().min(0).max(100).required(),
      social: Joi.number().min(0).max(100).required(),
      enterprising: Joi.number().min(0).max(100).required(),
      conventional: Joi.number().min(0).max(100).required()
    }).required(),
    
    academicStream: Joi.string().valid('science', 'commerce', 'arts', 'vocational', 'other'),
    currentClass: Joi.string().valid('10th', '11th', '12th', 'undergraduate', 'postgraduate'),
    subjects: Joi.array().items(Joi.string()),
    interests: Joi.array().items(Joi.string()),
    limit: Joi.number().min(1).max(20).default(10)
  });

  const { error, value } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.body = value;
  next();
};

// Validation for updating user profile
const validateProfileUpdate = (req, res, next) => {
  const schema = Joi.object({
    'profile.name': Joi.string().min(2).max(50),
    'profile.age': Joi.number().min(13).max(25),
    'profile.gender': Joi.string().valid('male', 'female', 'other', 'prefer-not-to-say'),
    'profile.phone': Joi.string().pattern(new RegExp('^[6-9]\\d{9}$')),
    
    'profile.location.state': Joi.string(),
    'profile.location.city': Joi.string(),
    'profile.location.pincode': Joi.string().pattern(new RegExp('^\\d{6}$')),
    
    'academicHistory.currentClass': Joi.string().valid('10th', '11th', '12th', 'undergraduate', 'postgraduate', 'other'),
    'academicHistory.stream': Joi.string().valid('science', 'commerce', 'arts', 'vocational', 'other'),
    'academicHistory.board': Joi.string().valid('CBSE', 'ICSE', 'State Board', 'IB', 'Other'),
    'academicHistory.preferredSubjects': Joi.array().items(Joi.string()),
    'academicHistory.strengths': Joi.array().items(Joi.string()),
    'academicHistory.weaknesses': Joi.array().items(Joi.string()),
    
    'preferences.language': Joi.string().valid('en', 'hi', 'ta', 'te', 'bn', 'mr', 'gu'),
    'preferences.notifications.email': Joi.boolean(),
    'preferences.notifications.sms': Joi.boolean(),
    'preferences.notifications.push': Joi.boolean(),
    'preferences.privacy.profileVisible': Joi.boolean(),
    'preferences.privacy.shareProgress': Joi.boolean()
  }).min(1); // At least one field must be provided

  const { error, value } = schema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.body = value;
  next();
};

// Validation for pagination
const validatePagination = (req, res, next) => {
  const schema = Joi.object({
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(100).default(20),
    sort: Joi.string().default('-createdAt'),
    fields: Joi.string()
  });

  const { error, value } = schema.validate(req.query);
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: error.details.map(detail => detail.message)
    });
  }
  
  req.query = { ...req.query, ...value };
  next();
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateQuizAnswer,
  validateCollegeSearch,
  validateCareerRecommendation,
  validateProfileUpdate,
  validatePagination
};