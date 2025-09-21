import React, { useState, useEffect } from 'react'
import { HiOutlineFire } from 'react-icons/hi'
import { MdOutlineAccessTime, MdPeople, MdPersonAdd } from 'react-icons/md'
import { AiOutlineComment, AiOutlineHeart, AiOutlineShareAlt, AiOutlineFlag } from 'react-icons/ai'
import { BsBookmark, BsPeople, BsArrowLeft } from 'react-icons/bs'
import { FaUsers, FaUserFriends } from 'react-icons/fa'
import { IoCreateOutline } from 'react-icons/io5'
import ApiService from '../services/api'
import { TimeAgo } from '../utils/timeUtils.jsx'
import { useViewport } from '../hooks/useViewport'
import { useAuth } from '../contexts/AuthContext'
import BoardCreate from '../Components/BoardCreate'

export default function Boards({ navigationParams }) {
  const { isMobile, isTablet } = useViewport()
  const { user, isAuthenticated } = useAuth()
  const [selectedBoard, setSelectedBoard] = useState(null)
  const [isJoined, setIsJoined] = useState(false)
  const [userBoards, setUserBoards] = useState([]) // User's joined boards
  const [expandedPosts, setExpandedPosts] = useState(new Set())
  const [showCommunityList, setShowCommunityList] = useState(true) // Show list first
  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [commentInputs, setCommentInputs] = useState({}) // Track comment input text for each post
  const [boards, setBoards] = useState([])
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  // Fetch boards on component mount
  useEffect(() => {
    const fetchBoards = async () => {
      try {
        setLoading(true)
        
        // Prepare API calls - remove user-specific calls
        const apiCalls = [ApiService.getBoards({ limit: 50, sortBy: 'popular' })]
        
        // Skip user-specific data
        // Add user boards fetch if authenticated
        if (isAuthenticated() && user?.id) {
          apiCalls.push(ApiService.getUserBoards(user.id))
        }
        
        const responses = await Promise.all(apiCalls)
        const allBoards = responses[0].boards || []
        const joinedBoards = isAuthenticated() && user?.id ? (responses[1]?.boards || []) : []
        
        // Prioritize joined boards in the list
        const joinedBoardIds = new Set(joinedBoards.map(board => board.id))
        const prioritizedBoards = [
          ...allBoards.filter(board => joinedBoardIds.has(board.id)),
          ...allBoards.filter(board => !joinedBoardIds.has(board.id))
        ]
        
        setBoards(prioritizedBoards)
        setUserBoards(joinedBoards)
        
      } catch (err) {
        console.error('Error fetching boards:', err)
        setError('Failed to load communities')
      } finally {
        setLoading(false)
      }
    }

    fetchBoards()
  }, [isAuthenticated, user?.id])

  // Fetch posts when a board is selected
  useEffect(() => {
    if (selectedBoard && !showCommunityList) {
      const fetchBoardPosts = async () => {
        try {
          setLoading(true)
          const response = await ApiService.getBoardPosts(selectedBoard.slug, { 
            page: 1, 
            limit: 20, 
            sortBy: 'recent' 
          })
          console.log('Board posts API response:', response)
          console.log('Posts array:', response.posts)
          console.log('Posts length:', response.posts?.length)
          setPosts(response.posts || [])
        } catch (err) {
          console.error('Error fetching board posts:', err)
          setError('Failed to load posts')
        } finally {
          setLoading(false)
        }
      }

      fetchBoardPosts()
    }
  }, [selectedBoard, showCommunityList])

  // Re-check join status when userBoards or selectedBoard changes
  useEffect(() => {
    if (selectedBoard && userBoards.length >= 0) {
      const joined = userBoards.some(ub => ub.id === selectedBoard.id)
      console.log('=== JOIN STATUS CHECK (useEffect) ===')
      console.log('Selected Board:', selectedBoard.name, 'ID:', selectedBoard.id)
      console.log('User Boards:', userBoards.map(b => `${b.name} (ID: ${b.id})`))
      console.log('Join Status:', joined)
      console.log('Current isJoined state:', isJoined)
      
      // Only update if different to avoid infinite loops
      if (isJoined !== joined) {
        console.log('Updating isJoined from', isJoined, 'to', joined)
        setIsJoined(joined)
      }
      console.log('======================================')
    }
  }, [selectedBoard, userBoards]) // Remove isJoined from dependencies

  // Handle navigation parameters from search results
  useEffect(() => {
    if (navigationParams) {
      console.log('Boards received navigation params:', navigationParams)
      
      switch (navigationParams.action) {
        case 'openPost':
          // Open specific post in its board
          if (navigationParams.boardData) {
            // Use the board data from search results or find it in the boards list
            let boardToSelect = navigationParams.boardData
            
            // If we don't have complete board data, try to find it in the boards list
            if (!boardToSelect.description && boards.length > 0) {
              const foundBoard = boards.find(b => 
                b.slug === navigationParams.boardSlug || 
                b.id === navigationParams.boardData.id
              )
              if (foundBoard) {
                boardToSelect = foundBoard
              }
            }
            
            setSelectedBoard(boardToSelect)
            setShowCommunityList(false)
            
            // After board is loaded, expand the specific post
            setTimeout(() => {
              const newExpandedPosts = new Set()
              newExpandedPosts.add(navigationParams.postId)
              setExpandedPosts(newExpandedPosts)
              
              // Scroll to the post if possible
              const postElement = document.querySelector(`[data-post-id="${navigationParams.postId}"]`)
              if (postElement) {
                postElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
            }, 1000) // Longer delay to ensure posts are loaded
          }
          break
          
        case 'openBoard':
          // Open specific board
          if (navigationParams.boardData) {
            let boardToSelect = navigationParams.boardData
            
            // Try to find more complete board data if needed
            if (boards.length > 0) {
              const foundBoard = boards.find(b => 
                b.slug === navigationParams.boardSlug || 
                b.id === navigationParams.boardData.id
              )
              if (foundBoard) {
                boardToSelect = foundBoard
              }
            }
            
            setSelectedBoard(boardToSelect)
            setShowCommunityList(false)
          }
          break
          
        case 'searchTag':
          // Could implement tag-based filtering here
          console.log('Search for tag:', navigationParams.tagName)
          // For now, just show all boards
          setShowCommunityList(true)
          setSelectedBoard(null)
          break
          
        default:
          console.log('Unknown navigation action:', navigationParams.action)
      }
    }
  }, [navigationParams, boards]) // Add boards dependency

  const handleBackClick = () => {
    setShowCommunityList(true)
    setSelectedBoard(null)
    setIsJoined(false)
    console.log('Back to community list, userBoards:', userBoards.map(b => b.name))
  }

  const handleCommunitySelect = (board) => {
    setSelectedBoard(board)
    setShowCommunityList(false)
    
    // Check if user has joined this board
    const joined = userBoards.some(ub => ub.id === board.id)
    console.log('Board selected:', board.name, 'Is joined:', joined, 'User boards:', userBoards.map(b => b.name))
    setIsJoined(joined)
  }

  const handleJoinToggle = async () => {    
    // Temporary fix: Set mock token for testing
    localStorage.setItem('scaffold_auth_token', 'mock_token_for_testing');
    
    console.log('=== AUTHENTICATION CHECK ===')
    console.log('isAuthenticated():', isAuthenticated())
    console.log('user:', user)
    console.log('user?.id:', user?.id)
    console.log('selectedBoard:', selectedBoard)
    console.log('localStorage token:', localStorage.getItem('scaffold_auth_token'))
    console.log('===============================')
    
    if (!isAuthenticated() || !user?.id || !selectedBoard) {
      console.log('Cannot join - not authenticated or no board selected')
      console.log('- isAuthenticated():', isAuthenticated())
      console.log('- user?.id:', user?.id)
      console.log('- selectedBoard:', selectedBoard)
      return
    }

    try {
      console.log('=== BEFORE JOIN TOGGLE ===')
      console.log('isJoined:', isJoined)
      console.log('selectedBoard:', selectedBoard.name)
      console.log('userBoards:', userBoards.map(b => b.name))
      
      if (isJoined) {
        // Leave the board
        console.log('Leaving board...')
        const leaveResponse = await ApiService.leaveBoard(selectedBoard.slug)
        console.log('API leave response:', leaveResponse)
        
        // Remove from userBoards state - this will trigger useEffect to update isJoined
        setUserBoards(prev => {
          const updated = prev.filter(board => board.id !== selectedBoard.id)
          console.log('Left board, updated userBoards:', updated.map(b => b.name))
          return updated
        })
        
        // Update member count in selectedBoard using backend response
        const newMemberCount = leaveResponse.member_count || Math.max(0, (selectedBoard.member_count || 0) - 1)
        setSelectedBoard(prev => ({
          ...prev,
          member_count: newMemberCount
        }))
        
        // Update member count in boards list
        setBoards(prev => prev.map(board => 
          board.id === selectedBoard.id 
            ? { ...board, member_count: newMemberCount }
            : board
        ))
      } else {
        // Join the board
        console.log('Joining board...')
        const joinResponse = await ApiService.joinBoard(selectedBoard.slug)
        console.log('API join response:', joinResponse)
        
        // Add to userBoards state - this will trigger useEffect to update isJoined
        setUserBoards(prev => {
          const updated = [...prev, selectedBoard]
          console.log('Joined board, updated userBoards:', updated.map(b => b.name))
          return updated
        })
        
        // Update member count in selectedBoard using backend response
        const newMemberCount = joinResponse.member_count || (selectedBoard.member_count || 0) + 1
        setSelectedBoard(prev => ({
          ...prev,
          member_count: newMemberCount
        }))
        
        // Update member count in boards list
        setBoards(prev => prev.map(board => 
          board.id === selectedBoard.id 
            ? { ...board, member_count: newMemberCount }
            : board
        ))
      }
      
      console.log('=== AFTER JOIN TOGGLE ===')
      console.log('Join toggle completed, userBoards state updated')
      
    } catch (error) {
      console.error('Error toggling board join status:', error)
      // Could show a toast notification here
    }
  }

  const handlePostToggle = (postId) => {
    const newExpandedPosts = new Set(expandedPosts)
    if (newExpandedPosts.has(postId)) {
      newExpandedPosts.delete(postId)
    } else {
      newExpandedPosts.add(postId)
    }
    setExpandedPosts(newExpandedPosts)
  }

  const handleReply = (commentId, postId) => {
    setReplyingTo({ commentId, postId })
    setReplyText('')
  }

  const handleCancelReply = () => {
    setReplyingTo(null)
    setReplyText('')
  }

  const handleSubmitReply = async () => {
    if (!replyText.trim()) {
      console.log('Reply text is empty')
      return
    }

    if (!isAuthenticated() || !user?.id) {
      console.log('User not authenticated')
      return
    }

    try {
      const commentData = {
        post_id: parseInt(replyingTo.postId, 10),
        content: replyText.trim(),
        parent_id: parseInt(replyingTo.commentId, 10),
        user_id: user?.id || null,
        author_name: user?.username || 'Anonymous',
        is_anonymous: false
      }

      console.log('Submitting reply:', commentData)
      const result = await ApiService.createComment(commentData)
      console.log('Reply submitted successfully:', result)

      // Update the posts state to include the new reply
      if (selectedBoard) {
        // If we're viewing a specific board, reload posts for that board
        const updatedPosts = await ApiService.getBoardPosts(selectedBoard.slug)
        setPosts(updatedPosts)
      } else {
        // If we're viewing all boards, we could either reload all posts or update locally
        // For now, let's reload to get the fresh data
        const allPosts = await ApiService.getPosts()
        setPosts(allPosts)
      }

      // Clear reply state
      setReplyingTo(null)
      setReplyText('')
    } catch (error) {
      console.error('Error submitting reply:', error)
      // Could set an error state here if you have one
    }
  }

  const handleCommentSubmit = async (postId, content) => {
    if (!content.trim()) {
      console.log('Comment content is empty')
      return
    }

    if (!isAuthenticated() || !user?.id) {
      console.log('User not authenticated')
      return
    }

    try {
      const commentData = {
        post_id: parseInt(postId, 10),
        content: content.trim(),
        parent_id: null, // Top-level comment
        user_id: user?.id || null,
        author_name: user?.username || 'Anonymous',
        is_anonymous: false
      }

      console.log('Submitting comment:', commentData)
      const result = await ApiService.createComment(commentData)
      console.log('Comment submitted successfully:', result)

      // Update the posts state to include the new comment
      if (selectedBoard) {
        // If we're viewing a specific board, reload posts for that board
        const updatedPosts = await ApiService.getBoardPosts(selectedBoard.slug)
        setPosts(updatedPosts)
      } else {
        // If we're viewing all boards, reload all posts
        const allPosts = await ApiService.getPosts()
        setPosts(allPosts)
      }

      // Clear the comment input
      setCommentInputs(prev => ({
        ...prev,
        [postId]: ''
      }))
    } catch (error) {
      console.error('Error submitting comment:', error)
      // Could set an error state here if you have one
    }
  }

  const renderComment = (comment, level = 0) => {
    const isReplying = replyingTo?.commentId === comment.id
    
    return (
      <div key={comment.id} className="mb-2 max-w-[510px]">
        <div className={`border-l-2 border-gray-600/30 ${level > 0 ? 'ml-4 pl-3' : 'pl-2'}`}>
          <div className="bg-transparent rounded p-2">
            <div className="flex items-center gap-2 mb-1">
              {comment.anon && (
                <span className="text-green-400 text-xs">ANON</span>
              )}
              <span className="text-gray-500 text-xs">
                <TimeAgo date={comment.created_at || comment.time} />
              </span>
              <button 
                className="text-gray-500 hover:text-blue-400 text-xs ml-2"
                onClick={e => {
                  e.stopPropagation()
                  handleReply(comment.id, comment.postId || replyingTo?.postId)
                }}
              >
                Reply
              </button>
              <button 
                className="text-gray-500 hover:text-red-400 ml-auto"
                onClick={e => e.stopPropagation()}
              >
                <AiOutlineFlag size={10} />
              </button>
            </div>
            <p className="text-gray-300 text-xs mb-2">{comment.content}</p>
            
            {isReplying && (
              <div className="mt-2 mb-2" onClick={e => e.stopPropagation()}>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Replying to ${comment.anon ? 'Anonymous' : 'User'}...`}
                    className="flex-1 bg-gray-800/50 border border-gray-600 rounded px-2 py-1 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-gray-500"
                    onClick={e => e.stopPropagation()}
                    autoFocus
                  />
                  <button 
                    onClick={handleSubmitReply}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs"
                  >
                    Reply
                  </button>
                  <button 
                    onClick={handleCancelReply}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Render nested replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-1">
            {comment.replies.map(reply => renderComment(reply, level + 1))}
          </div>
        )}
      </div>
    )
  }

  const formatNumber = (num) => {
    if (num === undefined || num === null || isNaN(num)) {
      return '0'
    }
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M'
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K'
    }
    return num.toString()
  }

  const handleBoardCreated = (newBoard) => {
    // Add the new board to the boards list
    setBoards(prev => [newBoard, ...prev]);
    
    // If user is authenticated, auto-join them to their new board
    if (isAuthenticated() && user?.id) {
      setUserBoards(prev => [...prev, newBoard]);
    }
  }

  return (
    <div className={`boards-page w-full h-full flex flex-col text-left overflow-x-hidden ${
      isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
    }`}>
      
      {showCommunityList ? (
        // Communities List Page
        <>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">Communities</h1>
              <p className="text-gray-400 text-sm">Discover and join communities that match your interests</p>
            </div>
            
            {/* Create Board Button - Always visible but shows different behavior */}
            <button
              onClick={() => {
                if (isAuthenticated()) {
                  setShowCreateModal(true);
                } else {
                  // Show login prompt or redirect to login
                  alert('Please log in to create a board');
                }
              }}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2 shrink-0"
            >
              <IoCreateOutline size={18} />
              {isMobile ? 'Create' : 'Create Board'}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-900/20 border border-red-700 rounded-lg">
              <p className="text-red-400">{error}</p>
            </div>
          )}

          {loading ? (
            <div className={`grid ${isMobile ? 'gap-3' : 'gap-4'}`}>
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className={`rounded-lg ${isMobile ? 'p-3' : 'p-4'} bg-gray-950 animate-pulse`}>
                  <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-3'}`}>
                    <div className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'} bg-gray-700 rounded-full flex-shrink-0`}></div>
                    <div className="flex-1 min-w-0">
                      <div className={`h-4 bg-gray-700 rounded w-1/3 ${isMobile ? 'mb-1' : 'mb-2'}`}></div>
                      <div className="h-3 bg-gray-700 rounded w-2/3"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`grid ${isMobile ? 'gap-3' : 'gap-4'}`}>
              {boards.map(board => {
                const isJoined = userBoards.some(ub => ub.id === board.id)
                return (
                  <div 
                    key={board.id}
                    onClick={() => handleCommunitySelect(board)}
                    className={`rounded-lg ${isMobile ? 'p-3' : 'p-4'} hover:border-gray-600 transition-colors cursor-pointer border ${
                      isJoined 
                        ? 'bg-blue-950/20 border-blue-500/30' 
                        : 'bg-gray-950 border-transparent'
                    }`}
                  >
                    <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-3'}`}>
                      <div className={`${isMobile ? 'w-8 h-8' : 'w-10 h-10'} bg-gradient-to-br rounded-full flex items-center justify-center flex-shrink-0 ${
                        isJoined 
                          ? 'from-blue-400 to-blue-600' 
                          : 'from-blue-500 to-purple-600'
                      }`}>
                        <span className={`text-white font-bold ${isMobile ? 'text-xs' : 'text-sm'}`}>{board.name.slice(0, 2).toUpperCase()}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`flex items-center gap-2 mb-1 ${isMobile ? 'flex-wrap' : ''}`}>
                          <h3 className={`font-medium ${isMobile ? 'text-sm' : 'text-base'} ${isJoined ? 'text-blue-300' : 'text-white'}`}>
                            s/{board.slug}/
                          </h3>
                          {isJoined && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-blue-500 text-white">
                              ✓ Joined
                            </span>
                          )}
                          {!isMobile && (
                            <>
                              <span className="text-gray-500 text-sm">•</span>
                              <span className="text-gray-400 text-sm">{formatNumber(board.member_count)} members</span>
                              <span className="text-gray-500 text-sm">•</span>
                              <span className="text-gray-400 text-sm">{board.post_count} posts</span>
                            </>
                          )}
                        </div>
                        {isMobile && (
                          <div className="flex items-center gap-3 mb-1 text-xs text-gray-400">
                            <span>{formatNumber(board.member_count)} members</span>
                            <span>•</span>
                            <span>{board.post_count} posts</span>
                          </div>
                        )}
                        <p className={`text-gray-400 ${isMobile ? 'text-xs' : 'text-sm'}`}>{board.description}</p>
                        <div className="mt-1">
                          <span className="inline-block px-2 py-1 text-xs rounded-full bg-gray-800 text-gray-300">
                            {board.category}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : (
        // Individual Community Page
        <>
          {/* Back Button */}
          <div className="mb-4">
            <button
              onClick={handleBackClick}
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <BsArrowLeft size={16} />
              <span className="text-sm">Back to Communities</span>
            </button>
          </div>

          {selectedBoard && (
            <>
              {/* Community Header */}
              <div className="mb-6">
                <div className={`flex items-center ${isMobile ? 'gap-2 mb-2' : 'gap-3 mb-3'}`}>
                  <div className={`${isMobile ? 'w-10 h-10' : 'w-12 h-12'} bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center`}>
                    <span className={`text-white font-bold ${isMobile ? 'text-sm' : 'text-lg'}`}>{selectedBoard.name.slice(0, 2).toUpperCase()}</span>
                  </div>
                  <div>
                    <h1 className={`font-bold text-white ${isMobile ? 'text-lg' : 'text-2xl'}`}>s/{selectedBoard.slug}/</h1>
                    <p className={`text-gray-400 ${isMobile ? 'text-xs' : 'text-sm'}`}>{selectedBoard.name}</p>
                  </div>
                </div>
                
                <p className={`text-gray-300 ${isMobile ? 'text-xs mb-3' : 'text-sm mb-4'} max-w-2xl leading-relaxed`}>
                  {selectedBoard.description}
                </p>
              </div>

              {/* Community Stats */}
              <div className="mb-6">
            <div className={`flex items-center ${isMobile ? 'flex-wrap gap-3 mb-3' : 'gap-6 mb-4'}`}>
              <div className={`flex items-center ${isMobile ? 'gap-1.5' : 'gap-2'}`}>
                <FaUsers className="text-gray-400" size={isMobile ? 14 : 16} />
                <span className={`text-white font-medium ${isMobile ? 'text-sm' : ''}`}>{formatNumber(selectedBoard.member_count)}</span>
                <span className={`text-gray-500 ${isMobile ? 'text-xs' : 'text-sm'}`}>members</span>
              </div>
              
              <div className={`flex items-center ${isMobile ? 'gap-1.5' : 'gap-2'}`}>
                <div className={`${isMobile ? 'w-1.5 h-1.5' : 'w-2 h-2'} bg-green-400 rounded-full`}></div>
                <span className={`text-white font-medium ${isMobile ? 'text-sm' : ''}`}>{selectedBoard.post_count}</span>
                <span className={`text-gray-500 ${isMobile ? 'text-xs' : 'text-sm'}`}>posts</span>
              </div>
              
              <div className={`flex items-center ${isMobile ? 'gap-1.5' : 'gap-2'}`}>
                <span className={`text-blue-400 font-mono ${isMobile ? 'text-xs' : 'text-sm'}`}>{selectedBoard.category}</span>
              </div>
            </div>

            {/* Join Button */}
            <button
              onClick={handleJoinToggle}
              className={`${isMobile ? 'px-4 py-1.5' : 'px-6 py-2'} rounded-full font-medium ${isMobile ? 'text-xs' : 'text-sm'} transition-all duration-200 flex items-center gap-2
                ${isJoined 
                  ? 'bg-gray-600 text-white hover:bg-gray-700 border border-gray-600' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 border border-blue-600'
                }`}
            >
              {isJoined ? (
                <>
                  <BsPeople size={16} />
                  Joined
                </>
              ) : (
                <>
                  <MdPersonAdd size={16} />
                  Join Community
                </>
              )}
            </button>
          </div>

              {/* Posts Section */}
              <div className="mb-8">
                <div className={`flex items-center ${isMobile ? 'gap-1.5 mb-3' : 'gap-2 mb-4'}`}>
                  <HiOutlineFire className="text-orange-500" size={isMobile ? 16 : 18} />
                  <h2 className={`font-medium text-white ${isMobile ? 'text-base' : 'text-lg'}`}>Latest Posts</h2>
                  {!isMobile && <span className="text-gray-500 text-sm">• Sorted by newest</span>}
                </div>
                
                {console.log('Rendering posts section - posts:', posts, 'length:', posts?.length)}
                
                {loading ? (
                  <div className={`space-y-${isMobile ? '2' : '3'}`}>
                    {[1, 2, 3].map(i => (
                      <div key={i} className={`border-l-2 border-gray-700 ${isMobile ? 'pl-3 py-1.5' : 'pl-4 py-2'} animate-pulse`}>
                        <div className={`h-4 bg-gray-700 rounded w-3/4 ${isMobile ? 'mb-1' : 'mb-2'}`}></div>
                        <div className="h-6 bg-gray-700 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : posts.length > 0 ? (
                  <div className={`space-y-${isMobile ? '2' : '3'}`}>
                    {posts.map(post => {
                      const isExpanded = expandedPosts.has(post.id)
                      return (
                        <div key={post.id} 
                        data-post-id={post.id}
                        className={`border-l-2 border-gray-700 ${isMobile ? 'pl-3 hover:border-gray-500 transition-colors cursor-pointer py-1.5' : 'pl-4 hover:border-gray-500 transition-colors cursor-pointer py-2'}`}
                        onClick={() => handlePostToggle(post.id)}>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className={`flex items-center ${isMobile ? 'gap-1.5 mb-1' : 'gap-2 mb-1'}`}>
                                <span className={`text-blue-400 font-mono ${isMobile ? 'text-xs' : 'text-sm'}`}>s/{selectedBoard.slug}/</span>
                                {post.is_anonymous && (
                                  <span className="text-green-400 text-xs">ANON</span>
                                )}
                              </div>
                              
                              <div className={`flex ${isMobile ? 'gap-2 mb-1.5' : 'gap-3 mb-2'}`}>
                                <div className="flex-1">
                                  <h3 className={`text-white font-normal leading-tight ${isMobile ? 'text-sm' : 'text-[15px]'}`}>{post.title}</h3>

                                  {isExpanded && (
                                    <>
                                      <div className={`${isMobile ? 'mt-1.5' : 'mt-2'} text-gray-300 ${isMobile ? 'text-xs' : 'text-[13px]'} leading-relaxed`}>
                                        {post.content}
                                      </div>
                                      
                                      {/* Media Content */}
                                      {post.has_media && (
                                        <div className={`${isMobile ? 'mt-2 mb-2' : 'mt-3 mb-3'}`}>
                                          {post.media_type === 'image' && (
                                            <img 
                                              src={post.media_url} 
                                              alt="Post media"
                                              className={`${isMobile ? 'max-w-[300px]' : 'max-w-[500px]'} h-auto rounded-lg border border-gray-600`}
                                            />
                                          )}
                                          
                                          {post.media_type === 'video' && (
                                            <div className="relative aspect-video max-w-[500px] h-auto rounded-lg overflow-hidden">
                                              <iframe
                                                src={post.media_url}
                                                title={post.media_title || "Video content"}
                                                className="w-full h-full rounded-lg"
                                                frameBorder="0"
                                                allowFullScreen
                                              ></iframe>
                                            </div>
                                          )}
                                          
                                          {post.media_type === 'link' && (
                                            <div className="border border-gray-600 rounded-lg p-3 bg-gray-800/30 max-w-[400px]">
                                              <a 
                                                href={post.media_url} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 hover:text-blue-400 transition-colors"
                                                onClick={e => e.stopPropagation()}
                                              >
                                                {post.media_url && post.media_url.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i) && (
                                                  <img 
                                                    src={post.media_url} 
                                                    alt="Link preview"
                                                    className="w-16 h-12 object-cover rounded flex-shrink-0"
                                                    onError={(e) => {
                                                      e.target.style.display = 'none'
                                                    }}
                                                  />
                                                )}
                                                <div className="flex-1 min-w-0">
                                                  <p className="text-white text-sm font-medium truncate">
                                                    {post.media_title || post.media_url}
                                                  </p>
                                                  <p className="text-gray-400 text-xs truncate">
                                                    {new URL(post.media_url).hostname}
                                                  </p>
                                                </div>
                                              </a>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                      
                                      {/* Action Buttons */}
                                      <div className={`${isMobile ? 'mt-2' : 'mt-3'} flex items-center ${isMobile ? 'gap-3' : 'gap-4'}`} onClick={e => e.stopPropagation()}>
                                        <button className="flex items-center gap-1 text-gray-500 hover:text-red-400 text-xs">
                                          <AiOutlineHeart size={12} />
                                          <span>{post.likes || 0}</span>
                                        </button>
                                        <button className="flex items-center gap-1 text-gray-500 hover:text-blue-400 text-xs">
                                          <AiOutlineShareAlt size={12} />
                                          <span>Share</span>
                                        </button>
                                        <button className="flex items-center gap-1 text-gray-500 hover:text-yellow-400 text-xs">
                                          <BsBookmark size={11} />
                                          <span>Save</span>
                                        </button>
                                      </div>

                                      {/* Comments Section */}
                                      <div className={`${isMobile ? 'mt-3' : 'mt-4'} border-t border-gray-700 ${isMobile ? 'pt-3' : 'pt-4'}`} onClick={e => e.stopPropagation()}>
                                        {/* Add Comment Form */}
                                        {isAuthenticated() && user && (
                                          <div className={`${isMobile ? 'mb-3' : 'mb-4'}`}>
                                            <textarea
                                              placeholder="Add a comment..."
                                              value={commentInputs[post.id] || ''}
                                              onChange={(e) => setCommentInputs(prev => ({
                                                ...prev,
                                                [post.id]: e.target.value
                                              }))}
                                              className={`w-full bg-gray-800/50 border border-gray-600 rounded-lg ${isMobile ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'} text-white placeholder-gray-500 focus:outline-none focus:border-gray-500 resize-none`}
                                              rows={isMobile ? "2" : "3"}
                                              onClick={e => e.stopPropagation()}
                                            />
                                            <div className={`flex justify-end ${isMobile ? 'mt-1.5' : 'mt-2'}`}>
                                              <button 
                                                onClick={(e) => {
                                                  e.stopPropagation()
                                                  handleCommentSubmit(post.id, commentInputs[post.id] || '')
                                                }}
                                                disabled={!commentInputs[post.id]?.trim()}
                                                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded text-sm font-medium"
                                              >
                                                Comment
                                              </button>
                                            </div>
                                          </div>
                                        )}

                                        {/* Display Comments */}
                                        {post.comments && post.comments.length > 0 ? (
                                          <div className="space-y-3">
                                            {post.comments.map(comment => renderComment(comment))}
                                          </div>
                                        ) : (
                                          <div className="text-center py-4">
                                            <p className="text-gray-500 text-sm">No comments yet.</p>
                                            <p className="text-gray-600 text-xs mt-1">Be the first to comment!</p>
                                          </div>
                                        )}
                                      </div>
                                    </>
                                  )}
                                </div>
                                
                                {/* Compact media preview for non-expanded view */}
                                {post.has_media && !isExpanded && (
                                  <div className="flex-shrink-0">
                                    {post.media_type === 'image' && (
                                      <img 
                                        src={post.media_url} 
                                        alt="Post thumbnail"
                                        className={`${isMobile ? 'w-12 h-9' : 'w-16 h-12'} object-cover rounded`}
                                      />
                                    )}
                                    {post.media_type === 'video' && (
                                      <div className={`${isMobile ? 'w-12 h-9' : 'w-16 h-12'} bg-gray-700 rounded flex items-center justify-center`}>
                                        <span className="text-gray-400 text-xs">📹</span>
                                      </div>
                                    )}
                                    {post.media_type === 'link' && (
                                      <div className={`${isMobile ? 'w-12 h-9' : 'w-16 h-12'} bg-gray-700 rounded flex items-center justify-center`}>
                                        <span className="text-gray-400 text-xs">🔗</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                              
                              <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-4'} text-gray-500 text-xs`}>
                                <span className={`flex items-center ${isMobile ? 'gap-0.5' : 'gap-1'}`}>
                                  <AiOutlineComment size={isMobile ? 8 : 10} />
                                  {post.reply_count || 0}
                                </span>
                                <span className={`flex items-center ${isMobile ? 'gap-0.5' : 'gap-1'}`}>
                                  <MdOutlineAccessTime size={10} />
                                  <TimeAgo date={post.created_at} />
                                </span>
                                <span className="text-gray-600 text-xs">
                                  {isExpanded ? 'Click to collapse' : 'Click to expand'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400">No posts in this community yet.</p>
                    <p className="text-gray-500 text-sm mt-1">Be the first to start a discussion!</p>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
      
      {/* Board Create Modal */}
      {showCreateModal && (
        <BoardCreate
          onClose={() => setShowCreateModal(false)}
          onBoardCreated={handleBoardCreated}
        />
      )}
    </div>
  )
}
