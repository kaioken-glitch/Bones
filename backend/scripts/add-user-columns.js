const Database = require('better-sqlite3');
const path = require('path');

// Database path
const dbPath = path.join(__dirname, '../data/scaffold.db');

console.log('🔧 Adding user relationship columns...');
console.log('Database path:', dbPath);

try {
    // Initialize database
    const db = new Database(dbPath);
    
    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    console.log('📋 Adding new columns to users table...');
    
    // Add columns to users table for better relationship tracking
    db.exec(`
        -- Add columns for tracking user relationships
        ALTER TABLE users ADD COLUMN joined_boards TEXT DEFAULT '[]';
        ALTER TABLE users ADD COLUMN user_comments TEXT DEFAULT '[]';
        ALTER TABLE users ADD COLUMN user_replies TEXT DEFAULT '[]';
        ALTER TABLE users ADD COLUMN saved_posts TEXT DEFAULT '[]';
        ALTER TABLE users ADD COLUMN liked_posts TEXT DEFAULT '[]';
    `);
    
    console.log('✅ Successfully added user relationship columns!');
    console.log('📊 New columns added:');
    console.log('   - joined_boards: JSON array of board IDs user has joined');
    console.log('   - user_comments: JSON array of comment IDs user has made');
    console.log('   - user_replies: JSON array of reply IDs user has made');
    console.log('   - saved_posts: JSON array of post IDs user has saved');
    console.log('   - liked_posts: JSON array of post IDs user has liked');
    
    db.close();
} catch (error) {
    console.error('❌ Error updating database schema:', error);
    process.exit(1);
}
