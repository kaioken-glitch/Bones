import React, { useState, useEffect } from 'react'
import { BiUserCircle, BiEdit, BiSave, BiX } from 'react-icons/bi'
import { MdEmail, MdPhone, MdVerified, MdOutlineAccessTime } from 'react-icons/md'
import { AiOutlineUser, AiOutlineHeart, AiOutlineComment, AiOutlineEye } from 'react-icons/ai'
import { BsBookmark, BsGrid3X3Gap } from 'react-icons/bs'
import { useAuth } from '../contexts/AuthContext'
import { useViewport } from '../hooks/useViewport'
import ApiService from '../services/api'
import { TimeAgo } from '../utils/timeUtils.jsx'

export default function Profile() {
    const { user, updateUser } = useAuth()
    const { isMobile, isTablet } = useViewport()
    const [isEditing, setIsEditing] = useState(false)
    const [userStats, setUserStats] = useState({})
    const [userPosts, setUserPosts] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)
    
    const [formData, setFormData] = useState({
        username: user?.username || '',
        email: user?.email || '',
        phone: user?.phone || '',
        bio: user?.bio || ''
    })

    // Fetch user profile data on mount
    useEffect(() => {
        if (user) {
            fetchUserData()
        }
    }, [user])

    const fetchUserData = async () => {
        try {
            setLoading(true)
            // Fetch user stats and recent posts
            const [statsResponse, postsResponse] = await Promise.all([
                ApiService.getUserStats(user.id),
                ApiService.getUserPosts(user.id, { limit: 10 })
            ])
            
            setUserStats(statsResponse)
            setUserPosts(postsResponse.posts || [])
        } catch (err) {
            console.error('Error fetching user data:', err)
            setError('Failed to load profile data')
        } finally {
            setLoading(false)
        }
    }

    const handleInputChange = (e) => {
        const { name, value } = e.target
        setFormData(prev => ({
            ...prev,
            [name]: value
        }))
    }

    const handleSaveProfile = async () => {
        try {
            setLoading(true)
            setError(null)
            
            const updatedUser = await ApiService.updateUserProfile(user.id, formData)
            updateUser(updatedUser)
            setSuccess('Profile updated successfully!')
            setIsEditing(false)
            
            // Clear success message after 3 seconds
            setTimeout(() => setSuccess(null), 3000)
        } catch (err) {
            console.error('Error updating profile:', err)
            setError('Failed to update profile. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    const handleCancelEdit = () => {
        setFormData({
            username: user?.username || '',
            email: user?.email || '',
            phone: user?.phone || '',
            bio: user?.bio || ''
        })
        setIsEditing(false)
        setError(null)
    }

    if (!user) {
        return (
            <div className={`Profile w-full h-full flex flex-col items-center justify-center text-center ${
                isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
            }`}>
                <BiUserCircle className="text-gray-600" size={80} />
                <h2 className="text-xl text-white mt-4 mb-2">Not Logged In</h2>
                <p className="text-gray-400">Please log in to view your profile</p>
            </div>
        )
    }

    return (
        <div className={`Profile w-full h-full flex flex-col text-left overflow-x-hidden ${
            isMobile ? 'px-4 py-4' : isTablet ? 'px-6 py-5' : 'px-8 py-6'
        }`}>
            
            {/* Success/Error Messages */}
            {success && (
                <div className="mb-4 p-3 bg-green-900/20 border border-green-700 rounded-lg">
                    <p className="text-green-400 text-sm">{success}</p>
                </div>
            )}
            
            {error && (
                <div className="mb-4 p-3 bg-red-900/20 border border-red-700 rounded-lg">
                    <p className="text-red-400 text-sm">{error}</p>
                </div>
            )}

            {/* Profile Header */}
            <div className="mb-8">
                <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'} mb-6`}>
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gray-600 flex items-center justify-center">
                            <span className="text-2xl font-bold text-white">
                                {user.username?.[0]?.toUpperCase() || 'U'}
                            </span>
                        </div>
                        <div>
                            <h1 className={`font-bold text-white ${isMobile ? 'text-xl' : 'text-2xl'}`}>
                                {user.username}
                            </h1>
                            <p className="text-gray-400 text-sm flex items-center gap-2">
                                <MdOutlineAccessTime size={14} />
                                Joined <TimeAgo date={user.created_at} />
                            </p>
                        </div>
                    </div>
                    
                    {!isEditing ? (
                        <button
                            onClick={() => setIsEditing(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                        >
                            <BiEdit size={16} />
                            Edit Profile
                        </button>
                    ) : (
                        <div className="flex gap-2">
                            <button
                                onClick={handleSaveProfile}
                                disabled={loading}
                                className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-700/50 text-white rounded-lg transition-colors"
                            >
                                <BiSave size={16} />
                                {loading ? 'Saving...' : 'Save'}
                            </button>
                            <button
                                onClick={handleCancelEdit}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                            >
                                <BiX size={16} />
                                Cancel
                            </button>
                        </div>
                    )}
                </div>

                {/* User Stats */}
                <div className={`grid ${isMobile ? 'grid-cols-2 gap-3' : 'grid-cols-4 gap-6'} mb-6`}>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                        <div className="text-2xl font-bold text-white">{userStats.posts || 0}</div>
                        <div className="text-sm text-gray-400">Posts</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                        <div className="text-2xl font-bold text-white">{userStats.comments || 0}</div>
                        <div className="text-sm text-gray-400">Comments</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                        <div className="text-2xl font-bold text-white">{userStats.upvotes || 0}</div>
                        <div className="text-sm text-gray-400">Upvotes</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                        <div className="text-2xl font-bold text-white">{userStats.boards || 0}</div>
                        <div className="text-sm text-gray-400">Boards</div>
                    </div>
                </div>
            </div>

            {/* Profile Information */}
            <div className="mb-8">
                <h2 className={`font-medium text-white mb-4 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                    Profile Information
                </h2>
                
                <div className="space-y-4">
                    {/* Username */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                            <AiOutlineUser size={16} className="inline mr-2" />
                            Username
                        </label>
                        {isEditing ? (
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleInputChange}
                                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                                placeholder="Enter username"
                            />
                        ) : (
                            <div className="text-white">{user.username}</div>
                        )}
                    </div>

                    {/* Email */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                            <MdEmail size={16} className="inline mr-2" />
                            Email
                        </label>
                        {isEditing ? (
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                                placeholder="Enter email"
                            />
                        ) : (
                            <div className="text-white flex items-center gap-2">
                                {user.email || 'Not provided'}
                                {user.email_verified && <MdVerified className="text-green-400" size={16} />}
                            </div>
                        )}
                    </div>

                    {/* Phone */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                            <MdPhone size={16} className="inline mr-2" />
                            Phone
                        </label>
                        {isEditing ? (
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                                placeholder="Enter phone number"
                            />
                        ) : (
                            <div className="text-white">{user.phone || 'Not provided'}</div>
                        )}
                    </div>

                    {/* Bio */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                            Bio
                        </label>
                        {isEditing ? (
                            <textarea
                                name="bio"
                                value={formData.bio}
                                onChange={handleInputChange}
                                rows={3}
                                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 resize-none"
                                placeholder="Tell us about yourself..."
                            />
                        ) : (
                            <div className="text-white">{user.bio || 'No bio provided'}</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Posts */}
            <div>
                <h2 className={`font-medium text-white mb-4 ${isMobile ? 'text-lg' : 'text-xl'}`}>
                    Recent Posts
                </h2>
                
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="bg-gray-800/30 rounded-lg p-4 animate-pulse">
                                <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
                                <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                            </div>
                        ))}
                    </div>
                ) : userPosts.length > 0 ? (
                    <div className="space-y-3">
                        {userPosts.map(post => (
                            <div key={post.id} className="bg-gray-800/30 rounded-lg p-4 hover:bg-gray-800/50 transition-colors">
                                <h3 className="text-white font-medium mb-2">{post.title}</h3>
                                <div className="flex items-center gap-4 text-xs text-gray-400">
                                    <span className="flex items-center gap-1">
                                        <AiOutlineComment size={12} />
                                        {post.replies || 0}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <AiOutlineHeart size={12} />
                                        {post.likes || 0}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <MdOutlineAccessTime size={12} />
                                        <TimeAgo date={post.created_at} />
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-gray-400">
                        <AiOutlineComment size={48} className="mx-auto mb-4 opacity-50" />
                        <p>No posts yet</p>
                    </div>
                )}
            </div>
        </div>
    )
}
