const db = require('../config/database');

function migrateDatabase() {
    console.log('🔄 Running database migrations...');
    
    try {
        // Add new columns to posts table if they don't exist
        const tableInfo = db.prepare("PRAGMA table_info(posts)").all();
        const columnNames = tableInfo.map(col => col.name);
        
        if (!columnNames.includes('has_media')) {
            db.exec('ALTER TABLE posts ADD COLUMN has_media BOOLEAN DEFAULT FALSE');
            console.log('✅ Added has_media column');
        }
        
        if (!columnNames.includes('media_type')) {
            db.exec('ALTER TABLE posts ADD COLUMN media_type TEXT');
            console.log('✅ Added media_type column');
        }
        
        if (!columnNames.includes('media_url')) {
            db.exec('ALTER TABLE posts ADD COLUMN media_url TEXT');
            console.log('✅ Added media_url column');
        }
        
        if (!columnNames.includes('media_title')) {
            db.exec('ALTER TABLE posts ADD COLUMN media_title TEXT');
            console.log('✅ Added media_title column');
        }
        
        if (!columnNames.includes('reply_count')) {
            db.exec('ALTER TABLE posts ADD COLUMN reply_count INTEGER DEFAULT 0');
            console.log('✅ Added reply_count column');
        }
        
        console.log('✅ Database migration completed successfully!');
        
    } catch (error) {
        console.error('❌ Error migrating database:', error);
        throw error;
    }
}

// Run migration if this file is executed directly
if (require.main === module) {
    try {
        migrateDatabase();
        console.log('✨ Migration process finished');
        process.exit(0);
    } catch (error) {
        console.error('💥 Migration failed:', error);
        process.exit(1);
    }
}

module.exports = { migrateDatabase };
