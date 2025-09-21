const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const User = require('../models/User');

class AuthController {
  // Register a new user
  async register(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { username, email, password, displayName } = req.body;

      // Validate required fields
      if (!username || !email || !password) {
        return res.status(400).json({
          error: 'Username, email, and password are required'
        });
      }

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          error: 'User with this email already exists'
        });
      }

      const existingUsername = await User.findByUsername(username);
      if (existingUsername) {
        return res.status(409).json({
          error: 'Username is already taken'
        });
      }

      // Hash password
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Create user
      const userData = {
        username,
        email,
        password: hashedPassword,
        display_name: displayName || username
      };

      const user = await User.create(userData);

      // Set up session
      req.session.userId = user.id;

      const userResponse = {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        profilePicture: user.profile_picture,
        bio: user.bio,
        isEmailVerified: user.is_email_verified,
        joinedAt: user.created_at
      };

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        user: userResponse
      });

    } catch (error) {
      console.error('Registration error:', error);

      // Handle specific database errors
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        const field = error.message.includes('username') ? 'username' : 'email';
        return res.status(409).json({
          success: false,
          error: `This ${field} is already registered`
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to create account. Please try again.'
      });
    }
  }

  // Login user
  async login(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { email, password } = req.body;

      // Validate required fields
      if (!email || !password) {
        return res.status(400).json({
          error: 'Email and password are required'
        });
      }

      // Find user by email
      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        });
      }

      // Check password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Invalid email or password'
        });
      }

      // Create session for the user
      req.session.userId = user.id;
      req.session.username = user.username;

      // Remove password from response
      delete user.password;

      res.json({
        success: true,
        message: 'Login successful',
        user
      });

    } catch (error) {
      console.error('Login error details:', {
        message: error.message,
        email: req.body.email,
        stack: error.stack
      });

      res.status(500).json({
        success: false,
        error: 'Login failed. Please try again.'
      });
    }
  }

  // Get current user info
  async getCurrentUser(req, res) {
    try {
      const user = req.user;

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.display_name,
          profilePicture: user.profile_picture,
          bio: user.bio,
          isEmailVerified: user.is_email_verified,
          joinedAt: user.created_at
        }
      });

    } catch (error) {
      console.error('Error getting current user:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Get current user profile
  async getProfile(req, res) {
    try {
      const userId = req.user.id;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Remove password from response
      delete user.password;

      res.json({
        success: true,
        user
      });

    } catch (error) {
      console.error('Profile fetch error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Logout user
  async logout(req, res) {
    try {
      req.session.destroy((err) => {
        if (err) {
          console.error('Session destruction error:', err);
          return res.status(500).json({
            success: false,
            error: 'Failed to logout'
          });
        }

        res.clearCookie('connect.sid');
        res.json({
          success: true,
          message: 'Logged out successfully'
        });
      });

    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Update user profile
  async updateProfile(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.id;
      const updates = req.body;

      // Remove sensitive fields that shouldn't be updated via this endpoint
      delete updates.password;
      delete updates.id;
      delete updates.created_at;

      // Check if username or email is being changed and if they're already taken
      if (updates.username || updates.email) {
        const existingUser = await User.findByUsernameOrEmail(
          updates.username || '',
          updates.email || ''
        );

        if (existingUser && existingUser.id !== userId) {
          if (existingUser.username === updates.username) {
            return res.status(409).json({
              success: false,
              error: 'Username already exists'
            });
          }
          if (existingUser.email === updates.email) {
            return res.status(409).json({
              success: false,
              error: 'Email already exists'
            });
          }
        }
      }

      const updatedUser = await User.update(userId, updates);

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Update session data if username changed
      if (updates.username) {
        req.session.username = updates.username;
      }

      // Remove password from response
      delete updatedUser.password;

      res.json({
        success: true,
        message: 'Profile updated successfully',
        user: updatedUser
      });

    } catch (error) {
      console.error('Profile update error:', error);

      // Handle specific database errors
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        const field = error.message.includes('username') ? 'username' : 'email';
        return res.status(409).json({
          success: false,
          error: `This ${field} is already taken`
        });
      }

      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Change password
  async changePassword(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const userId = req.user.id;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          error: 'Current password and new password are required'
        });
      }

      // Get user with password
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect'
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      await User.update(userId, { password: hashedPassword });

      res.json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      console.error('Password change error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Request password reset
  async requestPasswordReset(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array()
        });
      }

      const { email } = req.body;

      // Find user by email
      const user = await User.findByEmail(email);
      if (!user) {
        // Don't reveal if email exists or not for security
        return res.json({
          success: true,
          message: 'If an account with this email exists, you will receive a password reset link.'
        });
      }

      // TODO: Generate reset token and send email
      // For now, just return success
      res.json({
        success: true,
        message: 'If an account with this email exists, you will receive a password reset link.'
      });

    } catch (error) {
      console.error('Password reset request error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  // Check session status
  async checkSession(req, res) {
    try {
      res.json({
        success: true,
        session: {
          id: req.sessionID,
          data: req.session,
          authenticated: !!req.session.userId
        }
      });
    } catch (error) {
      console.error('Session check error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
}

module.exports = new AuthController();