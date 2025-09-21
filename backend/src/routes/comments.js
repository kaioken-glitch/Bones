const express = require('express');
const { body, validationResult, param } = require('express-validator');
const commentsController = require('../controllers/commentsController');
const { optionalAuth, authenticateToken } = require('../middleware/auth');
const { handleValidationErrors } = require('../utils/responseHelpers');

const router = express.Router();

// Validation middleware
const validateComment = [
    body('content')
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Content must be between 1 and 1000 characters'),
    body('post_id')
        .isInt()
        .withMessage('Post ID must be an integer'),
    body('parent_id')
        .optional({ nullable: true })
        .custom((value) => {
            if (value === null || value === undefined) return true;
            if (Number.isInteger(Number(value))) return true;
            throw new Error('Parent ID must be an integer or null');
        }),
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

const validateCommentUpdate = [
    body('content')
        .optional()
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Content must be between 1 and 1000 characters')
];

// GET /api/comments/post/:postId - Get comments for a specific post
router.get('/post/:postId', [
    optionalAuth,
    param('postId').isInt().withMessage('Post ID must be an integer')
], commentsController.getCommentsForPost);

// GET /api/comments/:id - Get single comment
router.get('/:id', [
    param('id').isInt().withMessage('Comment ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const commentId = req.params.id;
        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({ error: 'Comment not found' });
        }

        res.json(comment);
    } catch (error) {
        console.error('Error fetching comment:', error);
        res.status(500).json({ error: 'Failed to fetch comment' });
    }
});

// POST /api/comments - Create new comment
router.post('/', [optionalAuth, ...validateComment, handleValidationErrors], commentsController.createComment);

// PUT /api/comments/:id - Update comment
router.put('/:id', [
    param('id').isInt().withMessage('Comment ID must be an integer'),
    ...validateCommentUpdate
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const commentId = req.params.id;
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

        const updatedComment = await Comment.update(commentId, updates);

        res.json({
            message: 'Comment updated successfully',
            comment: updatedComment
        });
    } catch (error) {
        console.error('Error updating comment:', error);
        if (error.message === 'Comment not found') {
            res.status(404).json({ error: 'Comment not found' });
        } else {
            res.status(500).json({ error: 'Failed to update comment' });
        }
    }
});

// DELETE /api/comments/:id - Delete comment
router.delete('/:id', [
    param('id').isInt().withMessage('Comment ID must be an integer')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const commentId = req.params.id;
        
        await Comment.delete(commentId);

        res.json({ message: 'Comment deleted successfully' });
    } catch (error) {
        console.error('Error deleting comment:', error);
        if (error.message === 'Comment not found') {
            res.status(404).json({ error: 'Comment not found' });
        } else {
            res.status(500).json({ error: 'Failed to delete comment' });
        }
    }
});

// POST /api/comments/:id/vote - Vote on a comment
router.post('/:id/vote', [
    optionalAuth,
    param('id').isInt().withMessage('Comment ID must be an integer'),
    body('vote_type').isIn([1, -1]).withMessage('Vote type must be 1 (upvote) or -1 (downvote)'),
    handleValidationErrors
], commentsController.voteComment);

module.exports = router;
