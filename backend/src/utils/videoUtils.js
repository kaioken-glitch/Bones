// Video utilities for processing video URLs

/**
 * Extract YouTube video ID from various YouTube URL formats
 * @param {string} url - YouTube URL
 * @returns {string|null} - Video ID or null if not found
 */
const extractYouTubeId = (url) => {
    if (!url) return null;
    
    // Various YouTube URL patterns
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|m\.youtube\.com\/watch\?v=|youtube\.com\/watch\?.*&v=)([^&\n?#]+)/,
        /youtube\.com\/shorts\/([^&\n?#]+)/,
        /youtube\.com\/live\/([^&\n?#]+)/
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }
    
    return null;
};

/**
 * Check if a URL is a supported video platform
 * @param {string} url - URL to check
 * @returns {Object} - Video info object
 */
const detectVideoType = (url) => {
    if (!url) return { isVideo: false, platform: null, id: null };
    
    const youtubeId = extractYouTubeId(url);
    if (youtubeId) {
        return {
            isVideo: true,
            platform: 'youtube',
            id: youtubeId,
            originalUrl: url
        };
    }
    
    // Add more platforms here in the future (Vimeo, TikTok, etc.)
    
    return { isVideo: false, platform: null, id: null };
};

/**
 * Generate YouTube embed URL
 * @param {string} videoId - YouTube video ID
 * @param {Object} options - Embed options
 * @returns {string} - Embed URL
 */
const getYouTubeEmbedUrl = (videoId, options = {}) => {
    const {
        autoplay = 0,
        mute = 0,
        controls = 1,
        modestbranding = 1,
        rel = 0,
        showinfo = 0,
        enablejsapi = 1
    } = options;
    
    const params = new URLSearchParams({
        autoplay,
        mute,
        controls,
        modestbranding,
        rel,
        showinfo,
        enablejsapi
    });
    
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
};

/**
 * Process a video URL and convert to embed format if needed
 * @param {string} url - Original video URL
 * @returns {Object} - Processed video info with embed URL
 */
const processVideoUrl = (url) => {
    if (!url) return { originalUrl: url, embedUrl: url, isVideo: false };
    
    const videoInfo = detectVideoType(url);
    
    if (videoInfo.isVideo && videoInfo.platform === 'youtube') {
        const embedUrl = getYouTubeEmbedUrl(videoInfo.id);
        return {
            originalUrl: url,
            embedUrl: embedUrl,
            isVideo: true,
            platform: 'youtube',
            videoId: videoInfo.id
        };
    }
    
    // For non-video URLs or unsupported platforms, return as-is
    return {
        originalUrl: url,
        embedUrl: url,
        isVideo: videoInfo.isVideo,
        platform: videoInfo.platform
    };
};

module.exports = {
    extractYouTubeId,
    detectVideoType,
    getYouTubeEmbedUrl,
    processVideoUrl
};