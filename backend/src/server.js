const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const path = require('path');
const fs = require('fs');
const { createServer } = require('http');
const { Server } = require('socket.io');

// Import database configuration and centralized runtime config
const db = require('./config/database');
const config = require('./config');
const { seedDatabase } = require('./scripts/seed');
const Scheduler = require('./utils/scheduler');
const { backupSqlite } = require('./utils/sqliteBackup');

// Import routes
const postsRoutes = require('./routes/posts');
const commentsRoutes = require('./routes/comments');
const boardsRoutes = require('./routes/boards');
const usersRoutes = require('./routes/users');
const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const searchRoutes = require('./routes/search');
const archiveRoutes = require('./routes/archives');

const app = express();
const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: config.ALLOWED_ORIGINS,
        credentials: true
    }
});
const PORT = config.PORT;

// Trust proxy (important for Render deployment)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS configuration - MUST be before session middleware
app.use(cors({
    origin: config.ALLOWED_ORIGINS,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    exposedHeaders: ['set-cookie']
}));

// Handle preflight requests
app.options('*', cors());

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 2000 : 100,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        // Skip rate limiting for health checks and session tests
        return req.path === '/health' || req.path === '/test-session';
    }
});

app.use(limiter);

// Body parsing middleware - MUST be before session middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session configuration - Fixed for Render deployment
// Align session storage directory with the database data directory to avoid split storage locations
const dbModule = require('./config/database');
const resolvedDbPath = config.DATABASE_PATH;
const sessionDir = require('path').dirname(resolvedDbPath);

// Ensure session directory exists (create if missing)
try {
    if (!fs.existsSync(sessionDir)) {
        fs.mkdirSync(sessionDir, { recursive: true });
        console.log('Created session directory:', sessionDir);
    }
} catch (err) {
    console.warn('Unable to create session directory:', sessionDir, err && err.message);
}

// Initialize session store (SQLite-backed if possible), otherwise fall back to in-memory store
let sessionStore;
try {
    sessionStore = new SQLiteStore({ 
        db: 'sessions.sqlite', 
        dir: sessionDir,
        table: 'sessions',
        ttl: 50 * 24 * 60 * 60 * 1000 // 50 days in milliseconds
    });
    console.log('✅ SQLite session store initialized at', sessionDir);
} catch (err) {
    console.error('❌ Failed to initialize SQLite session store at', sessionDir, err && err.message);
    console.warn('Falling back to in-memory session store (sessions will NOT persist across restarts)');
    sessionStore = new session.MemoryStore();
}

app.set('sessionStore', sessionStore);

app.use(session({
    secret: process.env.SESSION_SECRET || 'scaffold_session_secret_key_2025_very_long_and_secure',
    name: 'connect.sid', // Use default session name for better compatibility
    resave: false,
    saveUninitialized: false,
    rolling: false, // Don't refresh on every request to avoid session conflicts
    store: sessionStore,
    cookie: {
        secure: process.env.NODE_ENV === 'production', // Only secure in production (HTTPS)
        httpOnly: true,
        maxAge: 50 * 24 * 60 * 60 * 1000, // 50 days
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // 'none' for production cross-origin, 'lax' for development
        domain: undefined // Don't set domain - let browser handle it
    }
}));

// Serve static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Session debugging middleware - Enhanced
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`${timestamp} - ${req.method} ${req.path}`);
    
    // Enhanced session debugging
    if (req.path.includes('/api/auth') || req.path.includes('/test-session')) {
        console.log('🔍 Detailed Session Debug:', {
            sessionID: req.sessionID,
            hasSession: !!req.session,
            userId: req.session?.userId,
            username: req.session?.username,
            isAuthenticated: req.session?.isAuthenticated,
            cookies: req.headers.cookie,
            secure: req.secure,
            protocol: req.protocol,
            host: req.get('host'),
            origin: req.get('origin'),
            userAgent: req.get('user-agent')?.substring(0, 50) + '...'
        });
    }
    
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        session: {
            configured: !!req.sessionStore,
            hasSessionId: !!req.sessionID
        }
    });
});

