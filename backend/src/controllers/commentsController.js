const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Vote = require('../models/Vote');
const User = require('../models/User');
const { validationResult } = require('express-validator');

class CommentsController {
  async getCommentsForPost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const postId = req.params.postId;

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const comments = await Comment.findByPost(postId);
      const commentTree = Comment.buildCommentTree(comments);

      res.json({
        post_id: postId,
        comments: commentTree,
        total_comments: comments.length
      });
    } catch (error) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ error: 'Failed to fetch comments' });
    }
  }

  async getComment(req, res) {
    try {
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
  }

  async createComment(req, res) {
    try {
      const { content, post_id, parent_id, is_anonymous, author_name } = req.body;

      const post = await Post.findById(post_id);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      if (parent_id) {
        const parentComment = await Comment.findById(parent_id);
        if (!parentComment) {
          return res.status(404).json({ error: 'Parent comment not found' });
        }

        if (parentComment.post_id !== post_id) {
          return res.status(400).json({ error: 'Parent comment does not belong to this post' });
        }
      }

      const commentData = {
        post_id,
        user_id: req.user?.id || null,
        parent_id: parent_id || null,
        content,
        author_name: is_anonymous ? null : (author_name || req.user?.username || 'Anonymous'),
        is_anonymous: is_anonymous || false
      };

      const comment = await Comment.create(commentData);

      if (req.user?.id) {
        if (parent_id) {
          await User.addUserReply(req.user.id, comment.id);
        } else {
          await User.addUserComment(req.user.id, comment.id);
        }
      }

      res.status(201).json({
        message: 'Comment created successfully',
        comment
      });
    } catch (error) {
      console.error('Error creating comment:', error);
      res.status(500).json({ error: 'Failed to create comment' });
    }
  }

  async updateComment(req, res) {
    try {
      const commentId = req.params.id;
      const updates = req.body;

      delete updates.id;
      delete updates.created_at;
      delete updates.user_id;
      delete updates.post_id;
      delete updates.parent_id;

      const comment = await Comment.findById(commentId);
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      if (req.user?.id !== comment.user_id) {
        return res.status(403).json({ error: 'You can only edit your own comments' });
      }

      const updatedComment = await Comment.update(commentId, updates);

      if (!updatedComment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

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
  }

  async deleteComment(req, res) {
    try {
      const commentId = req.params.id;
      
      const comment = await Comment.findById(commentId);
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      if (req.user?.id !== comment.user_id) {
        return res.status(403).json({ error: 'You can only delete your own comments' });
      }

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
  }

  async voteComment(req, res) {
    try {
      const commentId = req.params.id;
      const { vote_type } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: 'Authentication required for voting' });
      }

      const comment = await Comment.findById(commentId);
      if (!comment) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      const result = await Vote.recordVote(userId, null, commentId, vote_type);
      const voteCounts = await Vote.getVoteCounts(null, commentId);

      await Comment.updateVotes(commentId, voteCounts.upvotes, voteCounts.downvotes);

      res.json({
        message: 'Vote recorded successfully',
        vote: result,
        voteCounts
      });
    } catch (error) {
      console.error('Error voting on comment:', error);
      res.status(500).json({ error: 'Failed to record vote' });
    }
  }
}

module.exports = new CommentsController();