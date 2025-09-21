const db = require('./src/config/database');

console.log('Tables:', db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all());

// Check if votes table has the right structure
console.log('\nVotes table structure:');
try {
    const votesInfo = db.prepare('PRAGMA table_info(votes)').all();
    console.log(votesInfo);
} catch (err) {
    console.log('Votes table does not exist or error:', err.message);
}

// Check if there are any existing votes
try {
    const voteCount = db.prepare('SELECT COUNT(*) as count FROM votes').get();
    console.log('\nExisting votes count:', voteCount.count);
} catch (err) {
    console.log('Error counting votes:', err.message);
}
