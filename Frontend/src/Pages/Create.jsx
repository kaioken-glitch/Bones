import React, { useState, useRef, useEffect } from 'react'
import { IoCreateOutline, IoImageOutline, IoVideocamOutline, IoLinkOutline, IoCloseCircleOutline } from 'react-icons/io5'
import { BsMarkdown, BsEye, BsEyeSlash, BsChevronDown } from 'react-icons/bs'
import { MdOutlineTitle, MdOutlineSubject, MdPublic, MdLock } from 'react-icons/md'
import { AiOutlineUser, AiOutlineUserAdd, AiOutlineTags, AiOutlineFlag } from 'react-icons/ai'
import { HiOutlineSparkles, HiOutlineFire } from 'react-icons/hi'
import { BiUserCircle, BiText } from 'react-icons/bi'
import ApiService from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { fetchLinkPreview, isValidUrl, detectMediaType } from '../utils/linkPreview'
import VideoUploadModal from '../Components/VideoUploadModal'
// import { previewMarkdown } from '../utils/markdown'

export default function Create() {
    const { user, isAuthenticated } = useAuth()
    const [postType, setPostType] = useState('text')
    const [isAnonymous, setIsAnonymous] = useState(false)
    const [selectedBoard, setSelectedBoard] = useState('')
    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [mediaUrl, setMediaUrl] = useState('')
    const [mediaUrls, setMediaUrls] = useState([])
    const [mediaDescriptions, setMediaDescriptions] = useState([])
    const [tags, setTags] = useState([])
    const [currentTag, setCurrentTag] = useState('')
    const [showPreview, setShowPreview] = useState(false)
    const [showBoardDropdown, setShowBoardDropdown] = useState(false)
    const [contentWarning, setContentWarning] = useState('')
    const [isPrivate, setIsPrivate] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')
    const [submitSuccess, setSubmitSuccess] = useState(false)
    const [boards, setBoards] = useState([])
    const [loading, setLoading] = useState(true)
    const [linkPreview, setLinkPreview] = useState(null)
    const [loadingPreview, setLoadingPreview] = useState(false)
    const [showVideoModal, setShowVideoModal] = useState(false)
    const [selectedVideo, setSelectedVideo] = useState(null)
    const fileInputRef = useRef(null)

    const postTypes = [
        { id: 'text', name: 'Text Post', icon: BiText, desc: 'Share thoughts and discussions', enabled: true },
        { id: 'image', name: 'Image Post', icon: IoImageOutline, desc: 'Share photos and artwork', enabled: true },
        { id: 'video', name: 'Video Post', icon: IoVideocamOutline, desc: 'Share videos and clips', enabled: true },
        { id: 'link', name: 'Link Post', icon: IoLinkOutline, desc: 'Share external links', enabled: true }
    ]

    // Fetch boards on component mount
    useEffect(() => {
        const fetchBoards = async () => {
            try {
                setLoading(true)
                const response = await ApiService.getBoards({ limit: 50, sortBy: 'popular' })
                setBoards(response.boards || [])
            } catch (err) {
                console.error('Error fetching boards:', err)
                setSubmitError('Failed to load boards. Please refresh the page.')
            } finally {
                setLoading(false)
            }
        }

        fetchBoards()
    }, [])

    const handleAddTag = () => {
        if (currentTag.trim() && !tags.includes(currentTag.trim()) && tags.length < 5) {
            setTags([...tags, currentTag.trim()])
            setCurrentTag('')
        }
    }

    const handleRemoveTag = (tagToRemove) => {
        setTags(tags.filter(tag => tag !== tagToRemove))
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            handleAddTag()
        }
    }

    const handleFileUpload = (e) => {
        const files = Array.from(e.target.files)
        if (files.length > 0) {
            const urls = files.map(file => URL.createObjectURL(file))
            setMediaUrls(prev => [...prev, ...urls])
            setMediaDescriptions(prev => [...prev, ...urls.map(() => '')])
        }
    }

    const handleMediaDescriptionChange = (idx, value) => {
        setMediaDescriptions(descs => descs.map((desc, i) => i === idx ? value : desc))
    }

    const handleVideoSelect = (videoData) => {
        setSelectedVideo(videoData)
        setShowVideoModal(false)
        
        if (videoData.type === 'link') {
            // For video links, set the URL in mediaUrl
            setMediaUrl(videoData.url)
        } else {
            // For uploaded files, we'll handle this when implementing backend upload
            setMediaUrl(videoData.preview)
        }
        
        // Auto-set post type to video
        setPostType('video')
    }

    const handleUrlChange = async (url) => {
        setMediaUrl(url)
        
        if (postType === 'link' && isValidUrl(url)) {
            setLoadingPreview(true)
            try {
                const preview = await fetchLinkPreview(url)
                setLinkPreview(preview)
                
                // Auto-detect and suggest media type based on URL
                const detectedType = detectMediaType(url)
                if (detectedType !== 'link' && detectedType !== postType) {
                    // Could add a suggestion UI here
                    console.log(`Detected ${detectedType} content, consider switching post type`)
                }
            } catch (error) {
                console.error('Failed to generate link preview:', error)
                setLinkPreview(null)
            } finally {
                setLoadingPreview(false)
            }
        } else {
            setLinkPreview(null)
        }
    }

    const handleSubmit = async () => {
        if (!canSubmit() || isSubmitting) return

        setIsSubmitting(true)
        setSubmitError('')
        setSubmitSuccess(false)

        try {
            // Prepare video data if selected
            let finalMediaUrl = mediaUrl;
            let finalMediaType = postType;

            if (selectedVideo) {
                if (selectedVideo.type === 'file') {
                    finalMediaUrl = selectedVideo.url || selectedVideo.preview;
                    finalMediaType = 'video';
                } else if (selectedVideo.type === 'link') {
                    finalMediaUrl = selectedVideo.url;
                    finalMediaType = 'video';
                }
            }

            // Combine all media URLs for submission
            let allMediaUrls = [...mediaUrls];
            if (finalMediaUrl) {
                allMediaUrls.push(finalMediaUrl);
            }

            const postData = {
                title: title.trim(),
                content: content.trim(),
                board_name: selectedBoardData?.name || selectedBoard,
                is_anonymous: isAnonymous || !isAuthenticated(),
                author_name: (isAnonymous || !isAuthenticated()) ? 'Anonymous' : user?.username || 'Anonymous',
                type: finalMediaType,
                media_type: (finalMediaType === 'image' || finalMediaType === 'video' || finalMediaType === 'link') ? finalMediaType : null,
                media_urls: allMediaUrls,
                media_descriptions: mediaDescriptions,
                media_title: linkPreview?.title || (selectedVideo?.videoInfo?.platform ? `${selectedVideo.videoInfo.platform} Video` : null),
                tags: tags.join(','),
                content_warning: contentWarning || null,
                is_private: isPrivate
            }

            console.log('Submitting post data:', postData)
            const result = await ApiService.createPost(postData)

            setSubmitSuccess(true)
            // Reset form after successful submission
            setTimeout(() => {
                setTitle('')
                setContent('')
                setMediaUrl('')
                setMediaUrls([])
                setSelectedVideo(null)
                setTags([])
                setCurrentTag('')
                setContentWarning('')
                setSelectedBoard('')
                setPostType('text')
                setLinkPreview(null)
                setLoadingPreview(false)
                setSubmitSuccess(false)
            }, 2000)

        } catch (error) {
            console.error('Error creating post:', error)
            setSubmitError(error.message || 'Failed to create post. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    const getColorClasses = (color) => {
        const colorMap = {
            blue: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
            purple: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
            pink: 'border-pink-500/30 bg-pink-500/10 text-pink-400',
            green: 'border-green-500/30 bg-green-500/10 text-green-400',
            red: 'border-red-500/30 bg-red-500/10 text-red-400',
            yellow: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400',
            indigo: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-400',
            orange: 'border-orange-500/30 bg-orange-500/10 text-orange-400',
            cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
            gray: 'border-gray-500/30 bg-gray-500/10 text-gray-400',
            emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
        }
        return colorMap[color] || colorMap.gray
    }

    const selectedBoardData = boards.find(board => board.id === selectedBoard)

    const canSubmit = () => {
        // Basic validation
        if (!title.trim() || !content.trim() || !selectedBoard) return false;

        // Post type specific validation
        switch (postType) {
            case 'image':
                // Allow submit if at least one image is selected
                return mediaUrls.length > 0;
            case 'video':
                // Allow submit if at least one video is selected or a video link is provided
                return mediaUrls.length > 0 || Boolean(mediaUrl) || Boolean(selectedVideo);
            case 'link':
                return Boolean(mediaUrl) && isValidUrl(mediaUrl);
            case 'text':
            default:
                return true;
        }
    }

    return (
        <div className="Create w-full h-full flex flex-col px-8 py-6 text-left overflow-x-hidden">
            
            {/* Header Section */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                    <IoCreateOutline className="text-green-500" />
                    Create Post
                </h1>
                <p className="text-gray-400 text-base">
                    Share your thoughts, experiences, and content with the community
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Main Creation Form */}
                <div className="lg:col-span-2 space-y-6">
                    
                    {/* Post Type Selection */}
                    <div>
                        <label className="block text-white font-medium mb-3">Post Type</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {postTypes.map(type => {
                                const Icon = type.icon
                                return (
                                    <button
                                        key={type.id}
                                        onClick={() => setPostType(type.id)}
                                        className={`p-4 border rounded-lg transition-all duration-200 text-center
                                        ${postType === type.id 
                                            ? 'border-blue-500 bg-blue-500/10 text-blue-400' 
                                            : 'border-gray-600 hover:border-gray-500 text-gray-400 hover:text-white'
                                        }`}
                                    >
                                        <Icon size={24} className="mx-auto mb-2" />
                                        <div className="text-sm font-medium">{type.name}</div>
                                        <div className="text-xs opacity-70 mt-1">{type.desc}</div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Board Selection */}
                    <div>
                        <label className="block text-white font-medium mb-3">Choose Board</label>
                        <div className="relative">
                            <button
                                onClick={() => setShowBoardDropdown(!showBoardDropdown)}
                                className="w-full p-3 border border-gray-600 rounded-lg text-left flex items-center justify-between
                                hover:border-gray-500 transition-colors bg-gray-900/30"
                            >
                                {selectedBoardData ? (
                                    <div className="flex items-center gap-3">
                                        <div className="px-2 py-1 rounded text-sm border-blue-500/30 bg-blue-500/10 text-blue-400">
                                            s/{selectedBoardData.slug}/
                                        </div>
                                        <span className="text-gray-400 text-sm">{selectedBoardData.description}</span>
                                    </div>
                                ) : (
                                    <span className="text-gray-500">Select a board...</span>
                                )}
                                <BsChevronDown className="text-gray-400" />
                            </button>
                            
                            {showBoardDropdown && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-600 rounded-lg 
                                max-h-60 overflow-y-auto z-20">
                                    {loading ? (
                                        <div className="p-3 text-gray-400">Loading boards...</div>
                                    ) : boards.map(board => (
                                        <button
                                            key={board.id}
                                            onClick={() => {
                                                setSelectedBoard(board.id)
                                                setShowBoardDropdown(false)
                                            }}
                                            className="w-full p-3 text-left hover:bg-gray-700 transition-colors border-b border-gray-700 last:border-b-0"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="px-2 py-1 rounded text-sm border-blue-500/30 bg-blue-500/10 text-blue-400">
                                                    s/{board.slug}/
                                                </div>
                                                <span className="text-gray-400 text-sm">{board.description}</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Title */}
                    <div>
                        <label className="text-white font-medium mb-3 flex items-center gap-2">
                            <MdOutlineTitle size={18} />
                            Post Title
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Enter an engaging title..."
                            className="w-full p-3 border border-gray-600 rounded-lg bg-gray-900/30 text-white placeholder-gray-500
                            focus:outline-none focus:border-blue-500 transition-colors"
                            maxLength={200}
                        />
                        <div className="text-xs text-gray-500 mt-1">{title.length}/200 characters</div>
                    </div>

                    {/* Media Upload for Image/Video Posts */}
                    {(postType === 'image' || postType === 'video') && (
                        <div>
                            <label className="text-white font-medium mb-3 flex items-center gap-2">
                                {postType === 'image' ? <IoImageOutline size={18} /> : <IoVideocamOutline size={18} />}
                                Upload {postType === 'image' ? 'Images' : 'Videos'}
                            </label>
                            <div className="border-2 border-dashed border-gray-600 rounded-lg p-8 text-center hover:border-gray-500 transition-colors">
                                <input
                                    type="file"
                                    accept={postType === 'image' ? 'image/*' : 'video/*'}
                                    multiple
                                    onChange={handleFileUpload}
                                    className="mb-4"
                                />
                                {/* Preview all selected media */}
                                {mediaUrls.length > 0 && (
                                    <div className="flex gap-4 overflow-x-auto py-2">
                                        {mediaUrls.map((url, idx) => (
                                            <div key={idx} className="relative flex flex-col items-center">
                                                {postType === 'image' ? (
                                                    <img src={url} alt={`Upload preview ${idx+1}`} className="max-w-xs h-32 object-cover rounded" />
                                                ) : (
                                                    <video src={url} className="max-w-xs h-32 rounded" controls />
                                                )}
                                                <button
                                                    onClick={() => {
                                                        setMediaUrls(mediaUrls.filter((_, i) => i !== idx))
                                                        setMediaDescriptions(mediaDescriptions.filter((_, i) => i !== idx))
                                                    }}
                                                    className="absolute top-2 right-2 text-red-400 hover:text-red-300"
                                                >
                                                    <IoCloseCircleOutline size={20} />
                                                </button>
                                                {/* Individual description/comment input */}
                                                <textarea
                                                    value={mediaDescriptions[idx] || ''}
                                                    onChange={e => handleMediaDescriptionChange(idx, e.target.value)}
                                                    placeholder="Add a description or commentary for this media..."
                                                    className="mt-2 w-full p-2 border border-gray-600 rounded bg-gray-900/30 text-white text-xs resize-none"
                                                    rows={2}
                                                    maxLength={200}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {/* Legacy single mediaUrl preview */}
                                {mediaUrl && mediaUrls.length === 0 && (
                                    <div className="relative">
                                        {postType === 'image' ? (
                                            <img src={mediaUrl} alt="Upload preview" className="max-w-full h-48 object-cover mx-auto rounded" />
                                        ) : (
                                            <video src={mediaUrl} className="max-w-full h-48 mx-auto rounded" controls />
                                        )}
                                        <button
                                            onClick={() => setMediaUrl('')}
                                            className="absolute top-2 right-2 text-red-400 hover:text-red-300"
                                        >
                                            <IoCloseCircleOutline size={24} />
                                        </button>
                                    </div>
                                )}
                                {postType === 'video' && (
                                    <div className="space-y-4 mt-4">
                                        <button
                                            onClick={() => setShowVideoModal(true)}
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2 mx-auto"
                                        >
                                            <IoVideocamOutline size={20} />
                                            Add Video
                                        </button>
                                        <p className="text-gray-500 text-sm">
                                            Upload video files or paste YouTube links
                                        </p>
                                        {/* Show selected video info */}
                                        {selectedVideo && (
                                            <div className="bg-green-900/20 border border-green-700 rounded-lg p-3">
                                                <p className="text-green-400 text-sm font-medium">
                                                    {selectedVideo.type === 'file' 
                                                        ? `Video file: ${selectedVideo.name}` 
                                                        : `${selectedVideo.videoInfo.platform} video selected`
                                                    }
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    {/* Removed duplicated/invalid blocks. Media upload section is above. */}

                    {/* Link URL for Link Posts */}
                    {postType === 'link' && (
                        <div>
                            <label className="text-white font-medium mb-3 flex items-center gap-2">
                                <IoLinkOutline size={18} />
                                Link URL
                            </label>
                            <input
                                type="url"
                                value={mediaUrl}
                                onChange={(e) => handleUrlChange(e.target.value)}
                                placeholder="https://example.com"
                                className="w-full p-3 border border-gray-600 rounded-lg bg-gray-900/30 text-white placeholder-gray-500
                                focus:outline-none focus:border-blue-500 transition-colors"
                            />
                            
                            {/* Link Preview */}
                            {loadingPreview && (
                                <div className="mt-3 p-4 border border-gray-600 rounded-lg bg-gray-800/30">
                                    <div className="flex items-center gap-2 text-gray-400">
                                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                                        Generating preview...
                                    </div>
                                </div>
                            )}
                            
                            {linkPreview && !loadingPreview && (
                                <div className="mt-3 p-4 border border-gray-600 rounded-lg bg-gray-800/30">
                                    <div className="flex items-center gap-3">
                                        {linkPreview.image && (
                                            <img 
                                                src={linkPreview.image} 
                                                alt="Link preview"
                                                className="w-16 h-12 object-cover rounded flex-shrink-0"
                                                onError={(e) => {
                                                    e.target.style.display = 'none'
                                                }}
                                            />
                                        )}
                                        {linkPreview.favicon && !linkPreview.image && (
                                            <img 
                                                src={linkPreview.favicon} 
                                                alt="Site favicon"
                                                className="w-8 h-8 object-cover rounded flex-shrink-0"
                                                onError={(e) => {
                                                    e.target.style.display = 'none'
                                                }}
                                            />
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-white text-sm font-medium truncate">
                                                {linkPreview.title}
                                            </p>
                                            <p className="text-gray-400 text-xs truncate">
                                                {linkPreview.domain}
                                            </p>
                                            {linkPreview.description && (
                                                <p className="text-gray-500 text-xs mt-1 line-clamp-2">
                                                    {linkPreview.description}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => setLinkPreview(null)}
                                            className="text-gray-400 hover:text-red-400 transition-colors"
                                            title="Remove preview"
                                        >
                                            <IoCloseCircleOutline size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Content */}
                    <div>
                        <label className="text-white font-medium mb-3 flex items-center gap-2">
                            <MdOutlineSubject size={18} />
                            Content
                        </label>
                        <div className="relative">
                            <textarea
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="What's on your mind? Use markdown for formatting:&#10;# Heading&#10;**Bold text**&#10;*Italic text*&#10;[Link text](https://example.com)&#10;&#10;Share your thoughts..."
                                className="w-full p-3 border border-gray-600 rounded-lg bg-gray-900/30 text-white placeholder-gray-500
                                focus:outline-none focus:border-blue-500 transition-colors resize-none"
                                rows={8}
                                maxLength={5000}
                            />
                            <div className="flex items-center justify-between mt-2">
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                    <div className="flex items-center gap-1">
                                        <BsMarkdown size={12} />
                                        <span>Markdown supported</span>
                                    </div>
                                    <div className="text-gray-600 text-xs">
                                        Headings, **bold**, *italic*, [links](url)
                                    </div>
                                </div>
                                <div className="text-xs text-gray-500">{content.length}/5000 characters</div>
                            </div>
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="text-white font-medium mb-3 flex items-center gap-2">
                            <AiOutlineTags size={18} />
                            Tags (Optional)
                        </label>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {tags.map(tag => (
                                <span key={tag} className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                                    #{tag}
                                    <button
                                        onClick={() => handleRemoveTag(tag)}
                                        className="hover:text-blue-300"
                                    >
                                        <IoCloseCircleOutline size={16} />
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={currentTag}
                                onChange={(e) => setCurrentTag(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Add tags (press Enter)"
                                className="flex-1 p-2 border border-gray-600 rounded-lg bg-gray-900/30 text-white placeholder-gray-500
                                focus:outline-none focus:border-blue-500 transition-colors"
                                maxLength={20}
                            />
                            <button
                                onClick={handleAddTag}
                                disabled={!currentTag.trim() || tags.length >= 5}
                                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed 
                                text-white px-4 py-2 rounded-lg transition-colors"
                            >
                                Add
                            </button>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Max 5 tags, {tags.length}/5 used</div>
                    </div>
                </div>

                {/* Sidebar Options */}
                <div className="lg:col-span-1 space-y-6">
                    
                    {/* Post Options */}
                    <div className="border border-gray-700 rounded-lg p-4">
                        <h3 className="text-white font-medium mb-4 flex items-center gap-2">
                            <HiOutlineSparkles size={18} />
                            Post Options
                        </h3>
                        
                        {/* Anonymous Toggle */}
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <BiUserCircle size={16} className="text-gray-400" />
                                <span className="text-gray-300 text-sm">Post Anonymously</span>
                            </div>
                            <button
                                onClick={() => setIsAnonymous(!isAnonymous)}
                                className={`w-12 h-6 rounded-full transition-colors ${
                                    isAnonymous ? 'bg-green-500' : 'bg-gray-600'
                                } relative`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                                    isAnonymous ? 'translate-x-7' : 'translate-x-1'
                                }`} />
                            </button>
                        </div>

                        {/* Private Post Toggle */}
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <MdLock size={16} className="text-gray-400" />
                                <span className="text-gray-300 text-sm">Private Post</span>
                            </div>
                            <button
                                onClick={() => setIsPrivate(!isPrivate)}
                                className={`w-12 h-6 rounded-full transition-colors ${
                                    isPrivate ? 'bg-orange-500' : 'bg-gray-600'
                                } relative`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                                    isPrivate ? 'translate-x-7' : 'translate-x-1'
                                }`} />
                            </button>
                        </div>

                        {/* Content Warning */}
                        <div className="mb-4">
                            <label className="block text-gray-300 text-sm mb-2">Content Warning</label>
                            <select
                                value={contentWarning}
                                onChange={(e) => setContentWarning(e.target.value)}
                                className="w-full p-2 border border-gray-600 rounded bg-gray-900/30 text-white text-sm
                                focus:outline-none focus:border-blue-500"
                            >
                                <option value="">None</option>
                                <option value="nsfw">NSFW</option>
                                <option value="spoiler">Spoiler</option>
                                <option value="political">Political</option>
                                <option value="sensitive">Sensitive Content</option>
                            </select>
                        </div>

                        {/* Preview Toggle */}
                        <button
                            onClick={() => setShowPreview(!showPreview)}
                            className="w-full flex items-center justify-center gap-2 p-2 border border-gray-600 rounded-lg
                            hover:border-gray-500 transition-colors text-gray-300 hover:text-white"
                        >
                            {showPreview ? <BsEyeSlash size={16} /> : <BsEye size={16} />}
                            {showPreview ? 'Hide Preview' : 'Show Preview'}
                        </button>
                    </div>

                    {/* Preview Section */}
                    {showPreview && (
                        <div className="border border-gray-700 rounded-lg p-4">
                            <h3 className="text-white font-medium mb-4">Preview</h3>
                            <div className="border-l-2 border-blue-500 pl-3 bg-blue-500/5 rounded-r">
                                {selectedBoardData && (
                                    <div className="text-blue-400 font-mono text-xs mb-1">{selectedBoardData.name}</div>
                                )}
                                {title && (
                                    <h4 className="text-white font-medium text-sm mb-2">{title}</h4>
                                )}
                                {content && (
                                    <div 
                                        className="text-gray-300 text-xs mb-2 whitespace-pre-wrap"
                                    >
                                        {content.slice(0, 300)}
                                    </div>
                                )}
                                {tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {tags.map(tag => (
                                            <span key={tag} className="bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded text-xs">
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Submit Section */}
                    <div className="border border-gray-700 rounded-lg p-4">
                        {submitError && (
                            <div className="mb-3 p-2 bg-red-900/20 border border-red-700 rounded text-red-400 text-sm">
                                {submitError}
                            </div>
                        )}
                        
                        {submitSuccess && (
                            <div className="mb-3 p-2 bg-green-900/20 border border-green-700 rounded text-green-400 text-sm">
                                Post created successfully! Clearing form...
                            </div>
                        )}
                        
                        <button
                            onClick={handleSubmit}
                            disabled={!canSubmit() || isSubmitting}
                            className={`w-full py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                                isSubmitting 
                                    ? 'bg-yellow-600 text-white cursor-wait'
                                    : submitSuccess
                                    ? 'bg-green-600 text-white'
                                    : !canSubmit()
                                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                                    : 'bg-green-600 hover:bg-green-700 text-white'
                            }`}
                        >
                            <IoCreateOutline size={18} />
                            {isSubmitting ? 'Creating Post...' : submitSuccess ? 'Post Created!' : 'Create Post'}
                        </button>
                        <p className="text-gray-500 text-xs mt-2 text-center">
                            By posting, you agree to our community guidelines
                        </p>
                    </div>
                </div>
            </div>
            
            {/* Video Upload Modal */}
            <VideoUploadModal
                isOpen={showVideoModal}
                onClose={() => setShowVideoModal(false)}
                onVideoSelect={handleVideoSelect}
                maxFileSize={100 * 1024 * 1024} // 100MB for video files
            />
        </div>
    )
}
