const QuizQuestion = require('../models/QuizQuestion');
const User = require('../models/User');
const CareerProfile = require('../models/CareerProfile');
const logger = require('../utils/logger');
const crypto = require('crypto');

// Quiz session management
const activeQuizSessions = new Map();

// Start a new quiz session
const startQuiz = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { quizType = 'comprehensive', language = 'en' } = req.body;

    // Generate unique session ID
    const sessionId = crypto.randomBytes(16).toString('hex');

    // Get user profile for adaptive question selection
    const user = await User.findById(userId);
    
    // Initialize quiz session
    const quizSession = {
      sessionId,
      userId,
      quizType,
      language,
      startTime: new Date(),
      currentQuestionIndex: 0,
      totalQuestions: 10, // Default, can be adjusted
      answers: [],
      riasecScores: {
        realistic: 0,
        investigative: 0,
        artistic: 0,
        social: 0,
        enterprising: 0,
        conventional: 0
      },
      isCompleted: false,
      userProfile: {
        currentClass: user.academicHistory?.currentClass,
        stream: user.academicHistory?.stream,
        language: user.preferences?.language || language
      }
    };

    // Get first set of adaptive questions
    const questions = await getAdaptiveQuestions(quizSession, 10);
    
    if (!questions || questions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No quiz questions available'
      });
    }

    quizSession.questions = questions.map(q => ({
      _id: q._id,
      questionText: q.questionText,
      questionType: q.questionType,
      category: q.category,
      riasecDimension: q.riasecDimension,
      options: q.options,
      ratingScale: q.ratingScale
    }));

    // Store session in memory (in production, use Redis or database)
    activeQuizSessions.set(sessionId, quizSession);

    // Get first question
    const firstQuestion = quizSession.questions[0];

    // Update analytics
    await QuizQuestion.findByIdAndUpdate(firstQuestion._id, {
      $inc: { 'analytics.timesShown': 1 }
    });

    logger.info(`Quiz started for user ${userId}, session: ${sessionId}`);

    res.status(200).json({
      success: true,
      message: 'Quiz session started successfully',
      data: {
        sessionId,
        totalQuestions: quizSession.totalQuestions,
        currentQuestion: 1,
        question: {
          id: firstQuestion._id,
          text: firstQuestion.questionText,
          type: firstQuestion.questionType,
          category: firstQuestion.category,
          options: firstQuestion.options.map(opt => ({
            text: opt.text
          })),
          ...(firstQuestion.ratingScale && { ratingScale: firstQuestion.ratingScale })
        }
      }
    });

  } catch (error) {
    logger.error('Start quiz error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error starting quiz session'
    });
  }
};

// Submit an answer and get next question
const submitAnswer = async (req, res, next) => {
  try {
    const { sessionId, questionId, answer, timeSpent = 0, confidence = 3 } = req.body;
    const userId = req.user.id;

    // Get quiz session
    const quizSession = activeQuizSessions.get(sessionId);
    
    if (!quizSession || quizSession.userId !== userId) {
      return res.status(404).json({
        success: false,
        message: 'Quiz session not found or invalid'
      });
    }

    if (quizSession.isCompleted) {
      return res.status(400).json({
        success: false,
        message: 'Quiz session already completed'
      });
    }

    // Find the current question
    const currentQuestion = quizSession.questions[quizSession.currentQuestionIndex];
    
    if (!currentQuestion || currentQuestion._id.toString() !== questionId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID for current session'
      });
    }

    // Process the answer and update RIASEC scores
    const answerData = {
      questionId,
      answer,
      timeSpent,
      confidence,
      timestamp: new Date()
    };

    // Calculate RIASEC weights for this answer
    const selectedOption = currentQuestion.options.find(opt => opt.text === answer);
    if (selectedOption && selectedOption.weights) {
      Object.keys(selectedOption.weights).forEach(dimension => {
        quizSession.riasecScores[dimension] += selectedOption.weights[dimension];
      });
    }

    quizSession.answers.push(answerData);
    quizSession.currentQuestionIndex++;

    // Update question analytics
    await QuizQuestion.findByIdAndUpdate(questionId, {
      $inc: { 
        'analytics.timesShown': 0,
        'analytics.averageTimeSpent': timeSpent
      },
      $push: {
        'analytics.answerDistribution': {
          option: answer,
          count: 1
        }
      }
    });

    // Check if quiz is completed
    if (quizSession.currentQuestionIndex >= quizSession.totalQuestions) {
      // Quiz completed - generate results
      const results = await completeQuiz(quizSession);
      
      return res.status(200).json({
        success: true,
        message: 'Quiz completed successfully',
        data: {
          isCompleted: true,
          results
        }
      });
    }

    // Get next question (with adaptive selection based on current scores)
    const nextQuestion = quizSession.questions[quizSession.currentQuestionIndex];

    // Send real-time update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.to(`quiz-${userId}`).emit('quiz-update', {
        progress: Math.round((quizSession.currentQuestionIndex / quizSession.totalQuestions) * 100),
        currentQuestion: quizSession.currentQuestionIndex + 1,
        totalQuestions: quizSession.totalQuestions
      });
    }

    res.status(200).json({
      success: true,
      message: 'Answer submitted successfully',
      data: {
        sessionId,
        currentQuestion: quizSession.currentQuestionIndex + 1,
        totalQuestions: quizSession.totalQuestions,
        progress: Math.round((quizSession.currentQuestionIndex / quizSession.totalQuestions) * 100),
        question: {
          id: nextQuestion._id,
          text: nextQuestion.questionText,
          type: nextQuestion.questionType,
          category: nextQuestion.category,
          options: nextQuestion.options.map(opt => ({
            text: opt.text
          })),
          ...(nextQuestion.ratingScale && { ratingScale: nextQuestion.ratingScale })
        }
      }
    });

  } catch (error) {
    logger.error('Submit answer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error submitting answer'
    });
  }
};

