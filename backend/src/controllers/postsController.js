const Post = require('../models/Post');
const Board = require('../models/Board');
const Vote = require('../models/Vote');
const User = require('../models/User');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const { validationResult } = require('express-validator');
const { processVideoUrl } = require('../utils/videoUtils');
const { normalizeTimestampsOnObject, normalizeTimestampsOnArray } = require('../utils/timeUtils');

class PostsController {
  async getAllPosts(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;
      const trending = req.query.trending === 'true';
      let sort = req.query.sort || 'created_at';
      let sortOrder = req.query.order === 'asc' ? 'ASC' : 'DESC';

      // If sort=popular, use engagement metric
      if (sort === 'popular') {
        // SQLite: upvotes + likes + comment_count + saves
        sort = '(upvotes + likes + comment_count + saves)';
        sortOrder = 'DESC';
      }

      let posts;

      if (req.query.board) {
        const board = await Board.findByName(req.query.board);
        if (!board) {
          return res.status(404).json({ error: 'Board not found' });
        }

        posts = await Post.findByBoard(board.id, {
          limit,
          offset,
          sort: `${sort} ${sortOrder}`
        });
      } else {
        posts = await Post.findAll({
          limit,
          offset,
          sort: `${sort} ${sortOrder}`,
          trending
        });
      }

      // Load comments for each post and normalize timestamps
      const postsWithComments = await Promise.all(
        posts.map(async (post) => {
          try {
            const comments = await Comment.findByPost(post.id);
            const commentTree = Comment.buildCommentTree(comments);
            const normalizedPost = normalizeTimestampsOnObject(post);
            return {
              ...normalizedPost,
              comments: normalizeTimestampsOnArray(commentTree)
            };
          } catch (error) {
            console.warn('Failed to load comments for post', post.id, ':', error.message);
            return {
              ...normalizeTimestampsOnObject(post),
              comments: []
            };
          }
        })
      );

      res.json({
        posts: postsWithComments,
        pagination: {
          page,
          limit,
          hasMore: postsWithComments.length === limit
        }
      });
    } catch (error) {
      console.error('Error fetching posts:', error);
      res.status(500).json({ error: 'Failed to fetch posts' });
    }
  }

  async getPost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const postId = req.params.id;
      
      try {
        await Post.incrementViews(postId);
        const post = await Post.getWithComments(postId);
        // Normalize timestamps on post and nested comments before returning
        const normalized = normalizeTimestampsOnObject(post);
        if (normalized && normalized.comments) {
          normalized.comments = normalizeTimestampsOnArray(normalized.comments);
        }
        res.json(normalized);
      } catch (error) {
        if (error.message === 'Post not found') {
          return res.status(404).json({ error: 'Post not found' });
        }
        throw error; // Re-throw other errors
      }
    } catch (error) {
      console.error('Error fetching post:', error);
      res.status(500).json({ error: 'Failed to fetch post' });
    }
  }

  async createPost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      // Accept multiple media URLs (array) or legacy single media_url
      const { title, content, board_name, is_anonymous, author_name, media_type, media_url, media_title, thumbnail_url, media_urls } = req.body;

      const board = await Board.findByName(board_name);
      if (!board) {
        return res.status(404).json({ error: 'Board not found' });
      }

      // Determine if user is authenticated
      const isAuthenticated = !!(req.user && req.user.id);

      // Handle user association based on authentication and anonymity preference
      let finalUserId = null;
      let finalAuthorName = 'Anonymous';
      let finalIsAnonymous = true;

      if (isAuthenticated && !is_anonymous) {
        finalUserId = req.user.id;
        finalAuthorName = author_name || req.user.username;
        finalIsAnonymous = false;
      } else if (isAuthenticated && is_anonymous) {
        finalUserId = req.user.id;
        finalAuthorName = 'Anonymous';
        finalIsAnonymous = true;
      } else {
        finalUserId = null;
        finalAuthorName = 'Anonymous';
        finalIsAnonymous = true;
      }

      // Accept multiple media files: media_urls (array of URLs)
      let finalMediaUrls = [];
      if (Array.isArray(media_urls) && media_urls.length > 0) {
        finalMediaUrls = media_urls;
      } else if (media_url) {
        // Fallback to legacy single media_url
        finalMediaUrls = [media_url];
      }

      // Process video URLs in the array
      finalMediaUrls = finalMediaUrls.map(url => {
        if (media_type === 'video' && url) {
          const videoProcessing = processVideoUrl(url);
          if (videoProcessing.isVideo && videoProcessing.embedUrl) {
            return videoProcessing.embedUrl;
          }
        }
        return url;
      });

      const postData = {
        board_id: board.id,
        user_id: finalUserId,
        title,
        content,
        author_name: finalAuthorName,
        is_anonymous: finalIsAnonymous,
        media_type: media_type || null,
        media_title: media_title || null,
        has_media: finalMediaUrls.length > 0,
        media_urls: JSON.stringify(finalMediaUrls),
        // Legacy fields for compatibility
        media_url: finalMediaUrls[0] || null
      };

      console.log('Creating post with data:', postData);
      const post = await Post.create(postData);

      res.status(201).json({
        message: 'Post created successfully',
        post
      });
    } catch (error) {
      console.error('Error creating post:', error);
      res.status(500).json({ error: 'Failed to create post' });
    }
  }

  async updatePost(req, res) {
    try {
      const postId = req.params.id;
      const updates = req.body;

      delete updates.id;
      delete updates.created_at;
      delete updates.user_id;
      delete updates.board_id;

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      if (req.user?.id !== post.user_id) {
        return res.status(403).json({ error: 'You can only edit your own posts' });
      }

      const updatedPost = await Post.update(postId, updates);

      if (!updatedPost) {
        return res.status(404).json({ error: 'Post not found' });
      }

      res.json({
        message: 'Post updated successfully',
        post: updatedPost
      });
    } catch (error) {
      console.error('Error updating post:', error);
      res.status(500).json({ error: 'Failed to update post' });
    }
  }

  async deletePost(req, res) {
    try {
      const postId = req.params.id;
      
      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      if (req.user?.id !== post.user_id) {
        return res.status(403).json({ error: 'You can only delete your own posts' });
      }

      await Post.delete(postId);

      res.json({ message: 'Post deleted successfully' });
    } catch (error) {
      console.error('Error deleting post:', error);
      res.status(500).json({ error: 'Failed to delete post' });
    }
  }

  async votePost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const postId = req.params.id;
      const { vote_type } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: 'Authentication required for voting' });
      }

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const voteResult = await Vote.recordVote(userId, postId, null, vote_type);
      const voteCounts = await Vote.getVoteCounts(postId);

      await Post.updateVotes(postId, voteCounts.upvotes, voteCounts.downvotes);

      res.json({
        success: true,
        message: 'Vote recorded successfully',
        action: voteResult.action,
        upvotes: voteCounts.upvotes,
        downvotes: voteCounts.downvotes,
        userVote: voteResult.action === 'removed' ? null : (voteResult.newVote || vote_type)
      });
    } catch (error) {
      console.error('Error voting on post:', error);
      res.status(500).json({ error: 'Failed to record vote' });
    }
  }

  async likePost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const postId = req.params.id;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: 'Authentication required for liking posts' });
      }

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const likeResult = await Like.toggleLike(userId, postId);
      const totalLikes = await Like.getLikeCount(postId);

      res.json({
        success: true,
        message: likeResult.action === 'liked' ? 'Post liked successfully' : 'Post unliked successfully',
        isLiked: likeResult.isLiked,
        likes: totalLikes
      });
    } catch (error) {
      console.error('Error liking post:', error);
      res.status(500).json({ error: 'Failed to like post' });
    }
  }

  async savePost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const postId = req.params.id;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: 'Authentication required for saving posts' });
      }

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const user = await User.findById(userId);
      let savedPosts = JSON.parse(user.saved_posts || '[]');
      
      const isSaved = savedPosts.includes(parseInt(postId));
      
      if (isSaved) {
        savedPosts = savedPosts.filter(id => id !== parseInt(postId));
      } else {
        savedPosts.push(parseInt(postId));
      }

      await User.update(userId, { saved_posts: JSON.stringify(savedPosts) });

      res.json({
        success: true,
        message: isSaved ? 'Post unsaved successfully' : 'Post saved successfully',
        isSaved: !isSaved
      });
    } catch (error) {
      console.error('Error saving post:', error);
      res.status(500).json({ error: 'Failed to save post' });
    }
  }

  async sharePost(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const postId = req.params.id;

      const post = await Post.findById(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Increment share count in database
      const newShareCount = (post.shares || 0) + 1;
      await Post.update(postId, { shares: newShareCount });

      res.json({
        success: true,
        message: 'Post shared successfully',
        shares: newShareCount
      });
    } catch (error) {
      console.error('Error sharing post:', error);
      res.status(500).json({ error: 'Failed to share post' });
    }
  }
}

module.exports = new PostsController();