// Enhanced session test endpoint
app.get('/test-session', (req, res) => {
    console.log('🧪 Test session endpoint hit');
    console.log('Session before:', req.session);
    
    // Test session creation
    if (!req.session.testValue) {
        req.session.testValue = 'Session is working!';
        req.session.testTime = new Date().toISOString();
        req.session.testCounter = 1;
        console.log('Session created:', req.session);
    } else {
        req.session.testCounter = (req.session.testCounter || 0) + 1;
        console.log('Session updated:', req.session);
    }
    
    // Force session save
    req.session.save((err) => {
        if (err) {
            console.error('Session save error:', err);
        } else {
            console.log('Session saved successfully');
        }
        
        res.json({
            success: true,
            message: 'Session test completed',
            sessionID: req.sessionID,
            session: {
                testValue: req.session.testValue,
                testTime: req.session.testTime,
                testCounter: req.session.testCounter
            },
            cookies: req.headers.cookie,
            environment: process.env.NODE_ENV || 'development',
            secure: req.secure,
            protocol: req.protocol
        });
    });
});

// Session clear endpoint for testing
app.post('/clear-session', (req, res) => {
    console.log('🧹 Clearing session for testing');
    req.session.destroy((err) => {
        if (err) {
            console.error('Session destroy error:', err);
            res.status(500).json({ success: false, error: 'Failed to clear session' });
        } else {
            res.clearCookie('scaffold.sid');
            res.json({ success: true, message: 'Session cleared' });
        }
    });
});

// One-time database reset endpoint (disabled in production by default)
app.post('/reset-database-clean-slate', (req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.ENABLE_RESET_ENDPOINT !== 'true') {
        console.warn('Attempted to call reset-database-clean-slate in production but endpoint is disabled');
        return res.status(403).json({ success: false, error: 'Reset endpoint is disabled in production' });
    }
    try {
        console.log('🧹 Clearing all mock data from database...');
        
        // Clear all mock data in correct order
        db.exec('DELETE FROM post_comments');
        db.exec('DELETE FROM user_boards');
        db.exec('DELETE FROM posts');
        db.exec('DELETE FROM users'); 
        // Keep boards but clear them too and recreate with clean data
        db.exec('DELETE FROM boards');
        db.exec('DELETE FROM sqlite_sequence');
        
        // Create clean boards only (no mock users/posts/comments)
        const boards = [
            {name: 'Technology', slug: 'tech', description: 'Technology & Programming discussions', category: 'Technology'},
            {name: 'Gaming', slug: 'gaming', description: 'Video games, reviews, and gaming culture', category: 'Entertainment'},
            {name: 'Art & Creative', slug: 'art', description: 'Visual arts, digital art, and creative inspiration', category: 'Creative'},
            {name: 'Health & Fitness', slug: 'fitness', description: 'Workout routines, nutrition advice, and wellness tips', category: 'Lifestyle'},
            {name: 'Life Advice & Stories', slug: 'life', description: 'Personal experiences, life advice, and meaningful discussions', category: 'Lifestyle'},
            {name: 'Horror & Scary Stories', slug: 'horror', description: 'Horror stories, creepy experiences, and supernatural discussions', category: 'Entertainment'},
            {name: 'Science', slug: 'science', description: 'Scientific discoveries, research, and STEM discussions', category: 'Science'},
            {name: 'General Discussion', slug: 'general', description: 'General discussion and random topics', category: 'General'}
        ];
        
        const insertBoard = db.prepare(`
            INSERT INTO boards (name, slug, description, category, creator_id, is_nsfw, is_private)
            VALUES (?, ?, ?, ?, NULL, 0, 0)
        `);
        
        for (const board of boards) {
            insertBoard.run(board.name, board.slug, board.description, board.category);
        }
        
    console.log('✅ Database cleaned! Only boards remain, all mock data removed');
        
        res.json({
            success: true,
            message: 'Database reset to clean slate - only boards remain, all mock users/posts/comments removed',
            boardsCreated: boards.length
        });
    } catch (error) {
        console.error('Database reset error:', error);
        res.status(500).json({
            success: false,
            error: 'Database reset failed: ' + error.message
        });
    }
});

