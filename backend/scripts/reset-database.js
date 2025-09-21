const Database = require('better-sqlite3');
const path = require('path');

// Database path
const dbPath = path.join(__dirname, '../data/scaffold.db');

console.log('🗃️ Resetting database...');
console.log('Database path:', dbPath);

try {
    // Initialize database
    const db = new Database(dbPath);
    
    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    console.log('📋 Clearing all data from tables...');
    
    // Clear all data from tables (in order to respect foreign keys)
    db.exec(`
        DELETE FROM votes;
        DELETE FROM user_boards;
        DELETE FROM comments;
        DELETE FROM posts;
        DELETE FROM boards;
        DELETE FROM users;
    `);
    
    // Reset auto-increment counters
    db.exec(`
        DELETE FROM sqlite_sequence WHERE name IN ('users', 'boards', 'posts', 'comments', 'user_boards', 'votes', 'tags');
    `);
    
    console.log('✅ Database successfully reset!');
    console.log('🎯 All tables are now empty and ready for organic user data.');
    
    db.close();
} catch (error) {
    console.error('❌ Error resetting database:', error);
    process.exit(1);
}
