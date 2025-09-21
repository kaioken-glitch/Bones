const Post = require('../models/Post');

class Scheduler {
    static start() {
        console.log('🕒 Starting scheduled tasks...');
        // Scheduler for expired/ephemeral posts is disabled by default.
        // Enable with environment variable ENABLE_EPHEMERAL=true or ENABLE_EXPIRED_CLEANUP=true
        if (process.env.ENABLE_EPHEMERAL === 'true' || process.env.ENABLE_EXPIRED_CLEANUP === 'true') {
            // Clean up expired posts every hour
            this.startExpiredPostsCleanup();

            // Log expiring posts every 30 minutes (for monitoring)
            this.startExpiringPostsMonitor();
        } else {
            console.log('ℹ️  Ephemeral post scheduler disabled (ENABLE_EPHEMERAL/ENABLE_EXPIRED_CLEANUP not set)');
        }
    }

    static startExpiredPostsCleanup() {
        // Run immediately on startup
        this.cleanupExpiredPosts();
        
        // Then run every hour
        setInterval(() => {
            this.cleanupExpiredPosts();
        }, 60 * 60 * 1000); // 1 hour in milliseconds
        
        console.log('✅ Expired posts cleanup job scheduled (every hour)');
    }

    static startExpiringPostsMonitor() {
        // Run every 30 minutes
        setInterval(() => {
            this.logExpiringPosts();
        }, 30 * 60 * 1000); // 30 minutes in milliseconds
        
        console.log('✅ Expiring posts monitor scheduled (every 30 minutes)');
    }

    static async cleanupExpiredPosts() {
        try {
            console.log('🧹 Running expired posts cleanup...');
            const deletedCount = await Post.cleanupExpiredPosts();
            
            if (deletedCount > 0) {
                console.log(`✅ Cleaned up ${deletedCount} expired posts`);
            } else {
                console.log('📝 No expired posts to clean up');
            }
        } catch (error) {
            console.error('❌ Error during expired posts cleanup:', error);
        }
    }

    static async logExpiringPosts() {
        try {
            const expiringIn1Hour = await Post.getExpiringPosts(1);
            const expiringIn6Hours = await Post.getExpiringPosts(6);
            
            if (expiringIn1Hour.length > 0) {
                console.log(`⏰ ${expiringIn1Hour.length} posts expiring within 1 hour`);
            }
            
            if (expiringIn6Hours.length > 0) {
                console.log(`⏰ ${expiringIn6Hours.length} posts expiring within 6 hours`);
                
                // Log details for posts expiring soon
                expiringIn1Hour.forEach(post => {
                    const hoursRemaining = Math.max(0, post.hours_remaining).toFixed(1);
                    console.log(`  📍 Post ${post.id} in /${post.board_name}/ expires in ${hoursRemaining}h`);
                });
            }
        } catch (error) {
            console.error('❌ Error monitoring expiring posts:', error);
        }
    }

    static stop() {
        // In a real app, you'd want to store interval IDs to clear them
        console.log('🛑 Stopping scheduled tasks...');
    }
}

module.exports = Scheduler;