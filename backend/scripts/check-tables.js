const Database = require('better-sqlite3');
const path = require('path');

// Database path
const dbPath = path.join(__dirname, '../data/scaffold.db');

console.log('🔍 Checking existing tables...');

try {
    const db = new Database(dbPath);
    
    // Get all table names
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    
    console.log('📋 Existing tables:');
    tables.forEach(table => {
        console.log(`  - ${table.name}`);
    });
    
    db.close();
} catch (error) {
    console.error('❌ Error checking database:', error);
}