// Get quiz results
const getQuizResults = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // First check active sessions
    let quizSession = activeQuizSessions.get(sessionId);
    
    if (!quizSession || quizSession.userId !== userId) {
      // Check user's saved quiz results
      const user = await User.findById(userId);
      const savedResult = user.quizResults.find(result => result.sessionId === sessionId);
      
      if (!savedResult) {
        return res.status(404).json({
          success: false,
          message: 'Quiz session not found'
        });
      }

      // Return saved results
      return res.status(200).json({
        success: true,
        data: {
          sessionId: savedResult.sessionId,
          completedAt: savedResult.completedAt,
          personalityScores: savedResult.personalityScores,
          careerMatches: savedResult.careerMatches,
          totalQuestions: savedResult.totalQuestions,
          answeredQuestions: savedResult.answeredQuestions
        }
      });
    }

    if (!quizSession.isCompleted) {
      return res.status(400).json({
        success: false,
        message: 'Quiz session not yet completed'
      });
    }

    res.status(200).json({
      success: true,
      data: quizSession.results
    });

  } catch (error) {
    logger.error('Get quiz results error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching quiz results'
    });
  }
};

// Save quiz results to user profile
const saveQuizResults = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    const userId = req.user.id;

    const quizSession = activeQuizSessions.get(sessionId);
    
    if (!quizSession || quizSession.userId !== userId || !quizSession.isCompleted) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or incomplete quiz session'
      });
    }

    // Save to user profile
    const user = await User.findById(userId);
    
    const quizResult = {
      sessionId,
      quizType: quizSession.quizType,
      completedAt: new Date(),
      totalQuestions: quizSession.totalQuestions,
      answeredQuestions: quizSession.answers.length,
      personalityScores: quizSession.riasecScores,
      careerMatches: quizSession.results.careerMatches,
      responses: quizSession.answers
    };

    user.quizResults.push(quizResult);
    await user.save();

    // Clean up session from memory
    activeQuizSessions.delete(sessionId);

    logger.info(`Quiz results saved for user ${userId}, session: ${sessionId}`);

    res.status(200).json({
      success: true,
      message: 'Quiz results saved successfully',
      data: {
        profileCompleteness: user.profileCompleteness
      }
    });

  } catch (error) {
    logger.error('Save quiz results error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error saving quiz results'
    });
  }
};

// Get user's quiz history
const getQuizHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId)
      .populate('quizResults.careerMatches.careerId', 'title category')
      .select('quizResults');

    res.status(200).json({
      success: true,
      data: {
        quizHistory: user.quizResults.sort((a, b) => b.completedAt - a.completedAt)
      }
    });

  } catch (error) {
    logger.error('Get quiz history error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching quiz history'
    });
  }
};

