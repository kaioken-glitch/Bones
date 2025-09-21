const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const config = require('./index');

// Use centralized config for db path so FORCE_LOCAL_CONFIG can control behavior
const dbPath = config.DATABASE_PATH;

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
    try {
        fs.mkdirSync(dataDir, { recursive: true });
    } catch (err) {
        console.error('Failed to create data directory for database:', dataDir, err);
    }
}

// Initialize SQLite database with robust error handling.
let db;
try {
    db = new Database(dbPath);
} catch (openErr) {
    console.error('❌ Failed to open SQLite database file:', dbPath);
    console.error('Error:', openErr && openErr.message);
    // Provide guidance for common causes
    console.error('Hint: Ensure the directory exists and the process has permission to write to it.');
    if (!process.env.DATABASE_PATH && process.env.NODE_ENV === 'production') {
        console.error('⚠️  NODE_ENV=production but DATABASE_PATH was not set. This often means the runtime filesystem is ephemeral.');
        console.error('Set the environment variable DATABASE_PATH to a persistent path (mounted volume) to avoid data loss.');
    }

    // Fallback: open an in-memory database so the server can start for debugging.
    try {
        console.warn('⚠️  Falling back to in-memory SQLite database for diagnostics. Data will NOT be persisted.');
        db = new Database(':memory:');
    } catch (memErr) {
        console.error('❌ Failed to open fallback in-memory SQLite database:', memErr && memErr.message);
        throw openErr; // rethrow original error to fail fast
    }
}

// Enable WAL journal mode for better concurrency and durability, and tune sync
try {
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
} catch (err) {
    console.warn('Unable to set PRAGMA on SQLite DB:', err && err.message);
}

    // Log DB path and size for diagnostics
    try {
        const stats = fs.existsSync(dbPath) ? fs.statSync(dbPath) : null;
        console.log('Using SQLite DB path:', dbPath);
        if (stats) {
            console.log('SQLite DB file size:', `${(stats.size / 1024).toFixed(2)} KB`);
        } else {
            console.log('SQLite DB file does not yet exist; it will be created at runtime.');
        }
    } catch (err) {
        console.error('Error reading DB file stats:', err);
    }

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Add missing columns to existing users table if they don't exist
try {
    db.exec(`
        ALTER TABLE users ADD COLUMN saved_posts TEXT DEFAULT '[]';
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE users ADD COLUMN liked_posts TEXT DEFAULT '[]';
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE users ADD COLUMN joined_boards TEXT DEFAULT '[]';
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE users ADD COLUMN user_comments TEXT DEFAULT '[]';
    `);
} catch (error) {
    // Column already exists
}


// Ensure media_urls column exists for multi-media support
try {
    db.exec(`
        ALTER TABLE posts ADD COLUMN media_urls TEXT;
    `);
} catch (error) {
    // Column already exists
}

// Legacy: media_url/media_type columns exist, but will be deprecated in favor of media_urls array.
try {
    db.exec(`
        ALTER TABLE posts ADD COLUMN shares INTEGER DEFAULT 0;
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE posts ADD COLUMN likes INTEGER DEFAULT 0;
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE users ADD COLUMN user_replies TEXT DEFAULT '[]';
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE users ADD COLUMN points INTEGER DEFAULT 0;
    `);
} catch (error) {
    // Column already exists
}

// Add missing columns to posts table
try {
    db.exec(`
        ALTER TABLE posts ADD COLUMN comment_count INTEGER DEFAULT 0;
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE posts ADD COLUMN anonymous_user_id TEXT;
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE posts ADD COLUMN expires_at DATETIME;
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE votes ADD COLUMN anonymous_user_id TEXT;
    `);
} catch (error) {
    // Column already exists
}

try {
    db.exec(`
        ALTER TABLE comments ADD COLUMN anonymous_user_id TEXT;
    `);
} catch (error) {
    // Column already exists
}

// Add missing columns to comments table
try {
    db.exec(`
        ALTER TABLE comments ADD COLUMN reply_count INTEGER DEFAULT 0;
    `);
} catch (error) {
    // Column already exists
}

