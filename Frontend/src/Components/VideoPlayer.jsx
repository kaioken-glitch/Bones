import React, { useState, useEffect, useRef } from 'react';
import { 
    detectVideoType, 
    getYouTubeEmbedUrl, 
    getYouTubeThumbnail 
} from '../utils/videoUtils';
import { useViewport } from '../hooks/useViewport';
import { 
    MdFullscreen, 
    MdFullscreenExit, 
    MdScreenRotation,
    MdPlayArrow,
    MdPause,
    MdVolumeUp,
    MdVolumeOff,
    MdPhoneAndroid
} from 'react-icons/md';
import { BsPhone } from 'react-icons/bs';
import { IoVideocamOutline } from 'react-icons/io5';

const VideoPlayer = ({ 
    url, 
    autoplay = false, 
    muted = false,
    className = '',
    onLoad = null,
    showControls = true,
    defaultViewMode = 'auto' // 'auto', 'portrait', 'landscape'
}) => {
    const { isMobile } = useViewport();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(muted);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [viewMode, setViewMode] = useState(defaultViewMode);
    const [isLoading, setIsLoading] = useState(true);
    const [videoInfo, setVideoInfo] = useState(null);
    const [showThumbnail, setShowThumbnail] = useState(true);
    const playerRef = useRef(null);
    const containerRef = useRef(null);

    // Detect video type and info
    useEffect(() => {
        const info = detectVideoType(url);
        setVideoInfo(info);
        
        if (info.isVideo && onLoad) {
            onLoad(info);
        }
    }, [url, onLoad]);

    // Handle fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);

    // Auto-detect view mode based on video dimensions
    useEffect(() => {
        if (defaultViewMode === 'auto' && videoInfo?.platform === 'youtube') {
            // For YouTube, we'll assume landscape unless specified otherwise
            // In a real app, you might want to fetch video metadata
            setViewMode('landscape');
        }
    }, [defaultViewMode, videoInfo]);

    const togglePlay = () => {
        if (showThumbnail) {
            setShowThumbnail(false);
            setIsPlaying(true);
            return;
        }
        
        const iframe = playerRef.current;
        if (iframe) {
            // Use YouTube API if available
            if (window.YT && iframe.contentWindow) {
                iframe.contentWindow.postMessage(
                    isPlaying ? '{"event":"command","func":"pauseVideo","args":""}' : '{"event":"command","func":"playVideo","args":""}',
                    '*'
                );
            }
        }
        setIsPlaying(!isPlaying);
    };

    const toggleMute = () => {
        const iframe = playerRef.current;
        if (iframe && window.YT) {
            iframe.contentWindow.postMessage(
                isMuted ? '{"event":"command","func":"unMute","args":""}' : '{"event":"command","func":"mute","args":""}',
                '*'
            );
        }
        setIsMuted(!isMuted);
    };

    const toggleFullscreen = async () => {
        const container = containerRef.current;
        if (!container) return;

        try {
            if (!document.fullscreenElement) {
                await container.requestFullscreen();
                setIsFullscreen(true);
            } else {
                await document.exitFullscreen();
                setIsFullscreen(false);
            }
        } catch (error) {
            console.warn('Fullscreen not supported:', error);
        }
    };

    const toggleViewMode = () => {
        setViewMode(prev => {
            if (prev === 'landscape') return 'portrait';
            if (prev === 'portrait') return 'landscape';
            return 'landscape';
        });
    };

    const handleIframeLoad = () => {
        setIsLoading(false);
    };

    if (!videoInfo || !videoInfo.isVideo) {
        return (
            <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 text-center border border-gray-200 dark:border-gray-700">
                <IoVideocamOutline className="mx-auto mb-2 text-gray-400" size={24} />
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                    {url ? 'Unsupported video URL' : 'No video URL provided'}
                </p>
                {url && (
                    <a 
                        href={url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:text-blue-600 text-xs mt-2 inline-block"
                    >
                        Open original link
                    </a>
                )}
            </div>
        );
    }

    const embedUrl = getYouTubeEmbedUrl(videoInfo.id, {
        autoplay: autoplay && !showThumbnail ? 1 : 0,
        mute: isMuted ? 1 : 0,
        controls: showControls ? 1 : 0
    });

    const thumbnailUrl = getYouTubeThumbnail(videoInfo.id, 'hqdefault');

    // Dynamic styling based on view mode and device
    const getContainerClasses = () => {
        const baseClasses = 'relative bg-black rounded-lg overflow-hidden shadow-lg';
        
        if (isFullscreen) {
            return `${baseClasses} fixed inset-0 z-50 rounded-none`;
        }

        if (isMobile) {
            if (viewMode === 'portrait') {
                return `${baseClasses} w-full aspect-[9/16] max-h-[75vh] mx-auto`;
            } else {
                return `${baseClasses} w-full aspect-video max-w-full`;
            }
        }

        // Desktop
        if (viewMode === 'portrait') {
            return `${baseClasses} w-full max-w-sm mx-auto aspect-[9/16]`;
        } else {
            return `${baseClasses} w-full aspect-video max-w-4xl`;
        }
    };

    const getPlayerClasses = () => {
        return 'w-full h-full border-0';
    };

    return (
        <div 
            ref={containerRef}
            className={`${getContainerClasses()} ${className}`}
            onClick={e => e.stopPropagation()}
        >
            {/* Loading overlay */}
            {isLoading && (
                <div className="absolute inset-0 bg-gray-900 flex items-center justify-center z-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                </div>
            )}

            {/* Thumbnail overlay */}
            {showThumbnail && (
                <div className="absolute inset-0 z-20">
                    <img
                        src={thumbnailUrl}
                        alt="Video thumbnail"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                            e.target.style.display = 'none';
                        }}
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                        <button
                            onClick={togglePlay}
                            className="bg-red-600 hover:bg-red-700 text-white rounded-full p-4 transition-all duration-200 transform hover:scale-105"
                        >
                            <MdPlayArrow size={32} />
                        </button>
                    </div>
                </div>
            )}

            {/* Video iframe */}
            {!showThumbnail && embedUrl && (
                <iframe
                    ref={playerRef}
                    src={embedUrl}
                    title="Video player"
                    className={getPlayerClasses()}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    onLoad={handleIframeLoad}
                />
            )}

            {/* Custom controls overlay */}
            {showControls && !showThumbnail && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4 opacity-0 hover:opacity-100 transition-opacity duration-200">
                    <div className="flex items-center justify-between text-white">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={togglePlay}
                                className="hover:bg-white hover:bg-opacity-20 rounded p-1 transition-colors"
                            >
                                {isPlaying ? <MdPause size={20} /> : <MdPlayArrow size={20} />}
                            </button>
                            <button
                                onClick={toggleMute}
                                className="hover:bg-white hover:bg-opacity-20 rounded p-1 transition-colors"
                            >
                                {isMuted ? <MdVolumeOff size={20} /> : <MdVolumeUp size={20} />}
                            </button>
                        </div>

                        <div className="flex items-center gap-2">
                            {/* View mode toggle for mobile */}
                            {isMobile && (
                                <button
                                    onClick={toggleViewMode}
                                    className="hover:bg-white hover:bg-opacity-20 rounded p-1 transition-colors"
                                    title={`Switch to ${viewMode === 'portrait' ? 'landscape' : 'portrait'} mode`}
                                >
                                    {viewMode === 'portrait' ? <MdScreenRotation size={20} /> : <BsPhone size={18} />}
                                </button>
                            )}
                            
                            <button
                                onClick={toggleFullscreen}
                                className="hover:bg-white hover:bg-opacity-20 rounded p-1 transition-colors"
                            >
                                {isFullscreen ? <MdFullscreenExit size={20} /> : <MdFullscreen size={20} />}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View mode indicator */}
            {isMobile && !isFullscreen && (
                <div className="absolute top-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded">
                    {viewMode === 'portrait' ? '9:16' : '16:9'}
                </div>
            )}
        </div>
    );
};

export default VideoPlayer;