// Admin reseed endpoint - safer, backs up DB then runs the full seed script.
app.post('/api/admin/reseed', async (req, res) => {
    // Gate: only allowed when explicitly enabled
    if (process.env.ENABLE_RESET_ENDPOINT !== 'true') {
        console.warn('Admin reseed attempted but ENABLE_RESET_ENDPOINT is not true');
        return res.status(403).json({ success: false, error: 'Admin reseed is disabled' });
    }

    const adminKey = process.env.ADMIN_RESEED_KEY || '';
    const provided = (req.get('x-admin-key') || req.body?.admin_key || '');
    if (!adminKey || provided !== adminKey) {
        console.warn('Invalid or missing admin key for reseed');
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    try {
        console.log('🔒 Authorized admin reseed requested');

        // Backup current DB file
        const dbPath = require('./config').DATABASE_PATH;
        try {
            const backup = backupSqlite(dbPath);
            console.log('Database backup created at:', backup);
        } catch (bkErr) {
            console.warn('Failed to create backup before reseed:', bkErr && bkErr.message);
        }

        // Clear data safely
        try {
            console.log('🧹 Clearing data tables...');
            db.exec('PRAGMA foreign_keys = OFF');
            // Delete in an order that avoids FK constraint issues
            db.exec('DELETE FROM comments');
            db.exec('DELETE FROM votes');
            db.exec('DELETE FROM likes');
            db.exec('DELETE FROM posts');
            db.exec('DELETE FROM user_boards');
            db.exec('DELETE FROM users');
            db.exec('DELETE FROM boards');
            db.exec("DELETE FROM sqlite_sequence");
            db.exec('PRAGMA foreign_keys = ON');
            console.log('🧹 Data cleared');
        } catch (clearErr) {
            console.error('Failed to clear DB before reseed:', clearErr);
            return res.status(500).json({ success: false, error: 'Failed to clear DB: ' + clearErr.message });
        }

        // Run full seed
        try {
            console.log('🌱 Running seedDatabase()...');
            await seedDatabase();
            console.log('🌱 Reseed completed successfully');
            return res.json({ success: true, message: 'Reseed completed' });
        } catch (seedErr) {
            console.error('Seed failed during reseed:', seedErr);
            return res.status(500).json({ success: false, error: 'Seed failed: ' + seedErr.message });
        }
    } catch (err) {
        console.error('Unexpected error in admin reseed:', err);
        res.status(500).json({ success: false, error: 'Unexpected error: ' + err.message });
    }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/boards', boardsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/archives', archiveRoutes);

// Platform stats endpoint
app.get('/api/stats', async (req, res) => {
    try {
        const db = require('./config/database');
        
        // Get total posts count
        const postsStmt = db.prepare('SELECT COUNT(*) as count FROM posts');
        const postsCount = postsStmt.get().count;
        
        // Get posts created today
        const todayStmt = db.prepare(`
            SELECT COUNT(*) as count 
            FROM posts 
            WHERE date(created_at) = date('now')
        `);
        const todayCount = todayStmt.get().count;
        
        // Get anonymous posts percentage
        const anonStmt = db.prepare(`
            SELECT 
                COUNT(*) as total,
                COUNT(CASE WHEN is_anonymous = 1 THEN 1 END) as anonymous
            FROM posts
        `);
        const anonData = anonStmt.get();
        const anonPercentage = anonData.total > 0 ? Math.round((anonData.anonymous / anonData.total) * 100) : 0;
        
        // Get active users (users with posts/comments in last 24h)
        const activeStmt = db.prepare(`
            SELECT COUNT(DISTINCT user_id) as count 
            FROM (
                SELECT user_id FROM posts WHERE created_at >= datetime('now', '-24 hours')
                UNION
                SELECT user_id FROM comments WHERE created_at >= datetime('now', '-24 hours')
            )
        `);
        const activeCount = activeStmt.get().count;
        
        res.json({
            activeUsers: activeCount,
            postsToday: todayCount,
            anonymousPercentage: anonPercentage,
            totalPosts: postsCount
        });
    } catch (error) {
        console.error('Error fetching platform stats:', error);
        res.status(500).json({ error: 'Failed to fetch platform stats' });
    }
});

// Version endpoint - helpful for verifying deployed code
app.get('/api/version', (req, res) => {
    try {
        const pkg = require('../package.json');
        const version = pkg.version || null;

        // Prefer an explicitly provided REVISION or ADMIN_RESEED_KEY for deploy metadata
        const revision = process.env.REVISION || process.env.GIT_COMMIT || null;

        // Best-effort: try to read .git/HEAD if available (may not exist in some deploys)
        let gitHead = null;
        try {
            const gitHeadPath = require('path').join(__dirname, '../../.git/HEAD');
            if (fs.existsSync(gitHeadPath)) {
                const head = fs.readFileSync(gitHeadPath, 'utf8').trim();
                gitHead = head;
            }
        } catch (e) {
            // ignore
        }

        res.json({
            success: true,
            version,
            revision,
            gitHead
        });
    } catch (err) {
        console.error('Error reading version info:', err);
        res.status(500).json({ success: false, error: 'Failed to read version info' });
    }
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({ 
        message: 'Scaffold API Server',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        endpoints: {
            auth: '/api/auth',
            posts: '/api/posts',
            comments: '/api/comments',
            boards: '/api/boards',
            users: '/api/users',
            upload: '/api/upload',
            search: '/api/search',
            health: '/health',
            testSession: '/test-session'
        },
        session: {
            configured: true,
            store: 'SQLite',
            cookieSecure: process.env.NODE_ENV === 'production'
        }
    });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({ 
        error: 'API endpoint not found',
        message: `Cannot ${req.method} ${req.originalUrl}`,
        availableEndpoints: [
            '/api/auth',
            '/api/posts', 
            '/api/comments',
            '/api/boards',
            '/api/users',
            '/api/upload',
            '/api/search'
        ]
    });
});

// Global 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ 
        error: 'Route not found',
        message: `Cannot ${req.method} ${req.originalUrl}`,
        suggestion: 'Check if you meant to access an /api/* endpoint'
    });
});