// Create tables
db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        is_anonymous BOOLEAN DEFAULT FALSE,
        bio TEXT DEFAULT '',
        avatar_url TEXT,
        saved_posts TEXT DEFAULT '[]',
        liked_posts TEXT DEFAULT '[]',
        joined_boards TEXT DEFAULT '[]',
        user_comments TEXT DEFAULT '[]',
        user_replies TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Boards table (communities)
    CREATE TABLE IF NOT EXISTS boards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT DEFAULT '',
        category TEXT DEFAULT 'General',
        creator_id INTEGER,
        is_nsfw BOOLEAN DEFAULT FALSE,
        is_private BOOLEAN DEFAULT FALSE,
        member_count INTEGER DEFAULT 0,
        post_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- Posts table
    CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        type TEXT DEFAULT 'text',
        slug TEXT UNIQUE,
        board_id INTEGER NOT NULL,
        user_id INTEGER,
        anonymous_user_id TEXT,
        author_name TEXT,
        is_anonymous BOOLEAN DEFAULT FALSE,
        media_urls TEXT,
        has_media BOOLEAN DEFAULT FALSE,
        media_type TEXT,
        media_url TEXT,
        media_title TEXT,
        tags TEXT DEFAULT '',
        upvotes INTEGER DEFAULT 0,
        downvotes INTEGER DEFAULT 0,
        reply_count INTEGER DEFAULT 0,
        comment_count INTEGER DEFAULT 0,
        is_pinned BOOLEAN DEFAULT FALSE,
        is_locked BOOLEAN DEFAULT FALSE,
        expires_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    -- Comments table
    CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL,
        user_id INTEGER,
        anonymous_user_id TEXT,
        parent_id INTEGER,
        content TEXT NOT NULL,
        author_name TEXT,
        is_anonymous BOOLEAN DEFAULT FALSE,
        upvotes INTEGER DEFAULT 0,
        downvotes INTEGER DEFAULT 0,
        reply_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
    );

    -- Tags table
    CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        usage_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Votes table (for tracking user votes)
    CREATE TABLE IF NOT EXISTS votes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        anonymous_user_id TEXT,
        post_id INTEGER,
        comment_id INTEGER,
        vote_type INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
        FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
        CHECK (
            (user_id IS NOT NULL OR anonymous_user_id IS NOT NULL) AND
            (post_id IS NOT NULL AND comment_id IS NULL) OR 
            (post_id IS NULL AND comment_id IS NOT NULL)
        )
    );

    -- User-Board relationship table (for membership)
    CREATE TABLE IF NOT EXISTS user_boards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        board_id INTEGER NOT NULL,
        is_moderator BOOLEAN DEFAULT FALSE,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
        UNIQUE(user_id, board_id)
    );

    -- Likes table (for tracking post likes)
    CREATE TABLE IF NOT EXISTS likes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        post_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
        UNIQUE(user_id, post_id)
    );

    -- User Archives table (for saving interesting posts)
    CREATE TABLE IF NOT EXISTS user_archives (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        post_id INTEGER NOT NULL,
        post_snapshot TEXT NOT NULL, -- JSON snapshot of the post data
        archived_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        notes TEXT, -- Optional user notes about why they archived it
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE SET NULL,
        UNIQUE(user_id, post_id)
    );
`);

// Create indexes for better performance
db.exec(`
    CREATE INDEX IF NOT EXISTS idx_posts_board_id ON posts(board_id);
    CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at);
    CREATE INDEX IF NOT EXISTS idx_posts_expires_at ON posts(expires_at);
    CREATE INDEX IF NOT EXISTS idx_posts_upvotes ON posts(upvotes);
    CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
    CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
    CREATE INDEX IF NOT EXISTS idx_votes_user_post ON votes(user_id, post_id);
    CREATE INDEX IF NOT EXISTS idx_votes_user_comment ON votes(user_id, comment_id);
    CREATE INDEX IF NOT EXISTS idx_user_boards_user_id ON user_boards(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_boards_board_id ON user_boards(board_id);
    CREATE INDEX IF NOT EXISTS idx_user_archives_user_id ON user_archives(user_id);
    CREATE INDEX IF NOT EXISTS idx_boards_slug ON boards(slug);
    CREATE INDEX IF NOT EXISTS idx_boards_category ON boards(category);
    CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id);
    CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id);
`);

console.log('✅ Database initialized successfully');

module.exports = db;
