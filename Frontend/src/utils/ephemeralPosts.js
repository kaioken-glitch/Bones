// Utility functions for ephemeral posts

/**
 * Calculate time remaining until post expires
 * @param {string} expiresAt - ISO timestamp when post expires
 * @returns {Object} - Time remaining with different units
 */
export const calculateTimeRemaining = (expiresAt) => {
    if (!expiresAt) return null;
    
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry - now;
    
    if (diffMs <= 0) {
        return { 
            expired: true, 
            text: 'Expired',
            urgency: 'expired'
        };
    }
    
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    let text = '';
    let urgency = 'normal'; // normal, warning, critical, expired
    
    if (diffDays > 0) {
        text = `${diffDays}d ${diffHours % 24}h`;
        urgency = 'normal';
    } else if (diffHours > 0) {
        text = `${diffHours}h ${diffMinutes % 60}m`;
        urgency = diffHours <= 6 ? 'warning' : 'normal';
        if (diffHours <= 1) urgency = 'critical';
    } else {
        text = `${diffMinutes}m`;
        urgency = diffMinutes <= 30 ? 'critical' : 'warning';
    }
    
    return {
        expired: false,
        text,
        urgency,
        totalMinutes: diffMinutes,
        totalHours: diffHours,
        totalDays: diffDays
    };
};

/**
 * Get CSS classes for time remaining indicator
 * @param {string} urgency - The urgency level
 * @returns {string} - CSS classes
 */
export const getTimeRemainingClasses = (urgency) => {
    const baseClasses = 'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium';
    
    switch (urgency) {
        case 'expired':
            return `${baseClasses} bg-red-500/20 text-red-400 border border-red-500/30`;
        case 'critical':
            return `${baseClasses} bg-red-500/10 text-red-400 border border-red-500/20 animate-pulse`;
        case 'warning':
            return `${baseClasses} bg-orange-500/10 text-orange-400 border border-orange-500/20`;
        case 'normal':
        default:
            return `${baseClasses} bg-blue-500/10 text-blue-400 border border-blue-500/20`;
    }
};

/**
 * Check if a post is ephemeral (has an expiration date)
 * @param {Object} post - Post object
 * @returns {boolean}
 */
export const isEphemeralPost = (post) => {
    // Only posts with an explicit expires_at are ephemeral.
    return !!post?.expires_at;
};

/**
 * Check if a post is from an authenticated user
 * @param {Object} post - Post object
 * @returns {boolean}
 */
export const isPersistentPost = (post) => {
    return !!(post.user_id && !post.is_anonymous);
};

/**
 * Get post type indicator
 * @param {Object} post - Post object
 * @returns {Object} - Post type info
 */
export const getPostTypeInfo = (post) => {
    if (post.expires_at) {
        const timeRemaining = calculateTimeRemaining(post.expires_at);
        return {
            type: 'ephemeral',
            label: 'Ephemeral',
            icon: '⏰',
            description: 'This post will disappear in ' + (timeRemaining?.text || 'soon'),
            timeRemaining
        };
    } else if (post.is_anonymous) {
        return {
            type: 'anonymous',
            label: 'ANON',
            icon: '👤',
            description: 'Anonymous post (stored permanently)'
        };
    } else {
        return {
            type: 'persistent',
            label: 'Persistent',
            icon: '📌',
            description: 'Permanent post'
        };
    }
};

/**
 * Format relative time for display with precise calculations
 * @param {string} timestamp - ISO timestamp
 * @returns {Object} - Formatted relative time with update interval info
 */
export const formatRelativeTime = (timestamp) => {
    const now = new Date();
    const date = new Date(timestamp);
    const diffMs = now - date;
    
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffDays / 365);

    let text = '';
    let updateInterval = 60000; // Default: update every minute
    let precision = 'minute';

    if (diffYears > 0) {
        text = `${diffYears}y ago`;
        updateInterval = 86400000; // Update daily
        precision = 'year';
    } else if (diffMonths > 0) {
        text = `${diffMonths}mo ago`;
        updateInterval = 3600000; // Update hourly
        precision = 'month';
    } else if (diffWeeks > 0) {
        text = `${diffWeeks}w ago`;
        updateInterval = 3600000; // Update hourly
        precision = 'week';
    } else if (diffDays > 0) {
        text = `${diffDays}d ago`;
        updateInterval = 3600000; // Update hourly
        precision = 'day';
    } else if (diffHours > 0) {
        text = `${diffHours}h ago`;
        updateInterval = 60000; // Update every minute
        precision = 'hour';
    } else if (diffMinutes > 0) {
        text = `${diffMinutes}m ago`;
        updateInterval = 30000; // Update every 30 seconds
        precision = 'minute';
    } else if (diffSeconds > 30) {
        text = `${diffSeconds}s ago`;
        updateInterval = 10000; // Update every 10 seconds
        precision = 'second';
    } else {
        text = 'Just now';
        updateInterval = 10000; // Update every 10 seconds
        precision = 'now';
    }

    return {
        text,
        updateInterval,
        precision,
        exactMs: diffMs,
        exactSeconds: diffSeconds,
        exactMinutes: diffMinutes,
        exactHours: diffHours,
        exactDays: diffDays
    };
};