const db = require('./src/config/database');

console.log('Users in database:');
try {
    const users = db.prepare('SELECT id, username, email FROM users').all();
    console.log(users);
} catch (err) {
    console.log('Error getting users:', err.message);
}

console.log('\nPosts in database (first 5):');
try {
    const posts = db.prepare('SELECT id, title, board_id FROM posts LIMIT 5').all();
    console.log(posts);
} catch (err) {
    console.log('Error getting posts:', err.message);
}
