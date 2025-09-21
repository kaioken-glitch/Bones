// Link Preview Utility
// This utility helps fetch metadata from URLs for rich link previews

/**
 * Extracts metadata from a URL for link previews
 * @param {string} url - The URL to analyze
 * @returns {Promise<Object>} - Object containing title, description, image, and domain
 */
export const fetchLinkPreview = async (url) => {
    try {
        // Basic URL validation
        const urlObj = new URL(url);
        
        // For now, we'll extract basic info from the URL
        // In a production app, you'd typically use a backend service to fetch metadata
        // due to CORS restrictions
        
        const domain = urlObj.hostname.replace('www.', '');
        
        // Extract potential title from URL path
        const pathSegments = urlObj.pathname.split('/').filter(segment => segment);
        const lastSegment = pathSegments[pathSegments.length - 1];
        const potentialTitle = lastSegment 
            ? lastSegment.replace(/[-_]/g, ' ').replace(/\.[^/.]+$/, '')
            : domain;
        
        // Basic preview object
        const preview = {
            url: url,
            domain: domain,
            title: capitalizeWords(potentialTitle) || domain,
            description: `Visit ${domain}`,
            image: null,
            favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
        };

        // Special handling for known platforms
        if (domain.includes('youtube.com') || domain.includes('youtu.be')) {
            preview.type = 'video';
            preview.title = 'YouTube Video';
            const videoId = extractYouTubeId(url);
            if (videoId) {
                preview.image = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
                preview.embedUrl = `https://www.youtube.com/embed/${videoId}`;
            }
        } else if (domain.includes('twitter.com') || domain.includes('x.com')) {
            preview.type = 'social';
            preview.title = 'Twitter/X Post';
        } else if (domain.includes('github.com')) {
            preview.type = 'code';
            preview.title = 'GitHub Repository';
        } else if (isImageUrl(url)) {
            preview.type = 'image';
            preview.image = url;
            preview.title = 'Image';
        } else {
            preview.type = 'link';
        }

        return preview;
        
    } catch (error) {
        console.error('Error generating link preview:', error);
        return {
            url: url,
            domain: 'External Link',
            title: url,
            description: 'External link',
            image: null,
            type: 'link'
        };
    }
};

/**
 * Checks if URL is likely an image
 */
const isImageUrl = (url) => {
    const imageExtensions = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)(\?.*)?$/i;
    return imageExtensions.test(url);
};

/**
 * Extracts YouTube video ID from various YouTube URL formats
 */
const extractYouTubeId = (url) => {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
};

/**
 * Capitalizes the first letter of each word
 */
const capitalizeWords = (str) => {
    if (!str) return '';
    return str.split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};

/**
 * Validates if a string is a valid URL
 */
export const isValidUrl = (string) => {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
};

/**
 * Detects media type from URL
 */
export const detectMediaType = (url) => {
    if (!isValidUrl(url)) return 'link';
    
    const urlLower = url.toLowerCase();
    
    // Video detection
    if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be') || 
        urlLower.includes('vimeo.com') || urlLower.includes('dailymotion.com')) {
        return 'video';
    }
    
    // Image detection
    if (isImageUrl(url)) {
        return 'image';
    }
    
    return 'link';
};
