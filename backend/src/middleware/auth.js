const User = require('../models/User');

// Simple session-based authentication - reliable and straightforward
const authenticateToken = async (req, res, next) => {
    try {
        console.log('🔐 Auth check - Session ID:', req.sessionID);
        console.log('🔐 Auth check - User ID in session:', req.session.userId);
        
        // Check if user is logged in via session
        if (!req.session.userId) {
            console.log('❌ No user ID in session');
            return res.status(401).json({ error: 'Please log in to continue' });
        }

        // Get user from database
        const user = await User.findById(req.session.userId);
        if (!user) {
            console.log('❌ User not found in database:', req.session.userId);
            // Clear invalid session
            req.session.destroy();
            return res.status(401).json({ error: 'User not found' });
        }

        console.log('✅ Authentication successful for user:', user.username);

        // Attach the full user object (sans password) so downstream handlers
        // receive normalized timestamps (created_at etc) and consistent fields.
        // We clone the user object to avoid accidental mutation of the cached object.
        const safeUser = { ...user };
        if (safeUser.password) delete safeUser.password;
        // Ensure boolean casting
        safeUser.is_anonymous = Boolean(safeUser.is_anonymous);

        req.user = safeUser;

        next();
    } catch (error) {
        console.error('Auth middleware error:', error);
        return res.status(500).json({ error: 'Authentication service error' });
    }
};

// Optional auth - allows both authenticated and anonymous access  
const optionalAuth = async (req, res, next) => {
    try {
        // If no session, continue as anonymous user
        if (!req.session.userId) {
            req.user = null;
            return next();
        }

        // Get user from database
        const user = await User.findById(req.session.userId);
        if (!user) {
            // Clear invalid session and continue as anonymous
            req.session.destroy();
            req.user = null;
            return next();
        }

        // Attach the full user object (sans password) for optional auth flows.
        const safeUser = { ...user };
        if (safeUser.password) delete safeUser.password;
        safeUser.is_anonymous = Boolean(safeUser.is_anonymous);
        req.user = safeUser;

        next();
    } catch (error) {
        console.error('Optional auth middleware error:', error);
        // Continue without authentication on error
        req.user = null;
        next();
    }
};

module.exports = { 
    authenticateToken, 
    optionalAuth
};