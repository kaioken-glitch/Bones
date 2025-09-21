import React, { useState, useRef, useEffect } from 'react';
import { 
    MdClose, 
    MdCloudUpload, 
    MdLink, 
    MdPlayArrow,
    MdVideocam,
    MdDelete,
    MdCheckCircle
} from 'react-icons/md';
import { IoVideocamOutline, IoLinkOutline } from 'react-icons/io5';
import { detectVideoType, getYouTubeThumbnail } from '../utils/videoUtils';
import VideoPlayer from './VideoPlayer';

const VideoUploadModal = ({ isOpen, onClose, onVideoSelect, maxFileSize = 50 * 1024 * 1024 }) => { // 50MB default
    const [activeTab, setActiveTab] = useState('upload'); // 'upload' or 'link'
    const [videoFile, setVideoFile] = useState(null);
    const [videoPreview, setVideoPreview] = useState(null);
    const [videoLink, setVideoLink] = useState('');
    const [linkPreview, setLinkPreview] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState('');
    const [dragActive, setDragActive] = useState(false);
    
    const fileInputRef = useRef(null);
    const videoPreviewRef = useRef(null);

    // Reset state when modal opens/closes
    useEffect(() => {
        if (!isOpen) {
            resetState();
        }
    }, [isOpen]);

    const resetState = () => {
        setVideoFile(null);
        setVideoPreview(null);
        setVideoLink('');
        setLinkPreview(null);
        setIsUploading(false);
        setUploadProgress(0);
        setError('');
        setDragActive(false);
        setActiveTab('upload');
    };

    // Handle file selection
    const handleFileSelect = (file) => {
        setError('');
        
        // Validate file type
        if (!file.type.startsWith('video/')) {
            setError('Please select a valid video file');
            return;
        }

        // Validate file size
        if (file.size > maxFileSize) {
            setError(`File size must be less than ${Math.round(maxFileSize / (1024 * 1024))}MB`);
            return;
        }

        setVideoFile(file);
        
        // Create preview URL
        const previewUrl = URL.createObjectURL(file);
        setVideoPreview(previewUrl);
    };

    // Handle drag and drop
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    };

    // Handle link input
    const handleLinkChange = (e) => {
        const url = e.target.value;
        setVideoLink(url);
        setError('');
        
        if (url.trim()) {
            const videoInfo = detectVideoType(url);
            if (videoInfo.isVideo) {
                setLinkPreview(videoInfo);
            } else {
                setLinkPreview(null);
                if (url.length > 10) { // Only show error for substantial input
                    setError('Please enter a valid YouTube video URL');
                }
            }
        } else {
            setLinkPreview(null);
        }
    };

    // Handle video upload
    const handleUpload = async () => {
        if (!videoFile && !linkPreview) {
            setError('Please select a video file or enter a valid video link');
            return;
        }

        setIsUploading(true);
        setError('');

        try {
            if (videoFile) {
                // Handle file upload to backend
                const formData = new FormData();
                formData.append('file', videoFile);
                
                // Simulate upload progress
                const progressInterval = setInterval(() => {
                    setUploadProgress(prev => {
                        const increment = Math.random() * 15;
                        const newProgress = Math.min(prev + increment, 95);
                        return newProgress;
                    });
                }, 300);

                try {
                    // Make actual API call to upload video
                    const response = await fetch('/api/upload/single', {
                        method: 'POST',
                        body: formData,
                        credentials: 'include' // Include session cookies
                    });

                    clearInterval(progressInterval);
                    setUploadProgress(100);

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.error || 'Upload failed');
                    }

                    const result = await response.json();
                    
                    onVideoSelect({
                        type: 'file',
                        file: videoFile,
                        preview: videoPreview,
                        name: videoFile.name,
                        size: videoFile.size,
                        url: result.file.url, // Backend-provided URL
                        uploadedFile: result.file
                    });
                } catch (uploadError) {
                    clearInterval(progressInterval);
                    throw uploadError;
                }
            } else {
                // Handle link
                onVideoSelect({
                    type: 'link',
                    url: videoLink,
                    videoInfo: linkPreview
                });
            }
            
            onClose();
        } catch (error) {
            console.error('Upload error:', error);
            setError(error.message || 'Upload failed. Please try again.');
            setUploadProgress(0);
        } finally {
            setIsUploading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Add Video
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    >
                        <MdClose size={24} />
                    </button>
                </div>

                {/* Tab Navigation */}
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                    <button
                        onClick={() => setActiveTab('upload')}
                        className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
                            activeTab === 'upload'
                                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                    >
                        <div className="flex items-center justify-center gap-2">
                            <MdCloudUpload size={18} />
                            Upload Video
                        </div>
                    </button>
                    <button
                        onClick={() => setActiveTab('link')}
                        className={`flex-1 py-3 px-4 text-sm font-medium transition-colors ${
                            activeTab === 'link'
                                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400'
                                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                    >
                        <div className="flex items-center justify-center gap-2">
                            <IoLinkOutline size={18} />
                            Video Link
                        </div>
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 max-h-[60vh] overflow-y-auto">
                    {activeTab === 'upload' ? (
                        <div className="space-y-4">
                            {/* File Upload Area */}
                            {!videoFile ? (
                                <div
                                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                                        dragActive
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                                    }`}
                                    onDragEnter={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDragOver={handleDrag}
                                    onDrop={handleDrop}
                                >
                                    <MdVideocam className="mx-auto mb-4 text-gray-400" size={48} />
                                    <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                                        Drop your video here
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                        or click to browse
                                    </p>
                                    <button
                                        onClick={() => fileInputRef.current?.click()}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                                    >
                                        Choose File
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="video/*"
                                        className="hidden"
                                        onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                                    />
                                    <p className="text-xs text-gray-400 mt-2">
                                        Max file size: {Math.round(maxFileSize / (1024 * 1024))}MB
                                    </p>
                                </div>
                            ) : (
                                /* Video Preview */
                                <div className="space-y-4">
                                    <div className="relative bg-black rounded-lg overflow-hidden">
                                        <video
                                            ref={videoPreviewRef}
                                            src={videoPreview}
                                            controls
                                            className="w-full max-h-64 object-contain"
                                        />
                                        <button
                                            onClick={() => {
                                                setVideoFile(null);
                                                setVideoPreview(null);
                                                if (videoPreview) URL.revokeObjectURL(videoPreview);
                                            }}
                                            className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white rounded-full p-2 transition-colors"
                                        >
                                            <MdDelete size={16} />
                                        </button>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                                            {videoFile.name}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {(videoFile.size / (1024 * 1024)).toFixed(2)} MB
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Link Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Video URL
                                </label>
                                <input
                                    type="url"
                                    value={videoLink}
                                    onChange={handleLinkChange}
                                    placeholder="https://youtube.com/watch?v=..."
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                                />
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Supports YouTube, YouTube Shorts, and other video platforms
                                </p>
                            </div>

                            {/* Link Preview */}
                            {linkPreview && (
                                <div className="space-y-3">
                                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                                        <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                                            <MdCheckCircle size={16} />
                                            <span className="text-sm font-medium">
                                                Valid {linkPreview.platform} video detected
                                            </span>
                                        </div>
                                    </div>
                                    <VideoPlayer
                                        url={videoLink}
                                        className="max-h-64"
                                        autoplay={false}
                                        muted={true}
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                            <p className="text-red-700 dark:text-red-400 text-sm">{error}</p>
                        </div>
                    )}

                    {/* Upload Progress */}
                    {isUploading && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-600 dark:text-gray-400">Uploading...</span>
                                <span className="text-gray-600 dark:text-gray-400">{Math.round(uploadProgress)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                <div
                                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${uploadProgress}%` }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 dark:border-gray-700 p-4 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={isUploading}
                        className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleUpload}
                        disabled={isUploading || (!videoFile && !linkPreview)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isUploading ? 'Processing...' : 'Add Video'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VideoUploadModal;