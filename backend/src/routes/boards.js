const express = require('express');
const { body, validationResult, param } = require('express-validator');
const Board = require('../models/Board');
const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const database = require('../config/database');
const { handleValidationErrors } = require('../utils/responseHelpers');
const { optionalAuth, authenticateToken } = require('../middleware/auth');
const { normalizeTimestampsOnArray } = require('../utils/timeUtils');

const router = express.Router();

// Validation middleware
const validateBoard = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Board name must be between 2 and 50 characters')
        .matches(/^[a-zA-Z0-9\s\-_]+$/)
        .withMessage('Board name can only contain letters, numbers, spaces, hyphens, and underscores'),
    body('slug')
        .trim()
        .isLength({ min: 2, max: 30 })
        .withMessage('Board slug must be between 2 and 30 characters')
        .matches(/^[a-z0-9\-_]+$/)
        .withMessage('Board slug can only contain lowercase letters, numbers, hyphens, and underscores'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Description must be less than 500 characters'),
    body('category')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Category must be less than 50 characters'),
    body('is_nsfw')
        .optional()
        .isBoolean()
        .withMessage('is_nsfw must be a boolean'),
    body('is_private')
        .optional()
        .isBoolean()
        .withMessage('is_private must be a boolean')
];

const validateBoardUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Board name must be between 2 and 50 characters')
        .matches(/^[a-zA-Z0-9\s\-_]+$/)
        .withMessage('Board name can only contain letters, numbers, spaces, hyphens, and underscores'),
    body('description')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Description must be less than 500 characters'),
    body('category')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Category must be less than 50 characters'),
    body('is_nsfw')
        .optional()
        .isBoolean()
        .withMessage('is_nsfw must be a boolean'),
    body('is_private')
        .optional()
        .isBoolean()
        .withMessage('is_private must be a boolean')
];

// GET /api/boards - Get all boards with filtering and pagination
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const category = req.query.category || '';
        const search = req.query.search || '';
        const sortBy = req.query.sortBy || 'popular'; // popular, recent, alphabetical

        const boards = await Board.findAll({ 
            page, 
            limit, 
            category, 
            search, 
            sortBy 
        });

        // Debug logging: report counts and sample timestamps
        try {
            const count = Array.isArray(boards?.boards) ? boards.boards.length : 0;
            console.log(`Boards endpoint: returning ${count} boards`);
            if (count > 0) {
                console.log('Sample board:', boards.boards[0].id, boards.boards[0].name, 'created_at=', boards.boards[0].created_at);
            }
        } catch (e) {
            console.warn('Failed to log boards debug info:', e && e.message);
        }

        // Normalize timestamps for frontend
        if (boards && Array.isArray(boards.boards)) {
            boards.boards = normalizeTimestampsOnArray(boards.boards);
        }

        res.json(boards);
    } catch (error) {
        console.error('Error fetching boards:', error);
        res.status(500).json({ error: 'Failed to fetch boards' });
    }
});

// GET /api/boards/popular - Get popular boards
router.get('/popular', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const boards = await Board.getPopular(limit);

        res.json(boards);
    } catch (error) {
        console.error('Error fetching popular boards:', error);
        res.status(500).json({ error: 'Failed to fetch popular boards' });
    }
});

// GET /api/boards/categories - Get all board categories
router.get('/categories', async (req, res) => {
    try {
        const categories = await Board.getCategories();
        res.json(categories);
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

// GET /api/boards/:slug - Get single board by slug
router.get('/:slug', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
        const board = await Board.findBySlug(slug);

        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        res.json(board);
    } catch (error) {
        console.error('Error fetching board:', error);
        res.status(500).json({ error: 'Failed to fetch board' });
    }
});

// GET /api/boards/:slug/posts - Get posts for a specific board
router.get('/:slug/posts', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const sortBy = req.query.sortBy || 'recent';
        
        // Convert sortBy to actual SQL sort string
        let sort = 'created_at DESC';
        if (sortBy === 'recent') sort = 'created_at DESC';
        if (sortBy === 'popular') sort = 'upvotes DESC';
        if (sortBy === 'oldest') sort = 'created_at ASC';
        
        // Calculate offset from page
        const offset = (page - 1) * limit;

        // Verify board exists
        const board = await Board.findBySlug(slug);
        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        const posts = await Post.findByBoard(board.id, { limit, offset, sort });

        // Load comments for each post
        const postsWithComments = await Promise.all(
            posts.map(async (post) => {
                try {
                    const comments = await Comment.findByPost(post.id);
                    const commentTree = Comment.buildCommentTree(comments);
                    return {
                        ...post,
                        comments: commentTree
                    };
                } catch (error) {
                    console.warn('Failed to load comments for post', post.id, ':', error.message);
                    return {
                        ...post,
                        comments: []
                    };
                }
            })
        );

        res.json({
            board: {
                id: board.id,
                name: board.name,
                slug: board.slug,
                description: board.description
            },
            posts: postsWithComments,
            pagination: {
                page,
                limit,
                hasMore: postsWithComments.length === limit
            }
        });
    } catch (error) {
        console.error('Error fetching board posts:', error);
        res.status(500).json({ error: 'Failed to fetch board posts' });
    }
});

