const db = require('../config/database');

function clearDatabase() {
    console.log('🧹 Clearing database tables...');
    
    try {
        // Disable foreign key constraints temporarily
        db.pragma('foreign_keys = OFF');
        
        // Clear all tables
        db.exec(`
            DELETE FROM votes;
            DELETE FROM user_boards;
            DELETE FROM comments;
            DELETE FROM posts;
            DELETE FROM tags;
            DELETE FROM boards;
            DELETE FROM users;
        `);
        
        // Reset autoincrement counters
        db.exec(`
            DELETE FROM sqlite_sequence WHERE name IN ('users', 'boards', 'posts', 'comments', 'tags', 'votes', 'user_boards');
        `);
        
        // Re-enable foreign key constraints
        db.pragma('foreign_keys = ON');
        
        console.log('✅ Database tables cleared successfully');
        
    } catch (error) {
        console.error('❌ Error clearing database:', error);
        throw error;
    }
}

// Run clearing if this file is executed directly
if (require.main === module) {
    try {
        clearDatabase();
        console.log('✨ Database clearing completed');
        process.exit(0);
    } catch (error) {
        console.error('💥 Clearing failed:', error);
        process.exit(1);
    }
}

module.exports = { clearDatabase };
