import React, { useState, useRef, useEffect } from 'react'
import { MdOutlineAccessTime, MdVerified, MdRefresh } from 'react-icons/md'
import { BsChevronLeft, BsChevronRight, BsBookmark, BsEye, BsDot } from 'react-icons/bs'
import { AiOutlineComment, AiOutlineHeart, AiOutlineShareAlt, AiOutlineFlag, AiOutlineArrowUp, AiOutlineArrowDown } from 'react-icons/ai'
import { HiOutlineFire } from 'react-icons/hi'
import { BiUserCircle, BiTime } from 'react-icons/bi'
import { IoCreateOutline, IoFilterOutline } from 'react-icons/io5'
import ApiService from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { TimeAgo } from '../utils/timeUtils.jsx'
import { useViewport } from '../hooks/useViewport'

export default function Recent() {
    const { user, isAuthenticated } = useAuth()
    const { isMobile, isTablet } = useViewport()
    const [selectedBoard, setSelectedBoard] = useState('all')
    const [timeFilter, setTimeFilter] = useState('24h')
    const [expandedPosts, setExpandedPosts] = useState(new Set())
    const [autoRefresh, setAutoRefresh] = useState(true)
    const [posts, setPosts] = useState([])
    const [boards, setBoards] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const scrollContainerRef = useRef(null)

    // Fetch posts and boards data
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true)
                const [postsData, boardsData] = await Promise.all([
                    ApiService.getPosts(),
                    ApiService.getBoards()
                ])
                
                // Sort posts by creation date (most recent first)
                const sortedPosts = postsData.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                setPosts(sortedPosts)
                setBoards(boardsData)
                
                // Initialize socket for user if authenticated
                if (isAuthenticated && user?.id) {
                    ApiService.initializeSocketForUser(user.id)
                }
                
                // Join all post rooms for real-time updates
                sortedPosts.forEach(post => {
                    ApiService.joinPostRoom(post.id)
                })
                
            } catch (error) {
                console.error('Error fetching data:', error)
                setError('Failed to load data')
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [])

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

    // Voting functions
    const handlePostVote = async (postId, voteType) => {
        if (!isAuthenticated) {
            console.log('User not authenticated')
            return
        }

        try {
            // API call will handle socket emission automatically
            await ApiService.votePost(postId, voteType)
            // Note: No local state update needed - socket will handle it
        } catch (error) {
            console.error('Error voting on post:', error)
        }
    }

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

    // Filter posts based on selected board and time
    const filteredPosts = selectedBoard === 'all' 
        ? posts
        : posts.filter(post => {
            return post.board_id === selectedBoard || 
                   post.board_slug === selectedBoard ||
                   post.board_name?.toLowerCase() === selectedBoard?.toLowerCase()
        })

    // Board filters from real data
    const boardFilters = [
        { id: 'all', name: 'All Boards', count: posts.length },
        ...boards.slice(0, 8).map(board => ({
            id: board.id,
            name: `s/${board.slug}/`,
            count: posts.filter(p => p.board_id === board.id).length
        }))
    ]

    const timeFilters = [
        { id: '1h', name: 'Last Hour', active: true },
        { id: '24h', name: 'Last 24 Hours', active: true },
        { id: '7d', name: 'Last Week', active: false },
        { id: '30d', name: 'Last Month', active: false }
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

    const getTimeAgo = (time) => {
        const timeValue = parseInt(time)
        const unit = time.slice(-1)
        if (unit === 'm' && timeValue <= 5) return 'text-green-400'
        if (unit === 'm' && timeValue <= 15) return 'text-yellow-400'
        return 'text-gray-500'
    }

    return (
        <div className={`Recent w-full h-full flex flex-col text-left overflow-x-hidden ${
            isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
        }`}>
            
            {/* Header Section */}
            <div className="mb-8">
                {/* Title and Description */}
                <div className="mb-4">
                    <h1 className={`font-bold text-white mb-2 flex items-center gap-3 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
                        <MdOutlineAccessTime className="text-blue-500" size={isMobile ? 20 : 24} />
                        Recent
                    </h1>
                    <p className={`text-gray-400 ${isMobile ? 'text-sm' : 'text-base'}`}>
                        Latest posts and discussions across all communities
                    </p>
                </div>
                
                {/* Status Section */}
                <div className={`${isMobile ? 'grid grid-cols-1 gap-3' : isTablet ? 'flex flex-wrap gap-4' : 'flex items-center gap-6'} text-xs`}>
                    <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="text-gray-500">Live updates</span>
                    </div>
                    {!isMobile && (
                        <div className="flex items-center gap-1.5">
                            <BiTime className="text-blue-400" size={12} />
                            <span className="text-gray-500">New post every 30s</span>
                        </div>
                    )}
                    <button 
                        onClick={() => setAutoRefresh(!autoRefresh)}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded transition-colors ${
                            isMobile ? 'text-xs' : 'text-xs'
                        } ${autoRefresh ? 'text-green-400 bg-green-400/10' : 'text-gray-500'}`}
                    >
                        <MdRefresh className={autoRefresh ? 'animate-spin' : ''} size={12} />
                        <span>Auto-refresh</span>
                    </button>
                </div>
            </div>

            {/* Time Filter */}
            <div className="mb-6">
                <div className={`flex items-center ${isMobile ? 'gap-2 flex-wrap' : 'gap-4'} mb-4`}>
                    {timeFilters.map(filter => (
                        <button
                            key={filter.id}
                            onClick={() => setTimeFilter(filter.id)}
                            className={`${isMobile ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'} rounded-lg font-medium transition-all duration-200 flex items-center gap-2
                            ${timeFilter === filter.id 
                                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                                : 'text-gray-400 hover:text-white hover:bg-gray-800/50 border border-transparent'
                            }`}
                        >
                            <BiTime size={isMobile ? 12 : 14} />
                            {filter.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* Board Filter */}
            <div className="mb-8">
                <h2 className={`font-medium text-white mb-3 flex items-center gap-2 ${isMobile ? 'text-sm' : 'text-base'}`}>
                    <IoFilterOutline size={isMobile ? 16 : 18} />
                    Filter by Board
                </h2>
                <div className="relative">
                    {/* Left scroll button - hide on mobile */}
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
                        className={`flex gap-2 overflow-x-auto scrollbar-hide ${isMobile ? 'px-0' : 'px-8'}`}
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {boardFilters.map(board => (
                            <button
                                key={board.id}
                                onClick={() => setSelectedBoard(board.id)}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 border whitespace-nowrap flex-shrink-0 flex items-center gap-2
                                ${selectedBoard === board.id 
                                    ? 'bg-gray-600 text-white border-gray-600' 
                                    : 'text-gray-300 border-gray-600 hover:border-gray-500 hover:text-white hover:bg-gray-800/30'
                                }`}
                            >
                                {board.name}
                                <span className="bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded text-xs">
                                    {board.count}
                                </span>
                            </button>
                        ))}
                    </div>
                    
                    {/* Right scroll button - hide on mobile */}
                    {!isMobile && (
                        <button
                            onClick={scrollRight}
                            className="absolute right-0 top-0 z-10 h-full bg-gradient-to-l from-gray-900 to-transparent flex items-center justify-end pr-1 
                            hover:from-gray-800 transition-colors w-[60px]"
                        >
                            <BsChevronRight className="text-gray-400 hover:text-white" size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Recent Posts Feed */}
            <div className="mb-8">
                <div className={`flex ${isMobile ? 'flex-col gap-2' : 'items-center justify-between'} mb-6`}>
                    <div className="flex items-center gap-2">
                        <h2 className={`font-medium text-white ${isMobile ? 'text-base' : 'text-lg'}`}>Live Feed</h2>
                        <span className="text-xs text-gray-500 bg-gray-800/50 px-2 py-1 rounded-full">
                            {filteredPosts.length} posts
                        </span>
                    </div>
                    {!isMobile && (
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>Sorted by: Most Recent</span>
                        </div>
                    )}
                </div>
                
                <div className="space-y-3">
                    {filteredPosts.map(post => {
                        const isExpanded = expandedPosts.has(post.id)
                        const boardName = post.board_slug ? `s/${post.board_slug}/` : 'Unknown'
                        const isNew = new Date(post.created_at) > new Date(Date.now() - 60 * 60 * 1000) // Posts from last hour are "new"
                        
                        return (
                            <div key={post.id} className={`border-l-2 pl-4 hover:border-gray-500 transition-colors cursor-pointer py-3
                            ${isNew ? 'border-green-500 bg-green-500/5' : 'border-gray-700'}`}
                            onClick={() => handlePostToggle(post.id)}>
                                
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-blue-400 font-mono text-sm">{boardName}</span>
                                            {isNew && (
                                                <span className="bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded text-xs flex items-center gap-1">
                                                    <div className="w-1 h-1 bg-green-400 rounded-full animate-pulse"></div>
                                                    NEW
                                                </span>
                                            )}
                                            <span className="text-gray-400 text-xs">by {post.author || 'Anonymous'}</span>
                                        </div>
                                        
                                        <h3 className="text-white font-normal leading-tight text-[15px] mb-2">{post.title}</h3>
                                        
                                        {isExpanded && (
                                            <div className="mt-2 text-gray-300 text-[13px] leading-relaxed mb-3">
                                                {post.content}
                                            </div>
                                        )}
                                        
                                        <div className="flex items-center gap-4 text-gray-500 text-xs">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handlePostVote(post.id, 'up')
                                                }}
                                                className={`flex items-center gap-1 transition-colors ${
                                                    post.userVote === 'up' ? 'text-green-400' : 'hover:text-green-400'
                                                }`}
                                            >
                                                <AiOutlineArrowUp size={12} />
                                                {post.upvotes || 0}
                                            </button>
                                            
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handlePostVote(post.id, 'down')
                                                }}
                                                className={`flex items-center gap-1 transition-colors ${
                                                    post.userVote === 'down' ? 'text-red-400' : 'hover:text-red-400'
                                                }`}
                                            >
                                                <AiOutlineArrowDown size={12} />
                                                {post.downvotes || 0}
                                            </button>
                                            
                                            <span className="flex items-center gap-1">
                                                <AiOutlineComment size={12} />
                                                {post.comment_count || 0}
                                            </span>
                                            
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handlePostLike(post.id)
                                                }}
                                                className={`flex items-center gap-1 transition-colors ${
                                                    post.isLiked ? 'text-red-400' : 'hover:text-red-400'
                                                }`}
                                            >
                                                <AiOutlineHeart size={12} />
                                                {post.likes || 0}
                                            </button>
                                            
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handlePostSave(post.id)
                                                }}
                                                className={`flex items-center gap-1 transition-colors ${
                                                    post.isSaved ? 'text-blue-400' : 'hover:text-blue-400'
                                                }`}
                                            >
                                                <BsBookmark size={12} />
                                            </button>
                                            
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handlePostShare(post.id)
                                                }}
                                                className="flex items-center gap-1 hover:text-green-400 transition-colors"
                                            >
                                                <AiOutlineShareAlt size={12} />
                                                {post.shares || 0}
                                            </button>
                                            
                                            <BsDot className="text-gray-600" />
                                            
                                            <span className="flex items-center gap-1">
                                                <MdOutlineAccessTime size={10} />
                                                <TimeAgo date={post.created_at} />
                                            </span>
                                            
                                            <span className="text-gray-600 text-xs ml-auto">
                                                {isExpanded ? 'Click to collapse' : 'Click to expand'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
                
                {/* Load More Button */}
                <div className="mt-8 text-center">
                    <button className="px-6 py-3 border border-gray-600 rounded-lg text-gray-400 hover:text-white 
                    hover:border-gray-500 transition-colors text-sm flex items-center gap-2 mx-auto">
                        <MdRefresh size={16} />
                        Load More Recent Posts
                    </button>
                </div>
            </div>
        </div>
    )
}
