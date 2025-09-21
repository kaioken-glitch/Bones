const express = require('express');
const { body, validationResult, param, query } = require('express-validator');
const postsController = require('../controllers/postsController');
const { optionalAuth, authenticateToken } = require('../middleware/auth');
const { handleValidationErrors } = require('../utils/responseHelpers');

const router = express.Router();

// Validation middleware
const validatePost = [
    body('title')
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Title must be between 1 and 200 characters'),
    body('content')
        .trim()
        .isLength({ min: 1, max: 5000 })
        .withMessage('Content must be between 1 and 5000 characters'),
    body('board_name')
        .trim()
        .isLength({ min: 1 })
        .withMessage('Board name is required'),
    body('is_anonymous')
        .optional()
        .isBoolean()
        .withMessage('is_anonymous must be a boolean'),
    body('author_name')
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage('Author name must be less than 50 characters')
];

const validatePostUpdate = [
    body('title')
        .optional()
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Title must be between 1 and 200 characters'),
    body('content')
        .optional()
        .trim()
        .isLength({ min: 1, max: 5000 })
        .withMessage('Content must be between 1 and 5000 characters')
];

// GET /api/posts - Get all posts with pagination and filtering
router.get('/', [
    optionalAuth,
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('board').optional().trim(),
    query('trending').optional().isBoolean().withMessage('Trending must be a boolean'),
    query('sort').optional().isIn(['created_at', 'upvotes', 'view_count', 'comment_count'])
], postsController.getAllPosts);

// GET /api/posts/:id - Get single post with comments
router.get('/:id', [
    param('id').isInt().withMessage('Post ID must be an integer')
], postsController.getPost);

// POST /api/posts - Create new post
router.post('/', [optionalAuth, ...validatePost, handleValidationErrors], postsController.createPost);

// PUT /api/posts/:id - Update post
router.put('/:id', [
    param('id').isInt().withMessage('Post ID must be an integer'),
    ...validatePostUpdate
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const postId = req.params.id;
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

        const updatedPost = await Post.update(postId, updates);

        res.json({
            message: 'Post updated successfully',
            post: updatedPost
        });
    } catch (error) {
        console.error('Error updating post:', error);
        if (error.message === 'Post not found') {
            res.status(404).json({ error: 'Post not found' });
        } else {
            res.status(500).json({ error: 'Failed to update post' });
        }
    }
});

// DELETE /api/posts/:id - Delete post
router.delete('/:id', [
    param('id').isInt().withMessage('Post ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const postId = req.params.id;
        
        await Post.delete(postId);

        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Error deleting post:', error);
        if (error.message === 'Post not found') {
            res.status(404).json({ error: 'Post not found' });
        } else {
            res.status(500).json({ error: 'Failed to delete post' });
        }
    }
});

// POST /api/posts/:id/vote - Vote on a post
router.post('/:id/vote', [
    optionalAuth,
    param('id').isInt().withMessage('Post ID must be an integer'),
    body('vote_type').isIn([1, -1]).withMessage('Vote type must be 1 (upvote) or -1 (downvote)'),
    handleValidationErrors
], postsController.votePost);

// POST /api/posts/:id/like - Like/unlike a post
router.post('/:id/like', [
    optionalAuth,
    param('id').isInt().withMessage('Post ID must be an integer'),
    handleValidationErrors
], postsController.likePost);

// POST /api/posts/:id/save - Save/unsave a post
router.post('/:id/save', [
    optionalAuth,
    param('id').isInt().withMessage('Post ID must be an integer'),
    handleValidationErrors
], postsController.savePost);

// POST /api/posts/:id/share - Increment share count for a post
router.post('/:id/share', [
    param('id').isInt().withMessage('Post ID must be an integer'),
    handleValidationErrors
], postsController.sharePost);

module.exports = router;
