import React, { useState, useRef, useEffect } from 'react'
import { HiOutlineFire } from 'react-icons/hi'
import { BsGrid3X3Gap } from 'react-icons/bs'
import { MdOutlineAccessTime } from 'react-icons/md'
import { IoCreateOutline, IoVideocamOutline, IoLinkOutline } from 'react-icons/io5'
import { BiUserCircle } from 'react-icons/bi'
import { AiOutlineComment, AiOutlineHeart, AiOutlineShareAlt, AiOutlineFlag, AiFillHeart } from 'react-icons/ai'
import { BsBookmark, BsChevronLeft, BsChevronRight, BsBookmarkFill } from 'react-icons/bs'
import ApiService from '../services/api'
import RefreshOverlay from '../Components/RefreshOverlay'
import VideoPlayer from '../Components/VideoPlayer'
import { usePullToRefresh } from '../hooks/usePullToRefresh'
import { useAuth } from '../contexts/AuthContext'
import { useViewport } from '../hooks/useViewport'
import { usePostActions } from '../hooks/usePostActions'
import { formatNumberClean } from '../utils/numberUtils'
import { 
    calculateTimeRemaining, 
    getTimeRemainingClasses, 
    isEphemeralPost, 
    getPostTypeInfo,
    formatRelativeTime 
} from '../utils/ephemeralPosts'
import { getFirstVideoFromContent } from '../utils/videoUtils'
import { useTimeTracking } from '../hooks/useTimeTracking'
// import { parseMarkdown } from '../utils/markdown'

