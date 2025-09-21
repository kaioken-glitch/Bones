const Archive = require('../models/Archive');
const Post = require('../models/Post');
const { validationResult } = require('express-validator');

class ArchiveController {
    async archivePost(req, res) {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { postId } = req.params;
            const { notes } = req.body;
            const userId = req.user.id;

            // Check if already archived
            const isAlreadyArchived = await Archive.isArchived(userId, postId);
            if (isAlreadyArchived) {
                return res.status(400).json({ error: 'Post is already archived' });
            }

            // Get the full post data to create a snapshot
            const post = await Post.findById(postId);
            if (!post) {
                return res.status(404).json({ error: 'Post not found' });
            }

            // Create archive entry with full post snapshot
            const archive = await Archive.create({
                user_id: userId,
                post_id: parseInt(postId),
                post_snapshot: post,
                notes: notes || null
            });

            res.status(201).json({
                message: 'Post archived successfully',
                archive
            });

        } catch (error) {
            console.error('Error archiving post:', error);
            res.status(500).json({ error: 'Failed to archive post' });
        }
    }

    async unarchivePost(req, res) {
        try {
            const { postId } = req.params;
            const userId = req.user.id;

            const success = await Archive.deleteByUserAndPost(userId, postId);
            
            if (!success) {
                return res.status(404).json({ error: 'Archive not found' });
            }

            res.json({
                message: 'Post unarchived successfully'
            });

        } catch (error) {
            console.error('Error unarchiving post:', error);
            res.status(500).json({ error: 'Failed to unarchive post' });
        }
    }

    async getUserArchives(req, res) {
        try {
            const userId = req.user.id;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const offset = (page - 1) * limit;

            const archives = await Archive.findByUserId(userId, { limit, offset });
            const totalCount = await Archive.getArchiveCount(userId);

            res.json({
                archives,
                pagination: {
                    page,
                    limit,
                    total: totalCount,
                    hasMore: archives.length === limit
                }
            });

        } catch (error) {
            console.error('Error fetching user archives:', error);
            res.status(500).json({ error: 'Failed to fetch archives' });
        }
    }

    async getArchive(req, res) {
        try {
            const { archiveId } = req.params;
            const userId = req.user.id;

            const archive = await Archive.findById(archiveId);
            
            if (!archive) {
                return res.status(404).json({ error: 'Archive not found' });
            }

            // Ensure user can only access their own archives
            if (archive.user_id !== userId) {
                return res.status(403).json({ error: 'Access denied' });
            }

            res.json(archive);

        } catch (error) {
            console.error('Error fetching archive:', error);
            res.status(500).json({ error: 'Failed to fetch archive' });
        }
    }

    async checkArchiveStatus(req, res) {
        try {
            const { postId } = req.params;
            const userId = req.user.id;

            const isArchived = await Archive.isArchived(userId, postId);

            res.json({
                isArchived,
                postId: parseInt(postId)
            });

        } catch (error) {
            console.error('Error checking archive status:', error);
            res.status(500).json({ error: 'Failed to check archive status' });
        }
    }
}

module.exports = new ArchiveController();