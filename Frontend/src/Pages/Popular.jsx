import React, { useState, useRef, useEffect } from 'react'
import { HiOutlineFire, HiOutlineTrendingUp } from 'react-icons/hi'
import { BsChevronLeft, BsChevronRight, BsBookmark, BsEye } from 'react-icons/bs'
import { AiOutlineComment, AiOutlineHeart, AiOutlineShareAlt, AiOutlineFlag, AiOutlineStar, AiOutlineArrowUp, AiOutlineArrowDown } from 'react-icons/ai'
import { MdOutlineAccessTime, MdVerified } from 'react-icons/md'
import { BiUserCircle, BiTrophy } from 'react-icons/bi'
import { IoCreateOutline } from 'react-icons/io5'
import ApiService from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { TimeAgo } from '../utils/timeUtils.jsx'
import { useViewport } from '../hooks/useViewport'

export default function Popular() {
    const { user, isAuthenticated } = useAuth()
    const { isMobile, isTablet } = useViewport()
    const [activeFilter, setActiveFilter] = useState('trending')
    const [selectedCommunity, setSelectedCommunity] = useState('all')
    const [expandedPosts, setExpandedPosts] = useState(new Set())
    const [expandedComments, setExpandedComments] = useState(new Set())
    const [posts, setPosts] = useState([])
    const [boards, setBoards] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [postVotes, setPostVotes] = useState({})
    const [commentVotes, setCommentVotes] = useState({})
    const [postCounts, setPostCounts] = useState({})
    const [commentCounts, setCommentCounts] = useState({})
    const scrollContainerRef = useRef(null)

    // Fetch data from API
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true)
                setError(null)
                
                // Determine sort order based on active filter
                let sortBy = 'popular'
                if (activeFilter === 'trending') {
                    sortBy = 'trending'
                } else if (activeFilter === 'recent') {
                    sortBy = 'recent'
                } else if (activeFilter === 'popular') {
                    sortBy = 'popular'
                }
                
                const [postsResponse, boardsResponse] = await Promise.all([
                    ApiService.getPosts({ page: 1, limit: 20, sortBy }),
                    ApiService.getBoards({ limit: 50, sortBy: 'popular' })
                ])
                
                setPosts(postsResponse.posts || [])
                setBoards(boardsResponse.boards || [])
                
                // Initialize socket for user if authenticated
                if (isAuthenticated && user?.id) {
                    ApiService.initializeSocketForUser(user.id)
                }
                
                // Join all post rooms for real-time updates
                (postsResponse.posts || []).forEach(post => {
                    ApiService.joinPostRoom(post.id)
                })
                
            } catch (err) {
                console.error('Error fetching data:', err)
                setError('Failed to load content')
                setPosts([])
                setBoards([])
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [activeFilter, selectedCommunity])

    // Set up socket listeners
    useEffect(() => {
        const socketCallbacks = {
            onVoteUpdate: (data) => {
                setPosts(prevPosts => 
                    prevPosts.map(post => 
                        post.id === data.postId 
                            ? { 
                                ...post, 
                                upvotes: data.upvotes,
                                downvotes: data.downvotes,
                                userVote: data.userVote
                            }
                            : post
                    )
                )
                setPostVotes(prev => ({ ...prev, [data.postId]: data.userVote }))
                setPostCounts(prev => ({
                    ...prev,
                    [data.postId]: {
                        upvotes: data.upvotes,
                        downvotes: data.downvotes
                    }
                }))
            },
            onLikeUpdate: (data) => {
                setPosts(prevPosts => 
                    prevPosts.map(post => 
                        post.id === data.postId 
                            ? { 
                                ...post, 
                                likes: data.likes,
                                isLiked: data.isLiked
                            }
                            : post
                    )
                )
            },
            onSaveUpdate: (data) => {
                setPosts(prevPosts => 
                    prevPosts.map(post => 
                        post.id === data.postId 
                            ? { 
                                ...post, 
                                isSaved: data.isSaved
                            }
                            : post
                    )
                )
            },
            onShareUpdate: (data) => {
                setPosts(prevPosts => 
                    prevPosts.map(post => 
                        post.id === data.postId 
                            ? { 
                                ...post, 
                                shares: data.shares
                            }
                            : post
                    )
                )
            },
            onCommentAdded: (data) => {
                setPosts(prevPosts => 
                    prevPosts.map(post => 
                        post.id === data.postId 
                            ? { 
                                ...post, 
                                comments_count: data.commentsCount
                            }
                            : post
                    )
                )
            }
        }

        ApiService.setupSocketListeners(socketCallbacks)

        return () => {
            ApiService.removeSocketListeners()
        }
    }, [])

    // Additional button handlers
    const handlePostLike = async (postId) => {
        if (!isAuthenticated) {
            console.log('User not authenticated')
            return
        }

        try {
            await ApiService.likePost(postId)
        } catch (error) {
            console.error('Error liking post:', error)
        }
    }

    const handlePostSave = async (postId) => {
        if (!isAuthenticated) {
            console.log('User not authenticated')
            return
        }

        try {
            await ApiService.savePost(postId)
        } catch (error) {
            console.error('Error saving post:', error)
        }
    }

    const handlePostShare = async (postId) => {
        try {
            await ApiService.sharePost(postId)
        } catch (error) {
            console.error('Error sharing post:', error)
        }
    }

    // Voting Functions (same as Home.jsx)
    const handlePostVote = async (postId, voteType) => {
        try {
            // API call will handle socket emission automatically
            await ApiService.votePost(postId, voteType)
            // Note: Socket listeners will handle state updates
        } catch (error) {
            console.error('Error voting on post:', error)
        }
    }

    const handleCommentVote = async (commentId, voteType) => {
        try {
            const result = await ApiService.voteComment(commentId, voteType)
            
            setCommentVotes(prev => ({ ...prev, [commentId]: result.userVote }))
            setCommentCounts(prev => ({
                ...prev,
                [commentId]: {
                    upvotes: result.upvotes,
                    downvotes: result.downvotes
                }
            }))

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

    // Filter posts based on selected community
    const filteredPosts = selectedCommunity === 'all' 
        ? posts
        : posts.filter(post => {
            const selectedCommunityStr = typeof selectedCommunity === 'string' ? selectedCommunity : String(selectedCommunity)
            return post.board_id === selectedCommunityStr || 
                   post.board_slug === selectedCommunityStr ||
                   (typeof post.board_name === 'string' && 
                    typeof selectedCommunityStr === 'string' &&
                    post.board_name.toLowerCase() === selectedCommunityStr.toLowerCase())
        })

    // Community suggestions from real board data
    const communitySuggestions = [
        { id: 'all', name: 'All Communities', members: '2.4M', active: true },
        ...boards.slice(0, 12).map(board => ({
            id: board.id,
            name: `s/${board.slug}/`,
            members: `${board.member_count || 0}`,
            desc: board.description,
            active: true
        }))
    ]

    // Use real posts data sorted by engagement (upvotes + comments)
    const trendingPosts = filteredPosts.sort((a, b) => {
        const aEngagement = (a.upvotes || 0) + (a.comment_count || 0)
        const bEngagement = (b.upvotes || 0) + (b.comment_count || 0)
        return bEngagement - aEngagement
    })

    // Popular comments with high impressions
    const popularComments = [
        {
            id: 1,
            postTitle: "What's the most profound realization you've had recently?",
            board: 's/life/',
            author: "PhilosophyNerd",
            anon: false,
            time: "12h",
            content: "That everyone you meet is fighting a battle you know nothing about. I used to get frustrated with slow cashiers, rude drivers, distracted coworkers. Then I realized: maybe that cashier just got devastating news, maybe that driver is rushing to the hospital, maybe that coworker is dealing with a family crisis. We're all just trying to get through the day.",
            upvotes: 34567,
            replies: 2847,
            impressions: 234567,
            gilded: 3,
            verified: true
        },
        {
            id: 2,
            postTitle: "Programmers, what's your biggest coding mistake that taught you the most?",
            board: 's/tech/',
            author: "SeniorDev",
            anon: false,
            time: "8h",
            content: "Deployed to production on a Friday at 5 PM without proper testing. The bug corrupted user data for 3 hours before we caught it. Had to work the entire weekend to fix it and restore backups. Learned: never deploy on Fridays, always have rollback plans, and test edge cases. That mistake made me the cautious developer I am today.",
            upvotes: 28934,
            replies: 1923,
            impressions: 187432,
            gilded: 5,
            verified: true
        },
        {
            id: 3,
            postTitle: "What small change improved your life dramatically?",
            board: 's/fitness/',
            author: "HealthyHabits",
            anon: false,
            time: "1d",
            content: "Started doing 10 pushups every time I went to the bathroom. Sounds weird but hear me out - it's such a small commitment that I never skip it. After 6 months, I went from 0 to 50 pushups easily. Now I do it with squats too. The key is making it so easy you can't say no.",
            upvotes: 23789,
            replies: 1456,
            impressions: 156789,
            gilded: 2,
            verified: false
        },
        {
            id: 4,
            postTitle: "Musicians, what's the best advice you've received?",
            board: 's/music/',
            author: "BassPlayer",
            anon: false,
            time: "2d",
            content: "My jazz teacher told me: 'Learn the rules perfectly, then break them creatively.' Spent years drilling scales, theory, and technique until it was automatic. Only then could I truly improvise. The foundation gives you freedom. You can't break rules you don't understand.",
            upvotes: 19654,
            replies: 987,
            impressions: 123456,
            gilded: 1,
            verified: false
        }
    ]

    const handlePostToggle = (postId) => {
        const newExpandedPosts = new Set(expandedPosts)
        if (newExpandedPosts.has(postId)) {
            newExpandedPosts.delete(postId)
        } else {
            newExpandedPosts.add(postId)
        }
        setExpandedPosts(newExpandedPosts)
    }

    const handleCommentToggle = (commentId) => {
        const newExpandedComments = new Set(expandedComments)
        if (newExpandedComments.has(commentId)) {
            newExpandedComments.delete(commentId)
        } else {
            newExpandedComments.add(commentId)
        }
        setExpandedComments(newExpandedComments)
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

    const filteredComments = selectedCommunity === 'all' 
        ? popularComments 
        : popularComments.filter(comment => comment.board.includes(selectedCommunity))

    return (
        <div className={`Popular w-full h-full flex flex-col text-left overflow-x-hidden ${
            isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
        }`}>
            
            {/* Header Section */}
            <div className="mb-8">
                {/* Title and Description */}
                <div className="mb-4">
                    <h1 className={`font-bold text-white mb-2 flex items-center gap-3 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
                        <HiOutlineFire className="text-orange-500" size={isMobile ? 20 : 24} />
                        Popular
                    </h1>
                    <p className={`text-gray-400 ${isMobile ? 'text-sm' : 'text-base'}`}>
                        Trending discussions and top content across all communities
                    </p>
                </div>
                
                {/* Stats Section */}
                <div className={`${isMobile ? 'grid grid-cols-1 gap-3' : isTablet ? 'flex flex-wrap gap-4' : 'flex items-center gap-6'} text-xs`}>
                    <div className="flex items-center gap-1.5">
                        <BiTrophy className="text-yellow-400" size={14} />
                        <span className="text-gray-500">Top 1% content</span>
                    </div>
                    {!isMobile && (
                        <div className="flex items-center gap-1.5">
                            <BsEye className="text-blue-400" size={12} />
                            <span className="text-gray-500">2.1M views today</span>
                        </div>
                    )}
                    <div className="flex items-center gap-1.5">
                        <HiOutlineTrendingUp className="text-green-400" size={14} />
                        <span className="text-gray-500">347% growth</span>
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="mb-6">
                <div className="flex items-center gap-4 mb-4">
                    <button
                        onClick={() => setActiveFilter('trending')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2
                        ${activeFilter === 'trending' 
                            ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' 
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                        }`}
                    >
                        <HiOutlineFire size={16} />
                        Trending
                    </button>
                    <button
                        onClick={() => setActiveFilter('popular')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2
                        ${activeFilter === 'popular' 
                            ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' 
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                        }`}
                    >
                        <BiTrophy size={16} />
                        Most Popular
                    </button>
                    <button
                        onClick={() => setActiveFilter('recent')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center gap-2
                        ${activeFilter === 'recent' 
                            ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                            : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                        }`}
                    >
                        <MdOutlineAccessTime size={16} />
                        Recent
                    </button>
                </div>
            </div>

            {/* Community Suggestions Filter */}
            <div className="mb-8">
                <h2 className="text-base font-medium text-white mb-3 flex items-center gap-2">
                    <IoCreateOutline size={18} />
                    Community Suggestions
                </h2>
                <div className="relative">
                    {/* Left scroll button */}
                    <button
                        onClick={scrollLeft}
                        className="absolute left-0 top-0 z-10 h-full w-8 bg-gradient-to-r from-gray-900 to-transparent flex items-center justify-start pl-1 hover:from-gray-800 transition-colors"
                    >
                        <BsChevronLeft className="text-gray-400 hover:text-white" size={14} />
                    </button>
                    
                    {/* Scrollable container */}
                    <div 
                        ref={scrollContainerRef}
                        className="flex gap-3 overflow-x-auto scrollbar-hide px-8"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {communitySuggestions.map(community => (
                            <button
                                key={community.id}
                                onClick={() => setSelectedCommunity(community.id)}
                                className={`p-3 rounded-lg border text-left transition-all duration-200 whitespace-nowrap flex-shrink-0 min-w-[160px]
                                ${selectedCommunity === community.id 
                                    ? 'bg-blue-500/20 border-blue-500/50 text-white' 
                                    : 'border-gray-600 hover:border-gray-500 hover:bg-gray-800/30 text-gray-300'
                                }`}
                            >
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-sm">{community.name}</span>
                                    {community.active && (
                                        <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                                    )}
                                </div>
                                <div className="text-xs text-gray-400 mb-1">{community.members} members</div>
                                {community.desc && (
                                    <div className="text-xs text-gray-500 truncate">{community.desc}</div>
                                )}
                            </button>
                        ))}
                    </div>
                    
                    {/* Right scroll button */}
                    <button
                        onClick={scrollRight}
                        className="absolute right-0 top-0 z-10 h-full bg-gradient-to-l from-gray-900 to-transparent flex items-center justify-end pr-1 
                        hover:from-gray-800 transition-colors w-[60px]"
                    >
                        <BsChevronRight className="text-gray-400 hover:text-white" size={14} />
                    </button>
                </div>
            </div>

            {/* Content Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Community Posts Section */}
                <div className="lg:col-span-2">
                    <div className="flex items-center gap-2 mb-6">
                        <HiOutlineTrendingUp className="text-green-500" size={18} />
                        <h2 className="text-lg font-medium text-white">
                            {activeFilter === 'trending' ? 'Trending Posts' : 'Most Popular Posts'}
                        </h2>
                        <span className="text-xs text-gray-500 bg-gray-800/50 px-2 py-1 rounded-full">
                            {filteredPosts.length} posts
                        </span>
                    </div>
                    
                    <div className="space-y-4">
                        {filteredPosts.map((post, index) => {
                            const isExpanded = expandedPosts.has(post.id)
                            const boardName = post.board_slug ? `s/${post.board_slug}/` : 'Unknown'
                            
                            return (
                                <div key={post.id} className="border border-gray-700 rounded-lg p-4 hover:border-gray-600 
                                transition-colors bg-gray-900/30">
                                    
                                    {/* Post Header */}
                                    <div className="flex items-start gap-3 mb-3">
                                        <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 
                                        rounded-lg text-white font-bold text-sm">
                                            #{index + 1}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-blue-400 font-mono text-sm">{boardName}</span>
                                                <span className="text-gray-500 text-xs">•</span>
                                                <span className="text-gray-400 text-xs">by {post.author || 'Anonymous'}</span>
                                                <span className="text-gray-500 text-xs">•</span>
                                                <span className="text-gray-500 text-xs">
                                                    <TimeAgo date={post.created_at} />
                                                </span>
                                                {(post.upvotes || 0) > 100 && (
                                                    <span className="bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded text-xs flex items-center gap-1">
                                                        <HiOutlineFire size={10} />
                                                        Popular
                                                    </span>
                                                )}
                                            </div>
                                            
                                            <h3 className="text-white font-medium leading-tight text-base mb-2 cursor-pointer hover:text-blue-400 transition-colors"
                                                onClick={() => {
                                                    if (window.setCurrentPage) {
                                                        window.setCurrentPage('Post', { postId: post.id })
                                                    } else if (typeof window !== 'undefined') {
                                                        // fallback: update URL
                                                        window.location.href = `/post/${post.id}`
                                                    }
                                                }}>
                                                {post.title}
                                            </h3>
                                            
                                            {isExpanded && (
                                                <div className="mt-3 text-gray-300 text-sm leading-relaxed">
                                                    {post.content}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    {/* Post Stats and Actions */}
                                    <div className="flex items-center gap-4 text-gray-500 text-sm">
                                        <button
                                            onClick={() => handlePostVote(post.id, 'up')}
                                            className={`flex items-center gap-1 transition-colors ${
                                                post.userVote === 'up' ? 'text-green-400' : 'hover:text-green-400'
                                            }`}
                                        >
                                            <AiOutlineArrowUp size={14} />
                                            {post.upvotes || 0}
                                        </button>
                                        
                                        <button
                                            onClick={() => handlePostVote(post.id, 'down')}
                                            className={`flex items-center gap-1 transition-colors ${
                                                post.userVote === 'down' ? 'text-red-400' : 'hover:text-red-400'
                                            }`}
                                        >
                                            <AiOutlineArrowDown size={14} />
                                            {post.downvotes || 0}
                                        </button>
                                        
                                        <span className="flex items-center gap-1">
                                            <AiOutlineComment size={14} />
                                            {post.comment_count || 0}
                                        </span>
                                        
                                        <button 
                                            onClick={() => handlePostToggle(post.id)}
                                            className="text-blue-400 hover:text-blue-300 transition-colors ml-auto"
                                        >
                                            {isExpanded ? 'Show less' : 'Read more'}
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
                
                {/* Popular Comments Section */}
                <div className="lg:col-span-1">
                    <div className="flex items-center gap-2 mb-6">
                        <AiOutlineStar className="text-yellow-500" size={18} />
                        <h2 className="text-lg font-medium text-white">Popular Comments</h2>
                        <span className="text-xs text-gray-500 bg-gray-800/50 px-2 py-1 rounded-full">
                            High impressions
                        </span>
                    </div>
                    
                    <div className="space-y-4">
                        {filteredComments.map((comment, index) => {
                            const isExpanded = expandedComments.has(comment.id)
                            return (
                                <div key={comment.id} className="border border-gray-700 rounded-lg p-4 hover:border-gray-600 
                                transition-colors bg-gray-900/20">
                                    
                                    {/* Comment Header */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="flex items-center justify-center w-6 h-6 bg-gradient-to-br from-yellow-500 to-orange-500 
                                        rounded text-white font-bold text-xs">
                                            #{index + 1}
                                        </div>
                                        <span className="text-blue-400 font-mono text-xs">{comment.board}</span>
                                        {comment.gilded > 0 && (
                                            <div className="flex items-center gap-1">
                                                {[...Array(comment.gilded)].map((_, i) => (
                                                    <AiOutlineStar key={i} className="text-yellow-400" size={10} />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="text-gray-400 text-xs mb-2 leading-tight">
                                        From: "{comment.postTitle}"
                                    </div>
                                    
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-gray-400 text-xs">by {comment.author}</span>
                                        {comment.verified && (
                                            <MdVerified className="text-blue-400" size={10} />
                                        )}
                                        <span className="text-gray-500 text-xs">•</span>
                                        <span className="text-gray-500 text-xs">{comment.time}</span>
                                    </div>
                                    
                                    <div className="text-gray-300 text-sm leading-relaxed mb-3 cursor-pointer"
                                         onClick={() => handleCommentToggle(comment.id)}>
                                        {isExpanded ? comment.content : `${comment.content.slice(0, 120)}${comment.content.length > 120 ? '...' : ''}`}
                                    </div>
                                    
                                    {/* Comment Stats */}
                                    <div className="flex items-center gap-4 text-gray-500 text-xs">
                                        <span className="flex items-center gap-1 text-red-400">
                                            <AiOutlineHeart size={10} />
                                            {comment.upvotes.toLocaleString()}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <AiOutlineComment size={10} />
                                            {comment.replies.toLocaleString()}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <BsEye size={10} />
                                            {comment.impressions.toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            )
                        })}
                        
                        {/* Load More Button */}
                        <button className="w-full py-3 border border-gray-600 rounded-lg text-gray-400 hover:text-white 
                        hover:border-gray-500 transition-colors text-sm">
                            Load More Comments
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