export default function Home({ triggerRefresh = 0, currentPage, setCurrentPage }) {
    const { user, isAuthenticated } = useAuth()
    const { isMobile, isTablet } = useViewport()
    const [selectedBoard, setSelectedBoard] = useState('all')
    const [expandedPosts, setExpandedPosts] = useState(new Set())
    const [replyingTo, setReplyingTo] = useState(null)
    const [replyText, setReplyText] = useState('')
    const [posts, setPosts] = useState([])
    const [boards, setBoards] = useState([])
    const [userBoards, setUserBoards] = useState([]) // User's joined boards
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [lastTriggerRefresh, setLastTriggerRefresh] = useState(0)
    const [postVotes, setPostVotes] = useState({}) // Track user votes on posts
    const [commentVotes, setCommentVotes] = useState({}) // Track user votes on comments
    const [postCounts, setPostCounts] = useState({}) // Track updated vote counts
    const [commentCounts, setCommentCounts] = useState({}) // Track updated comment vote counts
    const [commentInputs, setCommentInputs] = useState({}) // Track comment input text for each post
    const [likedPosts, setLikedPosts] = useState(new Set()) // Track liked posts
    const [savedPosts, setSavedPosts] = useState(new Set()) // Track saved posts
    const [archivedPosts, setArchivedPosts] = useState(new Set()) // Track archived posts
    const [lastPostCount, setLastPostCount] = useState(0) // Track post count for smart refresh
    const [hasNewPosts, setHasNewPosts] = useState(false) // Track if there are new posts to show
    const [lastRefreshTime, setLastRefreshTime] = useState(0) // Track when we last refreshed
    const [currentTime, setCurrentTime] = useState(Date.now()) // For real-time updates
    const [platformStats, setPlatformStats] = useState({
        activeUsers: 0,
        postsToday: 0,
        anonymousPercentage: 0
    }) // Platform statistics
    const scrollContainerRef = useRef(null)

    // Simple real-time update - force re-render every 30 seconds to update time displays
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(Date.now());
        }, 30000); // Update every 30 seconds

        return () => clearInterval(interval);
    }, []);

    // Use time tracking for real-time updates
    const timeTracking = useTimeTracking(posts)

    // Use the post actions hook for consistent action handling
    const { 
        handlePostVote: postVote, 
        handleLike: postLike, 
        handleShare: postShare, 
        handleSave: postSave, 
        handleCommentVote: commentVote 
    } = usePostActions({
        setPosts,
        setPostVotes,
        setPostCounts,
        setCommentVotes,
        setCommentCounts,
        setLikedPosts,
        setSavedPosts,
        setError
    });

    // Smart pull-to-refresh - only refresh when there are actually new posts OR after 1 hour
    const handleRefresh = async () => {
        try {
            setError(null)
            
            const now = Date.now()
            const oneHour = 60 * 60 * 1000 // 1 hour in milliseconds
            const timeSinceLastRefresh = now - lastRefreshTime
            
            // If we refreshed less than 1 hour ago, check for new posts first
            if (timeSinceLastRefresh < oneHour && posts.length > 0) {
                console.log('⏰ Less than 1 hour since last refresh, checking for new posts...');
                
                // Quick check for new posts without full refresh
                const newPostsResponse = await ApiService.getPosts({ page: 1, limit: 1, sortBy: 'recent' })
                const latestPost = newPostsResponse.posts?.[0]
                
                // If no new posts since last check, skip refresh
                if (latestPost && latestPost.id === posts[0]?.id) {
                    console.log('📰 No new posts detected, skipping refresh');
                    return;
                }
                
                console.log('🆕 New posts detected, refreshing data...');
            } else {
                console.log('🔄 Time-based refresh (1+ hour elapsed) or first load...');
            }
            
            // Only fetch public data on refresh
            const apiCalls = [
                ApiService.getPosts({ page: 1, limit: 10, sortBy: 'recent' }),
                ApiService.getBoards({ limit: 20, sortBy: 'popular' })
            ]

            const responses = await Promise.all(apiCalls)
            const [postsResponse, boardsResponse] = responses

            const newPosts = postsResponse.posts || []
            setPosts(newPosts)
            setLastPostCount(newPosts.length)

            // Keep existing user boards - don't refresh them automatically
            console.log('🔄 Refresh: keeping existing userBoards to avoid auth issues');            // Update boards
            const allBoards = boardsResponse.boards || []
            setBoards(allBoards)
            
            // Update last refresh time
            setLastRefreshTime(now);
            console.log('✅ Smart refresh completed');
        } catch (error) {
            console.error('Error refreshing data:', error)
            setError('Failed to refresh content')
        }
    }

    const {
        isRefreshing,
        isPulling,
        pullDistance,
        showOverlay,
        manualRefresh,
        touchHandlers
    } = usePullToRefresh(handleRefresh)

    // Trigger refresh when triggerRefresh prop changes (but not on initial render)
    useEffect(() => {
        if (triggerRefresh > 0 && triggerRefresh !== lastTriggerRefresh && currentPage === 'Home') {
            setLastTriggerRefresh(triggerRefresh)
            manualRefresh()
        }
    }, [triggerRefresh, currentPage, lastTriggerRefresh]) // Removed manualRefresh from dependencies

    // Reset states when navigating away from Home
    useEffect(() => {
        if (currentPage !== 'Home') {
            setExpandedPosts(new Set())
            setReplyingTo(null)
            setReplyText('')
        }
    }, [currentPage])

    // Listen for user login to load user boards
    useEffect(() => {
        const handleUserLogin = (event) => {
            console.log('👤 User logged in, loading boards...');
            loadUserBoards();
        };

        window.addEventListener('userLoggedIn', handleUserLogin);
        return () => window.removeEventListener('userLoggedIn', handleUserLogin);
    }, []);

    // Load user boards if user is already authenticated on mount
    useEffect(() => {
        if (isAuthenticated() && user?.id && userBoards.length === 0) {
            console.log('👤 User already authenticated, loading boards...');
            loadUserBoards();
        }
    }, [user?.id]);

    // Fetch posts and boards on component mount (with smart timing)
    useEffect(() => {
        let isMounted = true;
        
        const fetchData = async () => {
            try {
                if (!isMounted) return;
                
                const now = Date.now()
                const oneHour = 60 * 60 * 1000 // 1 hour in milliseconds
                const timeSinceLastRefresh = now - lastRefreshTime
                
                // Skip if we have data and it's been less than 1 hour
                if (posts.length > 0 && timeSinceLastRefresh < oneHour) {
                    console.log('⏭️ Skipping fetch - data is fresh (less than 1 hour old)');
                    setLoading(false);
                    return;
                }
                
                setLoading(true)
                setError(null)
                
                console.log('🔄 Fetching home data...', { 
                    isAuthenticated: isAuthenticated(), 
                    userId: user?.id,
                    timeSinceLastRefresh: Math.round(timeSinceLastRefresh / 1000 / 60) + ' minutes'
                });
                
                // Prepare API calls - only fetch public data
                const apiCalls = [
                    ApiService.getPosts({ page: 1, limit: 10, sortBy: 'recent' }),
                    ApiService.getBoards({ limit: 20, sortBy: 'popular' }),
                    ApiService.getPlatformStats()
                ]
                
                // Fetch all data in parallel
                const responses = await Promise.all(apiCalls)
                
                if (!isMounted) return;
                
                const [postsResponse, boardsResponse, statsResponse] = responses
                
                console.log('📥 API Responses:', {
                    posts: postsResponse?.posts?.length || 0,
                    boards: boardsResponse?.boards?.length || 0,
                    stats: statsResponse
                });
                
                // Debug timestamps
                if (postsResponse?.posts?.length > 0) {
                    console.log('🕐 Sample timestamps:', {
                        firstPost: {
                            id: postsResponse.posts[0].id,
                            created_at: postsResponse.posts[0].created_at,
                            formatted: formatRelativeTime(postsResponse.posts[0].created_at)
                        }
                    });
                }
                
                setPosts(postsResponse.posts || [])
                
                // No user boards on initial load - will be loaded when needed
                setUserBoards([])
                
                // Just set boards without prioritization on initial load
                const allBoards = boardsResponse.boards || []
                setBoards(allBoards)
                
                // Set platform stats
                setPlatformStats(statsResponse || {
                    activeUsers: 0,
                    postsToday: 0,
                    anonymousPercentage: 0
                })
                
                // Update last refresh time
                setLastRefreshTime(now);
            } catch (err) {
                console.error('Error fetching data:', err)
                setError('Failed to load content. Please check if the backend server is running.')
                // No fallback to dummy data - rely on API only
                setPosts([])
                setBoards([])
                setUserBoards([])
            } finally {
                if (isMounted) {
                    setLoading(false)
                }
            }
        }

        // Only fetch data if user authentication state is stable
        if (user !== null || !isAuthenticated()) {
            fetchData()
        }

        return () => {
            isMounted = false;
        }
    }, [user?.id]) // Only depend on user ID, not the entire user object

    // Load user-specific data (archives, likes, saves) when user is authenticated
    useEffect(() => {
        const loadUserData = async () => {
            if (!isAuthenticated() || !user?.id || posts.length === 0) return;
            
            try {
                // Load archived posts status for all current posts
                const archivePromises = posts.map(async (post) => {
                    try {
                        const status = await ApiService.checkArchiveStatus(post.id);
                        return { postId: post.id, isArchived: status.isArchived };
                    } catch (error) {
                        console.warn(`Failed to check archive status for post ${post.id}:`, error);
                        return { postId: post.id, isArchived: false };
                    }
                });
                
                const archiveStatuses = await Promise.all(archivePromises);
                const archivedPostIds = archiveStatuses
                    .filter(status => status.isArchived)
                    .map(status => status.postId);
                
                setArchivedPosts(new Set(archivedPostIds));
                console.log(`📥 Loaded archive status for ${archivedPostIds.length} posts`);
                
            } catch (error) {
                console.error('Error loading user data:', error);
            }
        };
        
        loadUserData();
    }, [user?.id, posts.length]);

    // Fetch posts when board selection changes
    useEffect(() => {
        const fetchPosts = async () => {
            if (selectedBoard === 'all') return
            
            try {
                setLoading(true)
                const response = await ApiService.getBoardPosts(selectedBoard, { 
                    page: 1, 
                    limit: 10, 
                    sortBy: 'recent' 
                })
                setPosts(response.posts || [])
            } catch (err) {
                console.error('Error fetching board posts:', err)
                setError('Failed to load board posts')
            } finally {
                setLoading(false)
            }
        }

        if (selectedBoard !== 'all') {
            fetchPosts()
        }
    }, [selectedBoard])

    const handleCommentVote = async (commentId, voteType) => {
        // Check if user is authenticated before voting
        if (!isAuthenticated() || !user?.id) {
            console.log('❌ Comment voting requires authentication');
            setError('Please log in to vote on comments');
            return;
        }
        
        try {
            const result = await ApiService.voteComment(commentId, voteType)
            
            // Update local vote tracking
            setCommentVotes(prev => ({ ...prev, [commentId]: result.userVote }))
            
            // Update local vote counts
            setCommentCounts(prev => ({
                ...prev,
                [commentId]: {
                    upvotes: result.upvotes,
                    downvotes: result.downvotes
                }
            }))

            // Update posts array to reflect comment vote changes
            setPosts(prevPosts => 
                prevPosts.map(post => ({
                    ...post,
                    comments: post.comments?.map(comment => 
                        comment.id === commentId 
                            ? { ...comment, upvotes: result.upvotes, downvotes: result.downvotes }
                            : comment
                    ) || []
                }))
            )
        } catch (error) {
            console.error('Error voting on comment:', error)
        }
    }

    // Like, Share, Save Functions
    const handleLike = async (postId) => {
        if (!isAuthenticated() || !user?.id) {
            console.log('❌ Liking requires authentication');
            setError('Please log in to like posts');
            return;
        }
        
        // Get current state for potential rollback
        const currentPost = posts.find(post => post.id === parseInt(postId));
        const wasLiked = likedPosts.has(postId);
        const currentLikes = currentPost?.likes || 0;
        
        // Optimistic update - update UI immediately
        setLikedPosts(prev => {
            const newSet = new Set(prev);
            if (wasLiked) {
                newSet.delete(postId);
            } else {
                newSet.add(postId);
            }
            return newSet;
        });
        
        // Update post like count optimistically
        setPosts(prevPosts => 
            prevPosts.map(post => 
                post.id === parseInt(postId) 
                    ? { ...post, likes: wasLiked ? currentLikes - 1 : currentLikes + 1 }
                    : post
            )
        );
        
        try {
            const result = await ApiService.likePost(postId);
            
            // Update with actual server response (in case counts differ)
            setPosts(prevPosts => 
                prevPosts.map(post => 
                    post.id === parseInt(postId) 
                        ? { ...post, likes: result.likes || 0 }
                        : post
                )
            );
            
            // Ensure liked state matches server response
            setLikedPosts(prev => {
                const newSet = new Set(prev);
                if (result.isLiked) {
                    newSet.add(postId);
                } else {
                    newSet.delete(postId);
                }
                return newSet;
            });
            
            console.log(`✅ Post ${postId} ${result.isLiked ? 'liked' : 'unliked'}, total likes: ${result.likes}`);
            
        } catch (error) {
            console.error('Error liking post:', error);
            
            // Rollback optimistic update on error
            setLikedPosts(prev => {
                const newSet = new Set(prev);
                if (wasLiked) {
                    newSet.add(postId);
                } else {
                    newSet.delete(postId);
                }
                return newSet;
            });
            
            setPosts(prevPosts => 
                prevPosts.map(post => 
                    post.id === parseInt(postId) 
                        ? { ...post, likes: currentLikes }
                        : post
                )
            );
            
            setError('Failed to like post');
        }
    }

    const handleShare = async (postId) => {
        try {
            // Copy post URL to clipboard
            const postUrl = `${window.location.origin}/post/${postId}`
            await navigator.clipboard.writeText(postUrl)
            
            // You could add a toast notification here
            console.log('Post URL copied to clipboard!')
        } catch (error) {
            console.error('Error sharing post:', error)
            // Fallback for browsers that don't support clipboard API
            const postUrl = `${window.location.origin}/post/${postId}`
            prompt('Copy this URL:', postUrl)
        }
    }

    const handleSave = async (postId) => {
        if (!isAuthenticated() || !user?.id) {
            console.log('❌ Saving requires authentication');
            setError('Please log in to save posts');
            return;
        }
        
        try {
            const result = await ApiService.savePost(postId)
            setSavedPosts(prev => new Set(result.isSaved ? [...prev, postId] : [...prev].filter(id => id !== postId)))
        } catch (error) {
            console.error('Error saving post:', error)
            setError('Failed to save post')
        }
    }

    const handleArchive = async (postId) => {
        if (!isAuthenticated() || !user?.id) {
            console.log('❌ Archiving requires authentication');
            setError('Please log in to archive posts');
            return;
        }
        
        try {
            const isAlreadyArchived = archivedPosts.has(postId);
            
            if (isAlreadyArchived) {
                await ApiService.unarchivePost(postId);
                setArchivedPosts(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(postId);
                    return newSet;
                });
                console.log(`📤 Post ${postId} unarchived`);
            } else {
                await ApiService.archivePost(postId);
                setArchivedPosts(prev => new Set([...prev, postId]));
                console.log(`📥 Post ${postId} archived`);
            }
        } catch (error) {
            console.error('Error archiving post:', error);
            setError('Failed to archive post');
        }
    }

    // Comment Functions
    const handleCommentSubmit = async (postId, content, parentId = null) => {
        if (!content.trim()) {
            setError('Comment cannot be empty');
            return;
        }
        
        try {
            const commentData = {
                post_id: parseInt(postId, 10),
                content: content.trim(),
                parent_id: parentId ? parseInt(parentId, 10) : null,
                user_id: user?.id || null,
                author_name: user?.username || 'Anonymous',
                is_anonymous: !isAuthenticated() || !user
            }
            
            const result = await ApiService.createComment(commentData)
            
            // Update the post's comments in local state
            setPosts(prevPosts => 
                prevPosts.map(post => {
                    if (post.id === postId) {
                        const newComment = {
                            id: result.id,
                            content: content.trim(),
                            anon: !isAuthenticated() || !user,
                            author_name: user?.username || 'Anonymous',
                            time: 'now',
                            replies: [],
                            upvotes: 0,
                            downvotes: 0
                        }
                        
                        if (parentId) {
                            // Add as reply to existing comment
                            const updateComments = (comments) => {
                                return comments.map(comment => {
                                    if (comment.id === parentId) {
                                        return {
                                            ...comment,
                                            replies: [...(comment.replies || []), newComment]
                                        }
                                    } else if (comment.replies) {
                                        return {
                                            ...comment,
                                            replies: updateComments(comment.replies)
                                        }
                                    }
                                    return comment
                                })
                            }
                            
                            return {
                                ...post,
                                comments: updateComments(post.comments || [])
                            }
                        } else {
                            // Add as top-level comment
                            return {
                                ...post,
                                comments: [...(post.comments || []), newComment],
                                replies: (post.replies || 0) + 1
                            }
                        }
                    }
                    return post
                })
            )
            
            // Clear reply state
            setReplyingTo(null)
            setReplyText('')
            
            
            // Clear the comment input after successful submission
            setCommentInputs(prev => ({
                ...prev,
                [postId]: ''
            }))
            
        } catch (error) {
            console.error('Error creating comment:', error)
            setError('Failed to post comment. Please try again.')
        }
    }

    const handleBoardToggle = (boardId) => {
        setSelectedBoard(boardId)
    }

    // Load user boards only when needed
    const loadUserBoards = async () => {
        if (!isAuthenticated() || !user?.id) return;
        
        try {
            const response = await ApiService.getUserBoards(user.id);
            if (response.success) {
                setUserBoards(response.boards || []);
                console.log('✅ Loaded user boards:', response.boards?.length || 0);
            }
        } catch (error) {
            console.log('⚠️ Could not load user boards, continuing without them');
        }
    }

    // Board join/leave functionality
    const handleBoardJoin = async (boardSlug) => {
        if (!isAuthenticated() || !user?.id) {
            setError('Please log in to join boards');
            return;
        }

        try {
            const response = await ApiService.joinBoard(boardSlug);
            
            // Update userBoards state immediately for responsive UI
            const boardToJoin = boards.find(board => board.slug === boardSlug);
            if (boardToJoin) {
                setUserBoards(prev => [...prev, boardToJoin]);
                
                // Also update the board's member count in the boards list
                setBoards(prevBoards => 
                    prevBoards.map(board => 
                        board.slug === boardSlug 
                            ? { ...board, member_count: (board.member_count || 0) + 1 }
                            : board
                    )
                );
                
                console.log(`✅ Successfully joined board: ${boardSlug}`);
                setError(null); // Clear any previous errors
            }
            
        } catch (error) {
            console.error('Error joining board:', error);
            if (error.message.includes('Already a member')) {
                setError('You are already a member of this board');
            } else {
                setError('Failed to join board. Please try again.');
            }
        }
    }

    const handleBoardLeave = async (boardSlug) => {
        if (!isAuthenticated() || !user?.id) {
            setError('Please log in to leave boards');
            return;
        }

        try {
            await ApiService.leaveBoard(boardSlug);
            
            // Update userBoards state immediately for responsive UI
            setUserBoards(prev => prev.filter(board => board.slug !== boardSlug));
            
            // Also update the board's member count in the boards list
            setBoards(prevBoards => 
                prevBoards.map(board => 
                    board.slug === boardSlug 
                        ? { ...board, member_count: Math.max((board.member_count || 1) - 1, 0) }
                        : board
                )
            );
            
            console.log(`✅ Successfully left board: ${boardSlug}`);
            setError(null); // Clear any previous errors
            
        } catch (error) {
            console.error('Error leaving board:', error);
            setError('Failed to leave board. Please try again.');
        }
    }

    const handlePostToggle = (postId) => {
        // Validate postId 
        if (!postId || isNaN(postId) || postId <= 0) {
            console.error('Invalid post ID:', postId)
            return
        }
        
        // Toggle post expansion instead of navigating to separate page
        setExpandedPosts(prev => {
            const newExpanded = new Set(prev)
            if (newExpanded.has(postId)) {
                newExpanded.delete(postId)
            } else {
                newExpanded.add(postId)
            }
            return newExpanded
        })
    }

    const handleReply = (commentId, postId) => {
        setReplyingTo({ commentId, postId })
        setReplyText('')
    }

    const scrollLeft = () => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollBy({ left: -200, behavior: 'smooth' })
        }
    }

    const scrollRight = () => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollBy({ left: 200, behavior: 'smooth' })
        }
    }

    const handleCancelReply = () => {
        setReplyingTo(null)
        setReplyText('')
    }

    const handleSubmitReply = () => {
        if (!replyText.trim() || !replyingTo) return
        
        handleCommentSubmit(
            replyingTo.postId, 
            replyText,
            replyingTo.commentId
        )
    }

    const renderComment = (comment, level = 0) => {
        const isReplying = replyingTo?.commentId === comment.id
        
        return (
            <div key={comment.id} className={`mb-2 ${isMobile ? 'max-w-full' : 'max-w-[510px]'}`}>
                <div className={`border-l-2 border-gray-600/30 ${level > 0 ? (isMobile ? 'ml-2 pl-2' : 'ml-4 pl-3') : 'pl-2'}`}>
                    <div className="bg-transparent rounded p-2">
                        <div className="flex items-center gap-2 mb-1">
                            {comment.anon && (
                                <span className="text-green-400 text-xs">ANON</span>
                            )}
                            <span className="text-gray-500 text-xs">
                                {formatRelativeTime(comment.created_at || comment.time).text}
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
                        
                        {/* Comment Action Buttons */}
                        <div className="flex items-center gap-3 mb-2">
                            {/* Upvote Button */}
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation()
                                    commentVote(comment.id, 1)
                                }}
                                className={`flex items-center gap-1 text-xs transition-colors ${
                                    commentVotes[comment.id] === 1 
                                        ? 'text-green-400' 
                                        : 'text-gray-500 hover:text-green-400'
                                }`}
                            >
                                <span className="text-sm">↑</span>
                                <span>{commentCounts[comment.id]?.upvotes || comment.upvotes || 0}</span>
                            </button>
                            
                            {/* Downvote Button */}
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation()
                                    commentVote(comment.id, -1)
                                }}
                                className={`flex items-center gap-1 text-xs transition-colors ${
                                    commentVotes[comment.id] === -1 
                                        ? 'text-red-400' 
                                        : 'text-gray-500 hover:text-red-400'
                                }`}
                            >
                                <span className="text-sm">↓</span>
                                <span>{commentCounts[comment.id]?.downvotes || comment.downvotes || 0}</span>
                            </button>
                            
                            {/* Reply Button */}
                            <button 
                                className="text-gray-500 hover:text-blue-400 text-xs"
                                onClick={e => {
                                    e.stopPropagation()
                                    handleReply(comment.id, comment.postId || replyingTo?.postId)
                                }}
                            >
                                Reply
                            </button>
                        </div>
                        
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

    const filteredPosts = selectedBoard === 'all' 
        ? posts
        : posts.filter(post => {
            // Check if the selected board matches the post's board
            // selectedBoard could be board ID or board slug
            return post.board_id === selectedBoard || 
                post.board_slug === selectedBoard ||
                (
                    typeof post.board_name === 'string' &&
                    typeof selectedBoard === 'string' &&
                    post.board_name.toLowerCase() === selectedBoard.toLowerCase()
                )
        })

    return (
        <div className={`Home w-full h-full flex flex-col text-left overflow-x-hidden relative ${
            isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
        }`}>
            {/* Pull-to-refresh zone - invisible area at the top */}
            <div 
                className="absolute top-0 left-0 right-0 h-24 z-40 pointer-events-auto"
                {...touchHandlers}
            />
            
            {/* Refresh Overlay */}
            <RefreshOverlay 
                isVisible={showOverlay}
                progress={pullDistance}
                isRefreshing={isRefreshing}
            />
            
            {/* Error State */}
            {error && (
                <div className="mb-4 p-4 bg-red-900/20 border border-red-700 rounded-lg">
                    <p className="text-red-400">{error}</p>
                    <p className="text-sm text-gray-400 mt-2">Using fallback data for now...</p>
                </div>
            )}
            
            {/* Welcome Section with Stats */}
            <div className="mb-8">
                {/* Title and Description */}
                <div className="mb-4">
                    <h1 className={`font-bold text-white mb-2 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>Scaffold</h1>
                    <p className={`text-gray-400 ${isMobile ? 'text-sm' : 'text-base'}`}>
                        Post anonymously, join discussions, no accounts required
                    </p>
                </div>
                
                {/* Stats Section */}
                <div className={`${isMobile ? 'grid grid-cols-2 gap-3' : isTablet ? 'flex flex-wrap gap-4' : 'flex items-center gap-6'} text-xs`}>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                        <span className="text-gray-500">{platformStats.activeUsers} active</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full"></div>
                        <span className="text-gray-500">{platformStats.postsToday} posts today</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-purple-400 rounded-full"></div>
                        <span className="text-gray-500">{platformStats.anonymousPercentage}% anonymous</span>
                    </div>
                    {!isRefreshing && !isMobile && (
                        <div className="flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-opacity">
                            <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse"></div>
                            <span className="text-gray-500 text-xs">Pull to refresh</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Board Filter Tags */}
            <div className="mb-6">
                <h2 className={`font-medium text-white mb-2 ${isMobile ? 'text-sm' : 'text-base'}`}>Browse by board</h2>
                <div className="relative">
                    {/* On mobile, render horizontally scrollable tag chips/buttons */}
                    {isMobile ? (
                        <div 
                            className="flex gap-1.5 overflow-x-auto scrollbar-hide py-2 px-0" 
                            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                        >
                            <button
                                onClick={() => handleBoardToggle('all')}
                                className={`px-2 py-1 rounded-full text-xs font-medium transition-all duration-200 border whitespace-nowrap relative
                                    ${selectedBoard === 'all'
                                        ? 'bg-gray-600 text-white border-gray-600' 
                                        : 'text-gray-300 border-gray-600 hover:border-gray-500 hover:text-white hover:bg-[#8993a4]/20'
                                    }`}
                            >
                                All boards
                            </button>
                            {boards.map(board => {
                                const isJoined = userBoards.some(ub => ub.id === board.id)
                                return (
                                    <div key={board.id || board.slug} className="flex items-center gap-1 flex-shrink-0">
                                        <button
                                            onClick={() => handleBoardToggle(board.slug || board.id)}
                                            className={`px-2 py-1 rounded-full text-xs font-medium transition-all duration-200 border whitespace-nowrap relative
                                                ${selectedBoard === (board.id || board.slug)
                                                    ? 'bg-gray-600 text-white border-gray-600' 
                                                    : isJoined
                                                    ? 'text-blue-300 border-blue-500/50 bg-blue-500/10 hover:border-blue-400 hover:text-blue-200 hover:bg-blue-500/20'
                                                    : 'text-gray-300 border-gray-600 hover:border-gray-500 hover:text-white hover:bg-[#8993a4]/20'
                                                }`}
                                        >
                                            {isJoined && (
                                                <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-400 rounded-full"></span>
                                            )}
                                            {board.name || `s/${board.slug}/`}
                                            {isJoined && (
                                                <span className="ml-1 text-[10px] opacity-75">✓</span>
                                            )}
                                        </button>
                                        {/* Join/Leave button - only show if authenticated */}
                                        {isAuthenticated() && user?.id && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    isJoined 
                                                        ? handleBoardLeave(board.slug)
                                                        : handleBoardJoin(board.slug);
                                                }}
                                                className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-all duration-200 border
                                                ${isJoined
                                                    ? 'text-red-300 border-red-500/50 bg-red-500/10 hover:border-red-400 hover:text-red-200 hover:bg-red-500/20'
                                                    : 'text-green-300 border-green-500/50 bg-green-500/10 hover:border-green-400 hover:text-green-200 hover:bg-green-500/20'
                                                }`}
                                                title={isJoined ? 'Leave board' : 'Join board'}
                                            >
                                                {isJoined ? '−' : '+'}
                                            </button>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        // Desktop/tablet horizontal chips (unchanged)
                        <>
                            {!isMobile && (
                                <button
                                    onClick={scrollLeft}
                                    className="absolute left-0 top-0 z-10 h-full w-8 bg-gradient-to-r from-gray-900 to-transparent flex items-center justify-start pl-1 hover:from-gray-800 transition-colors"
                                >
                                    <BsChevronLeft className="text-gray-400 hover:text-white" size={14} />
                                </button>
                            )}

                            <div 
                                ref={scrollContainerRef}
                                className={`flex gap-1.5 overflow-x-auto scrollbar-hide py-2 ${isMobile ? 'px-0' : 'px-8'}`}
                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                            >
                                {boards.map(board => {
                                    const isJoined = userBoards.some(ub => ub.id === board.id)
                                    return (
                                        <div key={board.id || board.slug} className="flex items-center gap-1 flex-shrink-0">
                                            <button
                                                onClick={() => handleBoardToggle(board.slug || board.id)}
                                                className={`px-2 py-1 rounded-full text-xs font-medium transition-all duration-200 border whitespace-nowrap relative
                                                ${selectedBoard === (board.id || board.slug)
                                                    ? 'bg-gray-600 text-white border-gray-600' 
                                                    : isJoined
                                                    ? 'text-blue-300 border-blue-500/50 bg-blue-500/10 hover:border-blue-400 hover:text-blue-200 hover:bg-blue-500/20'
                                                    : 'text-gray-300 border-gray-600 hover:border-gray-500 hover:text-white hover:bg-[#8993a4]/20'
                                                }`}
                                            >
                                                {isJoined && (
                                                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-400 rounded-full"></span>
                                                )}
                                                {board.name || `s/${board.slug}/`}
                                                {isJoined && (
                                                    <span className="ml-1 text-[10px] opacity-75">✓</span>
                                                )}
                                            </button>
                                            
                                            {/* Join/Leave button - only show if authenticated */}
                                            {isAuthenticated() && user?.id && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        isJoined 
                                                            ? handleBoardLeave(board.slug)
                                                            : handleBoardJoin(board.slug);
                                                    }}
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-all duration-200 border
                                                    ${isJoined
                                                        ? 'text-red-300 border-red-500/50 bg-red-500/10 hover:border-red-400 hover:text-red-200 hover:bg-red-500/20'
                                                        : 'text-green-300 border-green-500/50 bg-green-500/10 hover:border-green-400 hover:text-green-200 hover:bg-green-500/20'
                                                    }`}
                                                    title={isJoined ? 'Leave board' : 'Join board'}
                                                >
                                                    {isJoined ? '−' : '+'}
                                                </button>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>

                            {!isMobile && (
                                <button
                                    onClick={scrollRight}
                                    className="absolute right-0 top-0 z-10 h-full bg-gradient-to-l from-gray-900 to-transparent flex items-center justify-end pr-1 
                                    hover:from-gray-800 transition-colors w-[60px]"
                                >
                                    <BsChevronRight className="text-gray-400 hover:text-white" size={14} />
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Trending Posts */}
            <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                    <HiOutlineFire className="text-orange-500" size={isMobile ? 16 : 18} />
                    <h2 className={`font-medium text-white ${isMobile ? 'text-base' : 'text-lg'}`}>
                        {selectedBoard === 'all' ? 'Trending discussions' : `Trending in ${boards.find(b => b.id === selectedBoard || b.slug === selectedBoard)?.name || 'Board'}`}
                    </h2>
                </div>
                
                <div className="space-y-3">
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="border-l-2 border-gray-700 pl-4 py-2 animate-pulse">
                                    <div className="h-4 bg-gray-700 rounded w-1/4 mb-2"></div>
                                    <div className="h-6 bg-gray-700 rounded w-3/4 mb-2"></div>
                                    <div className="h-4 bg-gray-700 rounded w-1/2"></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        filteredPosts.map(post => {
                        const isExpanded = expandedPosts.has(post.id)
                        return (
                            <div key={post.id} className="border-l-2 border-gray-700 pl-4 hover:border-gray-500 
                            transition-colors cursor-pointer py-2"
                            onClick={() => handlePostToggle(post.id)}>
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className={`text-blue-400 font-mono ${isMobile ? 'text-xs' : 'text-sm'}`}>s/{post.board_slug}/</span>
                                            {post.anon && (
                                                <span className="text-green-400 text-xs">ANON</span>
                                            )}
                                            
                                            {/* Ephemeral post indicator */}
                                            {isEphemeralPost(post) && (() => {
                                                const postInfo = getPostTypeInfo(post);
                                                const timeRemaining = postInfo.timeRemaining;
                                                
                                                if (timeRemaining) {
                                                    return (
                                                        <div className={getTimeRemainingClasses(timeRemaining.urgency)}>
                                                            <span>⏰</span>
                                                            <span>{timeRemaining.text}</span>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            })()}
                                        </div>
                                        
                                        <div className={`flex gap-3 mb-2 ${isMobile ? 'w-full' : 'max-w-[100dvw]'}`}>
                                            <div className="flex-1 mb-4">
                                                <div className="flex items-center gap-2">
                                                    <h3 className={`text-white font-normal leading-tight ${isMobile ? 'text-sm' : 'text-[15px]'}`}>{post.title}</h3>
                                                    
                                                    {/* Video indicator for collapsed posts */}
                                                    {!isExpanded && (() => {
                                                        const videoInfo = getFirstVideoFromContent(post.content || post.title);
                                                        if (videoInfo) {
                                                            return (
                                                                <div className="flex items-center gap-1 bg-red-600/20 text-red-400 px-2 py-1 rounded-full text-xs border border-red-600/30 hover:bg-red-600/30 transition-colors">
                                                                    <IoVideocamOutline size={12} />
                                                                    <span className="font-medium">
                                                                        {videoInfo.platform === 'youtube' ? 'YouTube' : 'Video'}
                                                                    </span>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    })()}
                                                </div>

                                                {isExpanded && (
                                                    <>
                                                        {/* Video Detection and Player */}
                                                        {(() => {
                                                            const videoInfo = getFirstVideoFromContent(post.content || post.title);
                                                            if (videoInfo) {
                                                                return (
                                                                    <div className="mt-3 mb-4">
                                                                        <VideoPlayer
                                                                            url={videoInfo.originalUrl}
                                                                            className="rounded-lg"
                                                                            defaultViewMode={isMobile ? 'portrait' : 'landscape'}
                                                                            autoplay={false}
                                                                            muted={true}
                                                                        />
                                                                    </div>
                                                                );
                                                            }
                                                            return null;
                                                        })()}

                                                        <div className={`mt-2 text-gray-300 leading-relaxed ${isMobile ? 'text-xs' : 'text-[13px]'} whitespace-pre-wrap`}>
                                                            {post.content || 'No content available'}
                                                        </div>
                                                        
                                                        {/* Debug info - remove this later */}
                                                        {process.env.NODE_ENV === 'development' && (
                                                            <div className="text-xs text-gray-500 mt-1">
                                                                Content type: {typeof post.content} | Raw content: {String(post.content)}
                                                            </div>
                                                        )}
                                                        
                                                        {/* Tags Display */}
                                                        {post.tags && post.tags.trim() && (
                                                            <div className="mt-3 flex flex-wrap gap-2">
                                                                {post.tags.split(',').filter(tag => tag.trim()).map((tag, index) => (
                                                                    <span 
                                                                        key={index} 
                                                                        className="bg-blue-500/20 text-blue-400 px-2 py-1 rounded-full text-xs border border-blue-500/30"
                                                                    >
                                                                        #{tag.trim()}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                        
                                                        {/* Media Content - Only shown when expanded */}
                                                        {post.has_media && (
                                                            <div className="mt-3 mb-3">
                                                                {post.media_type === 'image' && (
                                                                    <img 
                                                                        src={post.media_url} 
                                                                        alt="Post media"
                                                                        className={`h-auto rounded-lg border border-gray-600 ${
                                                                            isMobile ? 'max-w-full w-full' : 'max-w-[500px]'
                                                                        }`}
                                                                    />
                                                                )}
                                                                
                                                                {post.media_type === 'video' && (
                                                                    <div className={`${
                                                                        isMobile ? 'max-w-full w-full' : 'max-w-[500px]'
                                                                    }`}>
                                                                        <VideoPlayer 
                                                                            url={post.media_url}
                                                                            title={post.media_title || "Video content"}
                                                                        />
                                                                    </div>
                                                                )}
                                                                
                                                                {post.media_type === 'link' && (
                                                                    <div className={`border border-gray-600 rounded-lg p-3 bg-gray-800/30 ${
                                                                        isMobile ? 'max-w-full' : 'max-w-[max-content]'
                                                                    }`}>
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
                                                        
                                        {/* Comments Section */}
                                        {post.comments && post.comments.length > 0 && (
                                            <div className="mt-6 space-y-1 " onClick={e => e.stopPropagation()}>
                                                <h4 className="text-gray-400 text-xs font-medium mb-3">Comments</h4>
                                                {post.comments.map(comment => renderComment(comment))}
                                            </div>
                                        )}
                                                        {/* Action Buttons */}
                                                        <div className={`mt-3 flex items-center ${isMobile ? 'gap-3' : 'gap-4'}`} onClick={e => e.stopPropagation()}>
                                                            {/* Upvote Button */}
                                                            <button 
                                                                onClick={() => postVote(post.id, 1)}
                                                                className={`flex items-center gap-1 text-xs transition-colors ${
                                                                    postVotes[post.id] === 1 
                                                                        ? 'text-green-400' 
                                                                        : 'text-gray-500 hover:text-green-400'
                                                                }`}
                                                            >
                                                                <span className="text-lg">↑</span>
                                                                <span>{postCounts[post.id]?.upvotes || post.upvotes || 0}</span>
                                                            </button>
                                                            
                                                            {/* Downvote Button */}
                                                            <button 
                                                                onClick={() => postVote(post.id, -1)}
                                                                className={`flex items-center gap-1 text-xs transition-colors ${
                                                                    postVotes[post.id] === -1 
                                                                        ? 'text-red-400' 
                                                                        : 'text-gray-500 hover:text-red-400'
                                                                }`}
                                                            >
                                                                <span className="text-lg">↓</span>
                                                                <span>{postCounts[post.id]?.downvotes || post.downvotes || 0}</span>
                                                            </button>
                                                            
                                                            {/* Like Button */}
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    postLike(post.id)
                                                                }}
                                                                className={`flex items-center gap-1 text-xs transition-all duration-200 transform hover:scale-105 ${
                                                                    likedPosts[post.id] 
                                                                        ? 'text-red-400' 
                                                                        : 'text-gray-500 hover:text-red-400'
                                                                }`}
                                                            >
                                                                {likedPosts[post.id] ? (
                                                                    <AiFillHeart size={12} className="animate-pulse" />
                                                                ) : (
                                                                    <AiOutlineHeart size={12} />
                                                                )}
                                                                <span>Like</span>
                                                                {post.likes > 0 && (
                                                                    <span className="bg-gray-700 px-1 py-0.5 rounded text-xs transition-all duration-200">
                                                                        {post.likes}
                                                                    </span>
                                                                )}
                                                            </button>
                                                            
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    postShare(post.id)
                                                                }}
                                                                className="flex items-center gap-1 text-gray-500 hover:text-blue-400 text-xs"
                                                            >
                                                                <AiOutlineShareAlt size={12} />
                                                                <span>Share</span>
                                                            </button>
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    postSave(post.id)
                                                                }}
                                                                className={`flex items-center gap-1 text-xs transition-all duration-200 ${
                                                                    savedPosts[post.id] 
                                                                        ? 'text-yellow-400 hover:text-yellow-300' 
                                                                        : 'text-gray-500 hover:text-yellow-400'
                                                                }`}
                                                            >
                                                                {savedPosts[post.id] ? (
                                                                    <BsBookmarkFill size={11} className="animate-pulse" />
                                                                ) : (
                                                                    <BsBookmark size={11} />
                                                                )}
                                                                <span>Save</span>
                                                                {post.saves > 0 && (
                                                                    <span className="bg-gray-700 px-1 py-0.5 rounded text-xs transition-all duration-200">
                                                                        {formatNumberClean(post.saves)}
                                                                    </span>
                                                                )}
                                                            </button>
                                                            
                                                            {/* Archive Button - only show for ephemeral posts when authenticated */}
                                                            {isAuthenticated() && isEphemeralPost(post) && (
                                                                <button 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        handleArchive(post.id)
                                                                    }}
                                                                    className={`flex items-center gap-1 text-xs transition-colors ${
                                                                        archivedPosts.has(post.id) 
                                                                            ? 'text-purple-400' 
                                                                            : 'text-gray-500 hover:text-purple-400'
                                                                    }`}
                                                                    title={archivedPosts.has(post.id) ? 'Unarchive this post' : 'Archive this post to your personal collection'}
                                                                >
                                                                    <span>{archivedPosts.has(post.id) ? '📤' : '📥'}</span>
                                                                    <span>{archivedPosts.has(post.id) ? 'Archived' : 'Archive'}</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                        
                                                        {/* Comment Input */}
                                                        {!replyingTo && (
                                                            <div className="mt-3 flex gap-2" onClick={e => e.stopPropagation()}>
                                                                <input 
                                                                    type="text" 
                                                                    value={commentInputs[post.id] || ''}
                                                                    onChange={(e) => setCommentInputs(prev => ({
                                                                        ...prev,
                                                                        [post.id]: e.target.value
                                                                    }))}
                                                                    placeholder="Add a comment..." 
                                                                    className="flex-1 bg-gray-800/50 border border-gray-600 rounded px-2 py-1 text-xs 
                                                                    text-white placeholder-gray-500 focus:outline-none focus:border-gray-500"
                                                                    onClick={e => e.stopPropagation()}
                                                                    onKeyPress={(e) => {
                                                                        if (e.key === 'Enter') {
                                                                            e.preventDefault()
                                                                            const content = commentInputs[post.id]?.trim()
                                                                            if (content) {
                                                                                handleCommentSubmit(post.id, content)
                                                                                setCommentInputs(prev => ({
                                                                                    ...prev,
                                                                                    [post.id]: ''
                                                                                }))
                                                                            }
                                                                        }
                                                                    }}
                                                                />
                                                                <button 
                                                                    onClick={() => {
                                                                        const content = commentInputs[post.id]?.trim()
                                                                        if (content) {
                                                                            handleCommentSubmit(post.id, content)
                                                                            setCommentInputs(prev => ({
                                                                                ...prev,
                                                                                [post.id]: ''
                                                                            }))
                                                                        }
                                                                    }}
                                                                    disabled={!commentInputs[post.id]?.trim()}
                                                                    className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-700 disabled:opacity-50 text-white px-3 py-1 rounded text-xs transition-colors"
                                                                >
                                                                    Post
                                                                </button>
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            
                                            {post.has_media && !isExpanded && (
                                                <div className="flex-shrink-0">
                                                    {post.media_type === 'image' && (
                                                        <img 
                                                            src={post.media_url} 
                                                            alt="Post thumbnail"
                                                            className={`object-cover rounded ${isMobile ? 'w-12 h-9' : 'w-16 h-12'}`}
                                                        />
                                                    )}
                                                    {post.media_type === 'video' && (
                                                        <div className={`bg-gray-700 rounded flex items-center justify-center ${isMobile ? 'w-12 h-9' : 'w-16 h-12'}`}>
                                                            <IoVideocamOutline className="text-gray-400" size={isMobile ? 12 : 14} />
                                                        </div>
                                                    )}
                                                    {post.media_type === 'link' && (
                                                        <div className={`bg-gray-700 rounded flex items-center justify-center ${isMobile ? 'w-12 h-9' : 'w-16 h-12'}`}>
                                                            <IoLinkOutline className="text-gray-400" size={isMobile ? 12 : 14} />
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        
                                        <div className="flex items-center gap-4 text-gray-500 text-xs">
                                            <span className="flex items-center gap-1">
                                                <AiOutlineComment size={10} />
                                                {post.replies}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MdOutlineAccessTime size={10} />
                                                {formatRelativeTime(post.created_at).text}
                                            </span>
                                            <span className="text-gray-600 text-xs">
                                                {isExpanded ? 'Click to collapse' : 'Click to expand'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                )}
                </div>
            </div>

        </div>
    )
}
