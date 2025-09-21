import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import ApiService from '../services/api'

/**
 * Custom hook for handling common post actions (vote, like, save, share)
 * Consolidates duplicate logic across multiple components
 */
export function usePostActions() {
  const { user, isAuthenticated } = useAuth()
  const [likedPosts, setLikedPosts] = useState(new Set())
  const [savedPosts, setSavedPosts] = useState(new Set())
  const [userVotes, setUserVotes] = useState({})
  const [commentVotes, setCommentVotes] = useState({})
  const [error, setError] = useState('')

  const handlePostVote = async (postId, voteType, onSuccess) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to vote')
      return
    }

    try {
      const result = await ApiService.votePost(postId, voteType)
      
      // Update user votes state
      setUserVotes(prev => ({
        ...prev,
        [postId]: result.userVote
      }))

      // Call success callback if provided (for updating parent component state)
      if (onSuccess) {
        onSuccess(postId, result)
      }

      console.log(`✅ Post ${postId} voted ${voteType > 0 ? 'up' : 'down'}`)
    } catch (error) {
      console.error('Error voting on post:', error)
      setError('Failed to vote on post')
    }
  }

  const handleLike = async (postId, onSuccess) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to like posts')
      return
    }

    try {
      const result = await ApiService.likePost(postId)
      
      setLikedPosts(prev => {
        const newLiked = new Set(prev)
        if (result.isLiked) {
          newLiked.add(postId)
        } else {
          newLiked.delete(postId)
        }
        return newLiked
      })

      // Call success callback if provided
      if (onSuccess) {
        onSuccess(postId, result)
      }

      console.log(`✅ Post ${postId} ${result.isLiked ? 'liked' : 'unliked'}, total likes: ${result.likes}`)
    } catch (error) {
      console.error('Error liking post:', error)
      setError('Failed to like post')
    }
  }

  const handleSave = async (postId, onSuccess) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to save posts')
      return
    }

    try {
      const result = await ApiService.savePost(postId)
      setSavedPosts(prev => new Set(
        result.isSaved ? [...prev, postId] : [...prev].filter(id => id !== postId)
      ))

      // Call success callback if provided
      if (onSuccess) {
        onSuccess(postId, result)
      }

      console.log(`✅ Post ${postId} ${result.isSaved ? 'saved' : 'unsaved'}`)
    } catch (error) {
      console.error('Error saving post:', error)
      setError('Failed to save post')
    }
  }

  const handleShare = async (postId) => {
    try {
      const postUrl = `${window.location.origin}/post/${postId}`
      await navigator.clipboard.writeText(postUrl)
      console.log('Post URL copied to clipboard!')
    } catch (error) {
      console.error('Error sharing post:', error)
      // Fallback for browsers that don't support clipboard API
      const postUrl = `${window.location.origin}/post/${postId}`
      prompt('Copy this URL:', postUrl)
    }
  }

  const handleCommentVote = async (commentId, voteType, onSuccess) => {
    if (!isAuthenticated() || !user?.id) {
      setError('Please log in to vote on comments')
      return
    }

    try {
      const result = await ApiService.voteComment(commentId, voteType)
      
      // Update comment votes state
      setCommentVotes(prev => ({
        ...prev,
        [commentId]: result.userVote
      }))

      // Call success callback if provided
      if (onSuccess) {
        onSuccess(commentId, result)
      }

      console.log(`✅ Comment ${commentId} voted ${voteType > 0 ? 'up' : 'down'}`)
    } catch (error) {
      console.error('Error voting on comment:', error)
      setError('Failed to vote on comment')
    }
  }

  const clearError = () => setError('')

  return {
    // State
    likedPosts,
    savedPosts,
    userVotes,
    commentVotes,
    error,
    
    // Actions
    handlePostVote,
    handleLike,
    handleSave,
    handleShare,
    handleCommentVote,
    clearError,
    
    // Setters for external state management
    setLikedPosts,
    setSavedPosts,
    setUserVotes,
    setCommentVotes
  }
}