// Video utilities for detecting and parsing video URLs

/**
 * Extract YouTube video ID from various YouTube URL formats
 * @param {string} url - YouTube URL
 * @returns {string|null} - Video ID or null if not found
 */
export const extractYouTubeId = (url) => {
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
export const detectVideoType = (url) => {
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
export const getYouTubeEmbedUrl = (videoId, options = {}) => {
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
 * Generate YouTube thumbnail URL
 * @param {string} videoId - YouTube video ID
 * @param {string} quality - Thumbnail quality (default, mqdefault, hqdefault, sddefault, maxresdefault)
 * @returns {string} - Thumbnail URL
 */
export const getYouTubeThumbnail = (videoId, quality = 'hqdefault') => {
    return `https://img.youtube.com/vi/${videoId}/${quality}.jpg`;
};

/**
 * Detect video orientation from aspect ratio
 * @param {number} width - Video width
 * @param {number} height - Video height
 * @returns {string} - 'portrait', 'landscape', or 'square'
 */
export const detectVideoOrientation = (width, height) => {
    if (!width || !height) return 'landscape'; // Default assumption
    
    const aspectRatio = width / height;
    
    if (aspectRatio < 0.8) return 'portrait';
    if (aspectRatio > 1.2) return 'landscape';
    return 'square';
};

/**
 * Check if content contains video links
 * @param {string} content - Text content to check
 * @returns {Array} - Array of detected video info objects
 */
export const detectVideosInContent = (content) => {
    if (!content) return [];
    
    // Simple URL detection regex
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    const urls = content.match(urlRegex) || [];
    
    return urls
        .map(url => detectVideoType(url))
        .filter(video => video.isVideo);
};

/**
 * Extract first video from content
 * @param {string} content - Text content to check
 * @returns {Object|null} - First video info object or null
 */
export const getFirstVideoFromContent = (content) => {
    const videos = detectVideosInContent(content);
    return videos.length > 0 ? videos[0] : null;
};