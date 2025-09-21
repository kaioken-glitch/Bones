const express = require('express');
const { body, validationResult, param } = require('express-validator');
const User = require('../models/User');

const router = express.Router();

// Validation middleware
const validateUser = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be between 3 and 30 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
];

const validateUserUpdate = [
    body('username')
        .optional()
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be between 3 and 30 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email')
        .optional()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Bio must be less than 500 characters'),
    body('avatar_url')
        .optional()
        .isURL()
        .withMessage('Avatar URL must be a valid URL')
];

// GET /api/users - Get all users (with pagination)
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const search = req.query.search || '';

        const users = await User.findAll({ page, limit, search });

        res.json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// GET /api/users/:id - Get single user
router.get('/:id', [
    param('id').isInt().withMessage('User ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Remove sensitive information
        delete user.password;

        res.json(user);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// GET /api/users/username/:username - Get user by username
router.get('/username/:username', [
    param('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be between 3 and 30 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const username = req.params.username;
        const user = await User.findByUsername(username);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Remove sensitive information
        delete user.password;

        res.json(user);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// POST /api/users - Create new user (registration)
router.post('/', validateUser, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { username, email, password } = req.body;

        // Check if username or email already exists
        const existingUser = await User.findByUsernameOrEmail(username, email);
        if (existingUser) {
            if (existingUser.username === username) {
                return res.status(409).json({ error: 'Username already exists' });
            }
            if (existingUser.email === email) {
                return res.status(409).json({ error: 'Email already exists' });
            }
        }

        const userData = {
            username,
            email,
            password, // Will be hashed in the User model
            is_anonymous: false
        };

        const user = await User.create(userData);

        // Remove password from response
        delete user.password;

        res.status(201).json({
            message: 'User created successfully',
            user
        });
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

// PUT /api/users/:id - Update user
router.put('/:id', [
    param('id').isInt().withMessage('User ID must be an integer'),
    ...validateUserUpdate
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const updates = req.body;

        // Remove undefined fields
        Object.keys(updates).forEach(key => {
            if (updates[key] === undefined) {
                delete updates[key];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No valid updates provided' });
        }

        // Check if updating username or email conflicts with existing users
        if (updates.username || updates.email) {
            const existingUser = await User.findByUsernameOrEmail(
                updates.username || '', 
                updates.email || ''
            );
            
            if (existingUser && existingUser.id !== parseInt(userId)) {
                if (existingUser.username === updates.username) {
                    return res.status(409).json({ error: 'Username already exists' });
                }
                if (existingUser.email === updates.email) {
                    return res.status(409).json({ error: 'Email already exists' });
                }
            }
        }

        const updatedUser = await User.update(userId, updates);

        // Remove password from response
        delete updatedUser.password;

        res.json({
            message: 'User updated successfully',
            user: updatedUser
        });
    } catch (error) {
        console.error('Error updating user:', error);
        if (error.message === 'User not found') {
            res.status(404).json({ error: 'User not found' });
        } else {
            res.status(500).json({ error: 'Failed to update user' });
        }
    }
});

// DELETE /api/users/:id - Delete user
router.delete('/:id', [
    param('id').isInt().withMessage('User ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        
        await User.delete(userId);

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Error deleting user:', error);
        if (error.message === 'User not found') {
            res.status(404).json({ error: 'User not found' });
        } else {
            res.status(500).json({ error: 'Failed to delete user' });
        }
    }
});

// GET /api/users/:id/posts - Get user's posts
router.get('/:id/posts', [
    param('id').isInt().withMessage('User ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        // Verify user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const posts = await User.getUserPosts(userId, { page, limit });

        res.json(posts);
    } catch (error) {
        console.error('Error fetching user posts:', error);
        res.status(500).json({ error: 'Failed to fetch user posts' });
    }
});

// GET /api/users/:id/comments - Get user's comments
router.get('/:id/comments', [
    param('id').isInt().withMessage('User ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        // Verify user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const comments = await User.getUserComments(userId, { page, limit });

        res.json(comments);
    } catch (error) {
        console.error('Error fetching user comments:', error);
        res.status(500).json({ error: 'Failed to fetch user comments' });
    }
});

// GET /api/users/:id/boards - Get user's joined boards
router.get('/:id/boards', [
    param('id').isInt().withMessage('User ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;

        // Verify user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const boards = await User.getUserBoards(userId);

        res.json(boards);
    } catch (error) {
        console.error('Error fetching user boards:', error);
        res.status(500).json({ error: 'Failed to fetch user boards' });
    }
});

// GET /api/users/:id/stats - Get user statistics
router.get('/:id/stats', [
    param('id').isInt().withMessage('User ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.params.id;

        // Verify user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const stats = await User.getStats(userId);

        res.json(stats);
    } catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({ error: 'Failed to fetch user stats' });
    }
});

module.exports = router;
