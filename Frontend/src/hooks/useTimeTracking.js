import { useState, useEffect, useRef } from 'react';
import { formatRelativeTime, calculateTimeRemaining } from '../utils/ephemeralPosts';

/**
 * Hook for managing real-time time updates for posts
 * @param {Array} posts - Array of post objects
 * @returns {Object} - Time tracking utilities
 */
export const useTimeTracking = (posts) => {
    const [timeStamps, setTimeStamps] = useState(new Map());
    const [currentTime, setCurrentTime] = useState(Date.now());
    const intervalRefs = useRef(new Map());
    const lastUpdateRef = useRef(Date.now());

    // Update current time periodically
    useEffect(() => {
        const updateTime = () => {
            const now = Date.now();
            setCurrentTime(now);
            lastUpdateRef.current = now;
        };

        // Start with immediate update
        updateTime();

        // Set up interval for regular updates
        const interval = setInterval(updateTime, 30000); // Update every 30 seconds

        return () => clearInterval(interval);
    }, []);

    // Process posts and calculate time information
    useEffect(() => {
        if (!posts || posts.length === 0) return;

        const newTimeStamps = new Map();

        posts.forEach(post => {
            if (!post.created_at) return;

            const timeElapsed = formatRelativeTime(post.created_at);
            const timeRemaining = post.expires_at ? calculateTimeRemaining(post.expires_at) : null;

            newTimeStamps.set(post.id, {
                elapsed: timeElapsed,
                remaining: timeRemaining,
                createdAt: post.created_at,
                expiresAt: post.expires_at,
                lastUpdated: currentTime
            });
        });

        setTimeStamps(newTimeStamps);
    }, [posts, currentTime]);

    // Get time info for a specific post
    const getTimeInfo = (postId) => {
        return timeStamps.get(postId) || null;
    };

    // Get formatted time elapsed for a post
    const getTimeElapsed = (postId) => {
        const timeInfo = timeStamps.get(postId);
        return timeInfo?.elapsed?.text || '';
    };

    // Get time remaining for a post (if ephemeral)
    const getTimeRemaining = (postId) => {
        const timeInfo = timeStamps.get(postId);
        return timeInfo?.remaining || null;
    };

    // Check if time data needs urgent updates (for very recent posts)
    const needsFrequentUpdates = (postId) => {
        const timeInfo = timeStamps.get(postId);
        if (!timeInfo) return false;
        
        const { elapsed, remaining } = timeInfo;
        
        // Update frequently if post is very new or expiring soon
        return (
            elapsed?.precision === 'now' || 
            elapsed?.precision === 'second' ||
            (remaining && remaining.urgency === 'critical')
        );
    };

    // Force refresh of time data
    const refreshTimes = () => {
        setCurrentTime(Date.now());
    };

    // Get statistics about time tracking
    const getStats = () => {
        const totalPosts = timeStamps.size;
        const ephemeralPosts = Array.from(timeStamps.values()).filter(t => t.remaining).length;
        const expiringPosts = Array.from(timeStamps.values()).filter(t => 
            t.remaining && t.remaining.urgency === 'critical'
        ).length;

        return {
            totalPosts,
            ephemeralPosts,
            expiringPosts,
            lastUpdate: lastUpdateRef.current,
            timeSinceLastUpdate: Date.now() - lastUpdateRef.current
        };
    };

    return {
        timeStamps,
        currentTime,
        getTimeInfo,
        getTimeElapsed,
        getTimeRemaining,
        needsFrequentUpdates,
        refreshTimes,
        getStats
    };
};

/**
 * Hook for a single post's time tracking with more frequent updates
 * @param {Object} post - Post object
 * @returns {Object} - Real-time time information
 */
export const usePostTimeTracking = (post) => {
    const [timeData, setTimeData] = useState(null);
    const intervalRef = useRef(null);

    useEffect(() => {
        if (!post || !post.created_at) {
            setTimeData(null);
            return;
        }

        const updateTimeData = () => {
            const elapsed = formatRelativeTime(post.created_at);
            const remaining = post.expires_at ? calculateTimeRemaining(post.expires_at) : null;

            setTimeData({
                elapsed,
                remaining,
                timestamp: Date.now()
            });

            // Determine update frequency based on precision
            let nextInterval = 60000; // Default 1 minute
            
            if (elapsed.precision === 'now' || elapsed.precision === 'second') {
                nextInterval = 10000; // 10 seconds for very recent posts
            } else if (elapsed.precision === 'minute') {
                nextInterval = 30000; // 30 seconds for recent posts
            } else if (remaining && remaining.urgency === 'critical') {
                nextInterval = 30000; // 30 seconds for expiring posts
            }

            // Clear existing interval
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }

            // Set new interval
            intervalRef.current = setTimeout(updateTimeData, nextInterval);
        };

        // Initial update
        updateTimeData();

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [post?.id, post?.created_at, post?.expires_at]);

    return timeData;
};