// Global error handler - Fixed duplicate
app.use((err, req, res, next) => {
    console.error('Global error handler:', {
        error: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        sessionID: req.sessionID
    });
    
    // Handle specific error types
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ 
            success: false,
            error: 'Invalid JSON in request body' 
        });
    }
    
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ 
            success: false,
            error: 'Request entity too large' 
        });
    }

    // Session-related errors
    if (err.message && err.message.includes('session')) {
        return res.status(500).json({
            success: false,
            error: 'Session error occurred',
            message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
        });
    }
    
    // Default error response
    res.status(err.status || 500).json({
        success: false,
        error: process.env.NODE_ENV === 'production' 
            ? 'Internal server error' 
            : err.message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
});

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('🔌 Client connected:', socket.id);
    
    // Join user-specific room for personalized updates
    socket.on('join-user', (userId) => {
        if (userId) {
            socket.join(`user:${userId}`);
            console.log(`📱 User ${userId} joined personal room`);
        }
    });
    
    // Join post-specific room for post interactions
    socket.on('join-post', (postId) => {
        if (postId) {
            socket.join(`post:${postId}`);
            console.log(`📄 Socket ${socket.id} joined post ${postId} room`);
        }
    });
    
    // Leave post room
    socket.on('leave-post', (postId) => {
        if (postId) {
            socket.leave(`post:${postId}`);
            console.log(`📄 Socket ${socket.id} left post ${postId} room`);
        }
    });
    
    // Handle vote events
    socket.on('vote-post', (data) => {
        console.log('🔌 Received vote-post event:', data);
        // Broadcast to ALL clients viewing this post (including sender)
        io.to(`post:${data.postId}`).emit('post-vote-update', {
            postId: data.postId,
            upvotes: data.upvotes,
            downvotes: data.downvotes,
            userVote: data.userVote,
            votedBy: data.userId
        });
        console.log('🔌 Broadcasted vote update to post room:', `post:${data.postId}`);
    });
    
    // Handle like events
    socket.on('like-post', (data) => {
        io.to(`post:${data.postId}`).emit('post-like-update', {
            postId: data.postId,
            likes: data.likes,
            isLiked: data.isLiked,
            likedBy: data.userId
        });
    });
    
    // Handle save events
    socket.on('save-post', (data) => {
        // Notify all the user's sessions (including current one)
        io.to(`user:${data.userId}`).emit('post-save-update', {
            postId: data.postId,
            isSaved: data.isSaved
        });
    });
    
    // Handle share events
    socket.on('share-post', (data) => {
        io.to(`post:${data.postId}`).emit('post-share-update', {
            postId: data.postId,
            shares: data.shares,
            sharedBy: data.userId
        });
    });
    
    // Handle comment events
    socket.on('new-comment', (data) => {
        io.to(`post:${data.postId}`).emit('comment-added', {
            postId: data.postId,
            comment: data.comment,
            commentsCount: data.commentsCount
        });
    });
    
    socket.on('update-comment', (data) => {
        io.to(`post:${data.postId}`).emit('comment-updated', {
            postId: data.postId,
            commentId: data.commentId,
            comment: data.comment
        });
    });
    
    socket.on('delete-comment', (data) => {
        io.to(`post:${data.postId}`).emit('comment-deleted', {
            postId: data.postId,
            commentId: data.commentId,
            commentsCount: data.commentsCount
        });
    });
    
    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected:', socket.id);
    });
});

// Make io available to routes
app.set('io', io);

