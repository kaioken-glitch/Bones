const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const archiveController = require('../controllers/archiveController');
const { authenticateToken } = require('../middleware/auth');

// Middleware to ensure user is authenticated for all archive operations
router.use(authenticateToken);

// Archive a post
router.post('/posts/:postId', [
    param('postId').isInt().withMessage('Post ID must be an integer'),
    body('notes').optional().isString().isLength({ max: 500 }).withMessage('Notes must be a string with max 500 characters')
], archiveController.archivePost);

// Unarchive a post
router.delete('/posts/:postId', [
    param('postId').isInt().withMessage('Post ID must be an integer')
], archiveController.unarchivePost);

// Get user's archives
router.get('/', archiveController.getUserArchives);

// Get specific archive
router.get('/:archiveId', [
    param('archiveId').isInt().withMessage('Archive ID must be an integer')
], archiveController.getArchive);

// Check if a post is archived
router.get('/status/:postId', [
    param('postId').isInt().withMessage('Post ID must be an integer')
], archiveController.checkArchiveStatus);

module.exports = router;