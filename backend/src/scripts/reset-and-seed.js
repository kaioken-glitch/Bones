const db = require('../config/database');
const { seedDatabase } = require('./seed');

function resetAndSeed() {
    console.log('🔄 Resetting database...');
    
    try {
        // Clear all data
        db.exec(`
            DELETE FROM votes;
            DELETE FROM user_boards;
            DELETE FROM comments;
            DELETE FROM posts;
            DELETE FROM boards;
            DELETE FROM users;
            DELETE FROM tags;
        `);
        
        console.log('✅ Database cleared');
        
        // Re-seed the database
        seedDatabase();
        
        console.log('🎉 Database reset and seeded successfully!');
        
    } catch (error) {
        console.error('❌ Error resetting database:', error);
        throw error;
    }
}

// Run reset and seed if this file is executed directly
if (require.main === module) {
    try {
        resetAndSeed();
        console.log('✨ Reset and seeding process finished');
        process.exit(0);
    } catch (error) {
        console.error('💥 Reset and seeding failed:', error);
        process.exit(1);
    }
}

module.exports = { resetAndSeed };