// Start server
server.listen(PORT, async () => {
    console.log(`🚀 Scaffold API Server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🧪 Session test: http://localhost:${PORT}/test-session`);
    console.log(`📡 API endpoints: http://localhost:${PORT}/api`);
    console.log(`🗄️  Database: SQLite3 initialized`);
    console.log(`🍪 Sessions: SQLite store configured`);
    console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
    // Log resolved database path for diagnostics
    try {
        const resolvedDbPath = process.env.DATABASE_PATH || (process.env.NODE_ENV === 'production' ? '/opt/render/project/data/scaffold.db' : require('path').join(__dirname, '../../data/scaffold.db'));
        console.log('🗂️  Resolved DB path at startup:', resolvedDbPath);
    } catch (err) {
        console.warn('Unable to resolve DB path at startup:', err && err.message);
    }
    
    // Start scheduled tasks
    Scheduler.start();
    
    // Seed database in production only when explicitly allowed.
    // This prevents accidental reseeding of an existing production DB which can look like "different data".
    if (process.env.NODE_ENV === 'production') {
        if (!process.env.DATABASE_PATH) {
            console.warn('⚠️  NODE_ENV=production but DATABASE_PATH is not set. This may indicate an ephemeral filesystem. Set DATABASE_PATH to a persistent mount to avoid data loss.');
        }

        if (process.env.ENABLE_PROD_SEED === 'true') {
            try {
                console.log('⚠️  ENABLE_PROD_SEED=true - running production seed (explicit opt-in)');
                await seedDatabase();
                console.log('✅ Production database seeded successfully (opt-in)');
            } catch (error) {
                console.error('❌ Error seeding production database:', error);
            }
        } else {
            console.log('ℹ️  Production seeding skipped. Set ENABLE_PROD_SEED=true to opt-in to initial seeding.');
        }

        // Run an initial backup if configured
        try {
            const dbPath = process.env.DATABASE_PATH || '/opt/render/project/data/scaffold.db';
            if (process.env.ENABLE_SQLITE_BACKUP === 'true') {
                backupSqlite(dbPath);
            }
        } catch (err) {
            console.warn('Initial DB backup failed:', err && err.message);
        }
    }

    // Schedule hourly backup in production if enabled
    if (process.env.NODE_ENV === 'production' && process.env.ENABLE_SQLITE_BACKUP === 'true') {
        const dbPath = process.env.DATABASE_PATH || '/opt/render/project/data/scaffold.db';
        // Hourly backup
        setInterval(() => {
            try {
                backupSqlite(dbPath);
            } catch (err) {
                console.error('Scheduled DB backup failed:', err && err.message);
            }
        }, 1000 * 60 * 60);
        console.log('🔁 Scheduled hourly SQLite backups (enabled)');
    }
});

// Enhanced server error handling
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.log(`❌ Port ${PORT} is already in use`);
        console.log('🔍 Trying alternative port...');
        
        // Try port 3002
        const altPort = 3002;
        const altServer = app.listen(altPort, () => {
            console.log(`🚀 Scaffold Backend Server running on alternative port ${altPort}`);
            console.log(`🔗 API available at http://localhost:${altPort}/api`);
            console.log(`🏥 Health check: http://localhost:${altPort}/health`);
            console.log(`🧪 Session test: http://localhost:${altPort}/test-session`);
            console.log('⚠️  Remember to update your frontend API_BASE_URL if needed');
        });
        
        altServer.on('error', (altErr) => {
            if (altErr.code === 'EADDRINUSE') {
                console.log(`❌ Port ${altPort} is also in use`);
                console.log('🛠️  Please manually kill processes using these ports:');
                console.log('   For Windows: netstat -ano | findstr :3001 && netstat -ano | findstr :3002');
                console.log('   For macOS/Linux: lsof -ti:3001 && lsof -ti:3002');
                console.log('   Then: taskkill /F /PID <PID> (Windows) or kill -9 <PID> (macOS/Linux)');
                process.exit(1);
            } else {
                console.error('❌ Alternative server error:', altErr);
                process.exit(1);
            }
        });
    } else {
        console.error('❌ Server error:', err);
        process.exit(1);
    }
});

// Graceful shutdown
const gracefulShutdown = (signal) => {
    console.log(`${signal} signal received: closing HTTP server`);
    server.close(() => {
        console.log('HTTP server closed');
        
        // Close session store
        if (app.get('sessionStore')) {
            app.get('sessionStore').close(() => {
                console.log('Session store closed');
            });
        }
        
        // Close database connection
        if (db && db.close) {
            db.close((err) => {
                if (err) {
                    console.error('Error closing database:', err);
                } else {
                    console.log('Database connection closed');
                }
                process.exit(0);
            });
        } else {
            process.exit(0);
        }
    });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

module.exports = app;