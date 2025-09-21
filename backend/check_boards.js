const db = require('./src/config/database');

console.log('Boards in database:');
try {
    const boards = db.prepare('SELECT id, name, slug, description, category, member_count, post_count FROM boards ORDER BY name').all();
    console.log(boards);
} catch (err) {
    console.log('Error getting boards:', err.message);
}

console.log('\nBoard count by category:');
try {
    const categories = db.prepare('SELECT category, COUNT(*) as count FROM boards GROUP BY category').all();
    console.log(categories);
} catch (err) {
    console.log('Error getting categories:', err.message);
}