// Helper function to get adaptive questions
const getAdaptiveQuestions = async (quizSession, count = 10) => {
  try {
    const { userProfile, currentQuestionIndex, riasecScores } = quizSession;
    
    // Build query based on user profile and current progress
    let query = {
      isActive: true,
      language: userProfile.language || 'en'
    };

    // Adaptive logic based on current RIASEC scores
    if (currentQuestionIndex > 3) {
      // After 3 questions, focus on dimensions that need more exploration
      const sortedDimensions = Object.entries(riasecScores)
        .sort(([,a], [,b]) => a - b)
        .slice(0, 3)
        .map(([dim]) => dim);
      
      query.riasecDimension = { $in: sortedDimensions };
    }

    // Get questions from database
    const questions = await QuizQuestion.aggregate([
      { $match: query },
      { $sample: { size: count * 2 } }, // Get more than needed for variety
      { $sort: { 'analytics.timesShown': 1 } }, // Prefer less used questions
      { $limit: count }
    ]);

    return questions;
  } catch (error) {
    logger.error('Get adaptive questions error:', error);
    throw error;
  }
};

// Helper function to complete quiz and generate results
const completeQuiz = async (quizSession) => {
  try {
    // Normalize RIASEC scores (0-100 scale)
    const maxScore = Math.max(...Object.values(quizSession.riasecScores));
    const normalizedScores = {};
    
    Object.entries(quizSession.riasecScores).forEach(([dimension, score]) => {
      normalizedScores[dimension] = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    });

    // Get career matches based on RIASEC scores
    const careerMatches = await CareerProfile.findByRiasecMatch(normalizedScores, 10);

    // Format career matches with reasons
    const formattedMatches = careerMatches.map(career => ({
      careerId: career._id,
      title: career.title,
      category: career.category,
      compatibilityScore: Math.round(career.compatibilityScore),
      reasons: generateMatchReasons(normalizedScores, career.riasecMatch),
      averageSalary: career.averageSalary?.entry,
      jobMarket: career.jobMarket?.demand
    }));

    const results = {
      sessionId: quizSession.sessionId,
      completedAt: new Date(),
      personalityScores: normalizedScores,
      careerMatches: formattedMatches,
      totalQuestions: quizSession.totalQuestions,
      answeredQuestions: quizSession.answers.length,
      averageTimePerQuestion: quizSession.answers.reduce((sum, ans) => sum + ans.timeSpent, 0) / quizSession.answers.length
    };

    quizSession.results = results;
    quizSession.isCompleted = true;

    return results;
  } catch (error) {
    logger.error('Complete quiz error:', error);
    throw error;
  }
};

// Helper function to generate match reasons
const generateMatchReasons = (userScores, careerScores) => {
  const reasons = [];
  const threshold = 70; // Minimum score to mention

  Object.entries(userScores).forEach(([dimension, userScore]) => {
    const careerScore = careerScores[dimension];
    
    if (userScore >= threshold && careerScore >= threshold) {
      const dimensionNames = {
        realistic: 'hands-on work and practical problem-solving',
        investigative: 'research, analysis, and scientific thinking',
        artistic: 'creativity and self-expression',
        social: 'helping others and working with people',
        enterprising: 'leadership and business activities',
        conventional: 'organization and attention to detail'
      };
      
      reasons.push(`Strong match in ${dimensionNames[dimension]}`);
    }
  });

  return reasons.slice(0, 3); // Return top 3 reasons
};

// Admin endpoint to get quiz analytics
const getQuizAnalytics = async (req, res, next) => {
  try {
    const analytics = await QuizQuestion.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          totalQuestions: { $sum: 1 },
          averageTimesShown: { $avg: '$analytics.timesShown' },
          averageTimeSpent: { $avg: '$analytics.averageTimeSpent' }
        }
      }
    ]);

    const userStats = await User.aggregate([
      { $match: { 'quizResults.0': { $exists: true } } },
      {
        $group: {
          _id: null,
          totalUsersWithQuiz: { $sum: 1 },
          averageQuizzes: { $avg: { $size: '$quizResults' } }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        questionAnalytics: analytics,
        userStatistics: userStats[0] || {},
        activeSessions: activeQuizSessions.size
      }
    });

  } catch (error) {
    logger.error('Get quiz analytics error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching quiz analytics'
    });
  }
};

module.exports = {
  startQuiz,
  submitAnswer,
  getQuizResults,
  saveQuizResults,
  getQuizHistory,
  getQuizAnalytics
};