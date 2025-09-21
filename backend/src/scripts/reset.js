const fs = require('fs');
const path = require('path');
const { seedDatabase } = require('./seed');

// Delete existing database
const dbPath = path.join(__dirname, '../../data/scaffold.db');

if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('🗑️  Deleted existing database');
}

// Reinitialize and seed
console.log('🔄 Reinitializing database...');

// Import database to trigger initialization
require('../config/database');

// Seed with fresh data
setTimeout(() => {
    try {
        seedDatabase();
        console.log('✨ Database reset and seeded successfully!');
        process.exit(0);
    } catch (error) {
        console.error('💥 Reset failed:', error);
        process.exit(1);
    }
}, 100);
