import React from 'react';

/**
 * Time formatting utilities for real-time timestamps
 */

/**
 * Format a date to show relative time (e.g., "2h ago", "3 days ago")
 * Updates automatically as time passes
 */
export const formatTimeAgo = (dateString) => {
  const now = new Date();
  const postDate = new Date(dateString);
  const diffInSeconds = Math.floor((now - postDate) / 1000);

  // Less than a minute
  if (diffInSeconds < 60) {
    return diffInSeconds <= 5 ? 'just now' : `${diffInSeconds}s ago`;
  }

  // Minutes
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }

  // Hours
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }

  // Days
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays}d ago`;
  }

  // Months
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths}mo ago`;
  }

  // Years
  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears}y ago`;
};

/**
 * React hook for real-time timestamp updates
 */
export const useTimeAgo = (dateString, updateInterval = 60000) => {
  const [timeAgo, setTimeAgo] = React.useState(() => formatTimeAgo(dateString));

  React.useEffect(() => {
    const updateTimeAgo = () => {
      setTimeAgo(formatTimeAgo(dateString));
    };

    // Update immediately
    updateTimeAgo();

    // Set up interval for updates
    const interval = setInterval(updateTimeAgo, updateInterval);

    return () => clearInterval(interval);
  }, [dateString, updateInterval]);

  return timeAgo;
};

/**
 * Component for displaying real-time timestamps
 */
export const TimeAgo = ({ date, className = "", updateInterval = 60000 }) => {
  const timeAgo = useTimeAgo(date, updateInterval);
  
  return (
    <span className={className} title={new Date(date).toLocaleString()}>
      {timeAgo}
    </span>
  );
};

