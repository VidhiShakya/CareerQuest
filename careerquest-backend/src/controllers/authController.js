const crypto = require('crypto');
const { promisify } = require('util');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { createSendToken } = require('../middleware/auth');
const logger = require('../utils/logger');

// Register new user
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, age, phone, currentClass, stream } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create new user
    const newUser = await User.create({
      email,
      password,
      role: role || 'student',
      profile: {
        name,
        age,
        phone
      },
      academicHistory: {
        currentClass,
        stream
      }
    });

    // Generate email verification token
    const verifyToken = crypto.randomBytes(32).toString('hex');
    newUser.emailVerificationToken = crypto
      .createHash('sha256')
      .update(verifyToken)
      .digest('hex');
    newUser.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await newUser.save({ validateBeforeSave: false });

    logger.info(`New user registered: ${email}`);

    // Send token response
    createSendToken(newUser, 201, res, 'User registered successfully! Please verify your email.');

  } catch (error) {
    logger.error('Registration error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors: messages
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Error creating user account'
    });
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1) Check if email and password exist
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password!'
      });
    }

    // 2) Check if user exists && password is correct
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect email or password'
      });
    }

    // 3) Update last login
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    logger.info(`User logged in: ${email}`);

    // 4) If everything ok, send token to client
    createSendToken(user, 200, res, 'Logged in successfully');
  } catch (error) {
    logger.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error during login'
    });
  }
};

// Get current user profile
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    logger.error('Get profile error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching user profile'
    });
  }
};

// Update user profile
const updateProfile = async (req, res, next) => {
  try {
    // Fields that can be updated
    const allowedFields = [
      'profile.name', 'profile.age', 'profile.gender', 'profile.phone',
      'profile.location', 'academicHistory', 'preferences'
    ];

    const updates = {};
    
    // Extract only allowed fields from request body
    Object.keys(req.body).forEach(key => {
      if (allowedFields.some(field => key.startsWith(field.split('.')[0]))) {
        if (key.startsWith('profile.')) {
          if (!updates.profile) updates.profile = {};
          const profileField = key.split('.')[1];
          updates.profile[profileField] = req.body[key];
        } else {
          updates[key] = req.body[key];
        }
      }
    });

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    logger.info(`User profile updated: ${req.user.email}`);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    logger.error('Update profile error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation Error',
        errors: messages
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Error updating profile'
    });
  }
};

// Change password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // 1) Get user from collection
    const user = await User.findById(req.user.id).select('+password');

    // 2) Check if current password is correct
    if (!(await user.correctPassword(currentPassword, user.password))) {
      return res.status(400).json({
        success: false,
        message: 'Your current password is incorrect'
      });
    }

    // 3) If so, update password
    user.password = newPassword;
    user.passwordChangedAt = new Date();
    await user.save();

    logger.info(`Password changed for user: ${req.user.email}`);

    // 4) Log user in, send JWT
    createSendToken(user, 200, res, 'Password changed successfully');
  } catch (error) {
    logger.error('Change password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error changing password'
    });
  }
};

// Forgot password
const forgotPassword = async (req, res, next) => {
  try {
    // 1) Get user based on POSTed email
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'There is no user with that email address'
      });
    }

    // 2) Generate the random reset token
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // 3) Send it to user's email (implement email service)
    try {
      // TODO: Implement email sending
      // await sendPasswordResetEmail(user.email, resetToken);

      logger.info(`Password reset requested for: ${user.email}`);

      res.status(200).json({
        success: true,
        message: 'Password reset token sent to email!',
        // For development only - remove in production
        ...(process.env.NODE_ENV === 'development' && { resetToken })
      });
    } catch (err) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });

      logger.error('Email sending error:', err);
      return res.status(500).json({
        success: false,
        message: 'There was an error sending the email. Try again later.'
      });
    }
  } catch (error) {
    logger.error('Forgot password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error processing forgot password request'
    });
  }
};

// Reset password
const resetPassword = async (req, res, next) => {
  try {
    // 1) Get user based on the token
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    // 2) If token has not expired, and there is user, set the new password
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token is invalid or has expired'
      });
    }

    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.passwordChangedAt = new Date();
    await user.save();

    logger.info(`Password reset completed for: ${user.email}`);

    // 3) Log the user in, send JWT
    createSendToken(user, 200, res, 'Password reset successfully');
  } catch (error) {
    logger.error('Reset password error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error resetting password'
    });
  }
};

// Verify email
const verifyEmail = async (req, res, next) => {
  try {
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token is invalid or has expired'
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });

    logger.info(`Email verified for user: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (error) {
    logger.error('Email verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error verifying email'
    });
  }
};

// Resend verification email
const resendVerificationEmail = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: 'Email is already verified'
      });
    }

    const verifyToken = crypto.randomBytes(32).toString('hex');
    user.emailVerificationToken = crypto
      .createHash('sha256')
      .update(verifyToken)
      .digest('hex');
    user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await user.save({ validateBeforeSave: false });

    // TODO: Send verification email
    logger.info(`Verification email resent to: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Verification email sent!',
      // For development only
      ...(process.env.NODE_ENV === 'development' && { verifyToken })
    });
  } catch (error) {
    logger.error('Resend verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error resending verification email'
    });
  }
};

// Delete account
const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;

    // Verify password before deletion
    const user = await User.findById(req.user.id).select('+password');
    
    if (!(await user.correctPassword(password, user.password))) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect password'
      });
    }

    await User.findByIdAndDelete(req.user.id);

    logger.info(`Account deleted for user: ${user.email}`);

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    logger.error('Delete account error:', error);
    return res.status(500).json({
      success: false,
      message: 'Error deleting account'
    });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  deleteAccount
};