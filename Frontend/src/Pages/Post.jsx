import React, { useState, useEffect, useRef } from 'react'
import { IoChevronBack, IoShareOutline, IoBookmarkOutline, IoBookmark } from 'react-icons/io5'
import { AiOutlineHeart, AiFillHeart, AiOutlineShareAlt, AiOutlineMessage } from 'react-icons/ai'
import { BiUpvote, BiDownvote, BiSolidUpvote, BiSolidDownvote } from 'react-icons/bi'
import { BsBookmark, BsBookmarkFill } from 'react-icons/bs'
import ApiService from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { formatTimeAgo } from '../utils/timeUtils.jsx'

export default function Post({ postId, setCurrentPage }) {
  const { user, isAuthenticated } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [expandedComments, setExpandedComments] = useState(new Set());
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [savedPosts, setSavedPosts] = useState(new Set());
  const [userVotes, setUserVotes] = useState({});

  // --- Carousel State ---
  let mediaUrls = [];
  if (post && post.media_urls) {
    if (typeof post.media_urls === 'string') {
      try {
        mediaUrls = JSON.parse(post.media_urls);
      } catch {
        mediaUrls = [];
      }
    } else if (Array.isArray(post.media_urls)) {
      mediaUrls = post.media_urls;
    }
  }
  const [carouselIndex, setCarouselIndex] = useState(0);
  useEffect(() => { setCarouselIndex(0); }, [post?.id]);
  const mediaCount = mediaUrls.length;
  const currentMedia = mediaUrls[carouselIndex] || {};
  const carouselRef = useRef();

  // Carousel navigation handlers
  const goPrev = () => setCarouselIndex(i => (i === 0 ? mediaCount - 1 : i - 1));
  const goNext = () => setCarouselIndex(i => (i === mediaCount - 1 ? 0 : i + 1));

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [carouselIndex, mediaCount]);

  // Swipe gesture support
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    let startX = null;
    let isDragging = false;
    // Touch events
    const onTouchStart = (e) => { startX = e.touches[0].clientX; isDragging = true; };
    const onTouchMove = (e) => {
      if (!isDragging || startX === null) return;
      const diff = e.touches[0].clientX - startX;
      if (Math.abs(diff) > 50) {
        if (diff > 0) goPrev();
        else goNext();
        isDragging = false;
        startX = null;
      }
    };
    const onTouchEnd = () => { isDragging = false; startX = null; };
    // Mouse events
    const onMouseDown = (e) => { startX = e.clientX; isDragging = true; };
    const onMouseMove = (e) => {
      if (!isDragging || startX === null) return;
      const diff = e.clientX - startX;
      if (Math.abs(diff) > 50) {
        if (diff > 0) goPrev();
        else goNext();
        isDragging = false;
        startX = null;
      }
    };
    const onMouseUp = () => { isDragging = false; startX = null; };
    el.addEventListener('touchstart', onTouchStart);
    el.addEventListener('touchmove', onTouchMove);
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('mousedown', onMouseDown);
    el.addEventListener('mousemove', onMouseMove);
    el.addEventListener('mouseup', onMouseUp);
    el.addEventListener('mouseleave', onMouseUp);
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('mouseleave', onMouseUp);
    };
  }, [carouselIndex, mediaCount]);

  // ...existing code...
  const handlePostVote = async (postId, voteType) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to vote');
      return;
    }
    try {
      // API call will handle socket emission automatically
      await ApiService.votePost(postId, voteType);
      // Note: Socket listeners will handle state updates
    } catch (error) {
      console.error('Error voting on post:', error);
      setError('Failed to vote on post');
    }
  };

  const handleLike = async (postId) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to like posts')
      return
    }

    try {
      // API call will handle socket emission automatically
      await ApiService.likePost(postId)
      // Note: Socket listeners will handle state updates
    } catch (error) {
      console.error('Error liking post:', error)
      setError('Failed to like post')
    }
  }

  const handleSave = async (postId) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to save posts')
      return
    }

    try {
      // API call will handle socket emission automatically
      await ApiService.savePost(postId)
      // Note: Socket listeners will handle state updates
    } catch (error) {
      console.error('Error saving post:', error)
      setError('Failed to save post')
    }
  }

  const handleShare = async (postId) => {
    try {
      // Increment share count via API
      await ApiService.sharePost(postId)
      
      // Copy URL to clipboard
      const postUrl = `${window.location.origin}/post/${postId}`
      await navigator.clipboard.writeText(postUrl)
      console.log('Post URL copied to clipboard!')
    } catch (error) {
      console.error('Error sharing post:', error)
      const postUrl = `${window.location.origin}/post/${postId}`
      prompt('Copy this URL:', postUrl)
    }
  }

  const handleCommentSubmit = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) {
      setError('Comment cannot be empty')
      return
    }

    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to comment')
      return
    }

    try {
      setSubmittingComment(true)
      const commentData = {
        post_id: parseInt(postId, 10),
        content: newComment.trim(),
        parent_id: null,
        user_id: user?.id || null,
        author_name: user?.username || 'Anonymous'
      }

      const result = await ApiService.createComment(commentData)
      
      // Note: Socket listeners will handle adding the comment to the UI
      setNewComment('')
    } catch (error) {
      console.error('Error creating comment:', error)
      setError('Failed to create comment')
    } finally {
      setSubmittingComment(false)
    }
  }

  const renderComment = (comment, depth = 0) => {
    const isExpanded = expandedComments.has(comment.id)
    const hasReplies = comment.replies && comment.replies.length > 0

    return (
      <div key={comment.id} className={`${depth > 0 ? 'ml-6 border-l border-gray-700 pl-4' : ''}`}>
        <div className="bg-gray-800/50 rounded-lg p-4 mb-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">
                {comment.author_name?.charAt(0).toUpperCase() || 'A'}
              </span>
            </div>
            <span className="text-gray-300 text-sm">{comment.author_name || 'Anonymous'}</span>
            <span className="text-gray-500 text-xs">•</span>
            <span className="text-gray-500 text-xs">{formatTimeAgo(comment.created_at)}</span>
          </div>
          
          <p className="text-gray-200 text-sm leading-relaxed mb-3">{comment.content}</p>
          
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1 text-gray-500 hover:text-blue-400 text-xs">
              <BiUpvote size={12} />
              <span>{comment.upvotes || 0}</span>
            </button>
            <button className="flex items-center gap-1 text-gray-500 hover:text-red-400 text-xs">
              <BiDownvote size={12} />
            </button>
            <button className="text-gray-500 hover:text-blue-400 text-xs">
              Reply
            </button>
          </div>
        </div>

        {hasReplies && isExpanded && (
          <div className="space-y-2">
            {comment.replies.map(reply => renderComment(reply, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading post...</p>
        </div>
      </div>
    )
  }

  if (error && !post) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button 
            onClick={() => setCurrentPage('Home')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Go Back Home
          </button>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 mb-4">Post not found</p>
          <button 
            onClick={() => setCurrentPage('Home')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            Go Back Home
          </button>
        </div>
      </div>
    )
  }

  // (Removed duplicate carousel state and effect code)

  return (
    <div className="Post w-full h-full flex flex-col px-8 py-6 overflow-y-auto">
      {/* Back Button */}
      <div className="mb-6">
        <button
          onClick={() => setCurrentPage('Home')}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <IoChevronBack size={20} />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Post Content */}
      <div className="bg-gray-800/50 rounded-lg p-6 mb-6">
        {/* Post Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-white font-bold">
              {post.author_name?.charAt(0).toUpperCase() || 'A'}
            </span>
          </div>
          <div>
            <p className="text-gray-200 font-medium">{post.author_name || 'Anonymous'}</p>
            <p className="text-gray-500 text-sm">
              {post.board_name && `s/${post.board_name}/`} • {formatTimeAgo(post.created_at)}
            </p>
          </div>
        </div>

        {/* Post Title */}
        <h1 className="text-2xl font-bold text-white mb-4">{post.title}</h1>

        {/* Post Content */}
        <div className="text-gray-200 leading-relaxed mb-6 whitespace-pre-wrap">
          {post.content}
        </div>

        {/* Media Carousel */}
        {mediaUrls.length > 0 && (
          <div className="mb-6">
            <div ref={carouselRef} className="relative w-full flex flex-col items-center select-none" style={{ touchAction: 'pan-y' }}>
              {/* Media Display */}
              <div className="w-full flex justify-center items-center">
                {(currentMedia.type === 'image' || !currentMedia.type) && currentMedia.url && (
                  <img
                    src={currentMedia.url || currentMedia}
                    alt={currentMedia.description || 'Post image'}
                    className="max-w-full h-auto rounded-lg"
                    style={{ maxHeight: '400px' }}
                  />
                )}
                {currentMedia.type === 'video' && currentMedia.url && (
                  <video
                    src={currentMedia.url}
                    controls
                    className="max-w-full h-auto rounded-lg"
                    style={{ maxHeight: '400px' }}
                  />
                )}
                {/* Fallback for legacy string URLs */}
                {!currentMedia.url && typeof currentMedia === 'string' && (
                  <img
                    src={currentMedia}
                    alt={'Post image'}
                    className="max-w-full h-auto rounded-lg"
                    style={{ maxHeight: '400px' }}
                  />
                )}
              </div>
              {/* Description */}
              {currentMedia.description && (
                <div className="mt-2 text-gray-300 text-center text-sm">
                  {currentMedia.description}
                </div>
              )}
              {/* Carousel Controls */}
              <div className="flex items-center justify-center gap-4 mt-4">
                <button
                  onClick={goPrev}
                  className="px-2 py-1 bg-gray-700 rounded-full text-white hover:bg-blue-600"
                  aria-label="Previous"
                >
                  &#8592;
                </button>
                {/* Dot Indicators */}
                <div className="flex gap-2">
                  {mediaUrls.map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-3 h-3 rounded-full inline-block ${carouselIndex === idx ? 'bg-blue-500' : 'bg-gray-500'}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setCarouselIndex(idx)}
                    />
                  ))}
                </div>
                <button
                  onClick={goNext}
                  className="px-2 py-1 bg-gray-700 rounded-full text-white hover:bg-blue-600"
                  aria-label="Next"
                >
                  &#8594;
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-6 pt-4 border-t border-gray-700">
          {/* Vote Buttons */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => handlePostVote(post.id, 1)}
              className={`flex items-center gap-1 text-sm ${
                userVotes[post.id] === 1 
                  ? 'text-green-400' 
                  : 'text-gray-500 hover:text-green-400'
              }`}
            >
              {userVotes[post.id] === 1 ? (
                <BiSolidUpvote size={16} />
              ) : (
                <BiUpvote size={16} />
              )}
              <span>{post.upvotes || 0}</span>
            </button>
            
            <button 
              onClick={() => handlePostVote(post.id, -1)}
              className={`flex items-center gap-1 text-sm ${
                userVotes[post.id] === -1 
                  ? 'text-red-400' 
                  : 'text-gray-500 hover:text-red-400'
              }`}
            >
              {userVotes[post.id] === -1 ? (
                <BiSolidDownvote size={16} />
              ) : (
                <BiDownvote size={16} />
              )}
              <span>{post.downvotes || 0}</span>
            </button>
          </div>

          {/* Like Button */}
          <button 
            onClick={() => handleLike(post.id)}
            className={`flex items-center gap-1 text-sm ${
              likedPosts.has(post.id) 
                ? 'text-red-400' 
                : 'text-gray-500 hover:text-red-400'
            }`}
          >
            {likedPosts.has(post.id) ? (
              <AiFillHeart size={16} />
            ) : (
              <AiOutlineHeart size={16} />
            )}
            <span>{post.likes || 0}</span>
          </button>

          {/* Comments Count */}
          <div className="flex items-center gap-1 text-gray-500 text-sm">
            <AiOutlineMessage size={16} />
            <span>{post.comments?.length || 0} comments</span>
          </div>

          {/* Share Button */}
          <button 
            onClick={() => handleShare(post.id)}
            className="flex items-center gap-1 text-gray-500 hover:text-blue-400 text-sm"
          >
            <AiOutlineShareAlt size={16} />
            <span>Share</span>
          </button>

          {/* Save Button */}
          <button 
            onClick={() => handleSave(post.id)}
            className={`flex items-center gap-1 text-sm ${
              savedPosts.has(post.id) 
                ? 'text-yellow-400' 
                : 'text-gray-500 hover:text-yellow-400'
            }`}
          >
            {savedPosts.has(post.id) ? (
              <BsBookmarkFill size={14} />
            ) : (
              <BsBookmark size={14} />
            )}
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Comments Section */}
      <div className="bg-gray-800/50 rounded-lg p-6">
        <h2 className="text-xl font-bold text-white mb-6">Comments</h2>

        {/* Add Comment Form */}
        {isAuthenticated() && user?.id ? (
          <form onSubmit={handleCommentSubmit} className="mb-6">
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-white text-sm font-bold">
                  {user?.username?.charAt(0).toUpperCase() || 'A'}
                </span>
              </div>
              <div className="flex-1">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="w-full p-3 border border-gray-600 rounded-lg bg-gray-900/30 text-white placeholder-gray-500 
                    focus:outline-none focus:border-blue-500 transition-colors resize-none"
                  rows="3"
                />
                <div className="flex justify-end gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setNewComment('')}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingComment || !newComment.trim()}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed 
                      text-white rounded-lg transition-colors"
                  >
                    {submittingComment ? 'Posting...' : 'Comment'}
                  </button>
                </div>
              </div>
            </div>
          </form>
        ) : (
          <div className="mb-6 p-4 border border-gray-600 rounded-lg bg-gray-800/30 text-center">
            <p className="text-gray-400 mb-2">Please log in to comment</p>
            <button
              onClick={() => setCurrentPage('Login')}
              className="text-blue-400 hover:text-blue-300 transition-colors"
            >
              Log In
            </button>
          </div>
        )}

        {/* Comments List */}
        {post.comments && post.comments.length > 0 ? (
          <div className="space-y-4">
            {post.comments.map(comment => renderComment(comment))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-400">No comments yet. Be the first to comment!</p>
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="mt-4 p-4 bg-red-900/20 border border-red-500/50 rounded-lg">
          <p className="text-red-400">{error}</p>
        </div>
      )}
    </div>
  )
}