// POST /api/boards - Create new board
router.post('/', validateBoard, handleValidationErrors, optionalAuth, async (req, res) => {
    try {

        const { name, slug, description, category, is_nsfw, is_private } = req.body;

        // Check if slug already exists
        const existingBoard = await Board.findBySlug(slug);
        if (existingBoard) {
            return res.status(409).json({ error: 'Board slug already exists' });
        }

        const boardData = {
            name,
            slug,
            description: description || '',
            category: category || 'General',
            creator_id: req.user?.id || null,
            is_nsfw: is_nsfw || false,
            is_private: is_private || false
        };

        const board = await Board.create(boardData);

        // Automatically add creator as member and moderator if authenticated
        if (req.user?.id) {
            try {
                // Use direct SQL to add creator as moderator
                const sql = 'INSERT INTO user_boards (user_id, board_id, is_moderator, joined_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)';
                database.prepare(sql).run(req.user.id, board.id, true);
                
                // Update member count
                Board.updateMemberCount(board.id);
            } catch (memberError) {
                console.warn('Failed to add creator as member:', memberError);
            }
        }

        res.status(201).json({
            message: 'Board created successfully',
            board
        });
    } catch (error) {
        console.error('Error creating board:', error);
        res.status(500).json({ error: 'Failed to create board' });
    }
});

// PUT /api/boards/:slug - Update board
router.put('/:slug', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters'),
    ...validateBoardUpdate
], optionalAuth, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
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

        // Find board by slug first to get ID
        const board = await Board.findBySlug(slug);
        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        const updatedBoard = await Board.update(board.id, updates);

        res.json({
            message: 'Board updated successfully',
            board: updatedBoard
        });
    } catch (error) {
        console.error('Error updating board:', error);
        if (error.message === 'Board not found') {
            res.status(404).json({ error: 'Board not found' });
        } else {
            res.status(500).json({ error: 'Failed to update board' });
        }
    }
});

// DELETE /api/boards/:slug - Delete board
router.delete('/:slug', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters')
], optionalAuth, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
        
        // Find board by slug first to get ID
        const board = await Board.findBySlug(slug);
        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        await Board.delete(board.id);

        res.json({ message: 'Board deleted successfully' });
    } catch (error) {
        console.error('Error deleting board:', error);
        if (error.message === 'Board not found') {
            res.status(404).json({ error: 'Board not found' });
        } else {
            res.status(500).json({ error: 'Failed to delete board' });
        }
    }
});

// POST /api/boards/:slug/join - Join a board
router.post('/:slug/join', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters')
], authenticateToken, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        // Find board by slug
        const board = await Board.findBySlug(slug);
        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        await Board.joinBoard(board.id, userId);
        
        // Also update user's joined_boards column for persistence
        await User.addJoinedBoard(userId, board.id);

        // Get updated board with new member count
        const updatedBoard = await Board.findBySlug(slug);
        
        res.json({ 
            message: 'Successfully joined board',
            board: updatedBoard,
            member_count: updatedBoard.member_count
        });
    } catch (error) {
        console.error('Error joining board:', error);
        if (error.message === 'User already joined this board') {
            res.status(409).json({ error: 'Already a member of this board' });
        } else {
            res.status(500).json({ error: 'Failed to join board' });
        }
    }
});

// POST /api/boards/:slug/leave - Leave a board
router.post('/:slug/leave', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters')
], authenticateToken, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        // Find board by slug
        const board = await Board.findBySlug(slug);
        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        await Board.leaveBoard(board.id, userId);
        
        // Also update user's joined_boards column for persistence
        await User.removeJoinedBoard(userId, board.id);

        // Get updated board with new member count
        const updatedBoard = await Board.findBySlug(slug);
        
        res.json({ 
            message: 'Successfully left board',
            board: updatedBoard,
            member_count: updatedBoard.member_count
        });
    } catch (error) {
        console.error('Error leaving board:', error);
        if (error.message === 'User is not a member of this board') {
            res.status(409).json({ error: 'Not a member of this board' });
        } else {
            res.status(500).json({ error: 'Failed to leave board' });
        }
    }
});

// GET /api/boards/:slug/members - Get board members
router.get('/:slug/members', [
    param('slug').trim().isLength({ min: 2, max: 30 }).withMessage('Board slug must be between 2 and 30 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const slug = req.params.slug;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        // Find board by slug
        const board = await Board.findBySlug(slug);
        if (!board) {
            return res.status(404).json({ error: 'Board not found' });
        }

        const members = await Board.getMembers(board.id, { page, limit });

        res.json({
            board: {
                id: board.id,
                name: board.name,
                slug: board.slug
            },
            ...members
        });
    } catch (error) {
        console.error('Error fetching board members:', error);
        res.status(500).json({ error: 'Failed to fetch board members' });
    }
});

// GET /api/boards/user/:userId - Get user's joined boards from user table
router.get('/user/:userId', [
    param('userId').isInt().withMessage('User ID must be an integer')
], authenticateToken, async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = parseInt(req.params.userId);
        
        // Verify user is requesting their own data or is admin
        if (req.user.id !== userId) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Get joined board IDs from user table
        const joinedBoardIds = await User.getJoinedBoards(userId);
        
        // Get full board details for each joined board
        const boards = [];
        for (const boardId of joinedBoardIds) {
            const board = await Board.findById(boardId);
            if (board) {
                boards.push({
                    id: board.id,
                    name: board.name,
                    slug: board.slug,
                    description: board.description,
                    category: board.category,
                    member_count: board.member_count
                });
            }
        }

        res.json({ 
            success: true,
            boards 
        });
    } catch (error) {
        console.error('Error fetching user boards:', error);
        res.status(500).json({ error: 'Failed to fetch user boards' });
    }
});

module.exports = router;