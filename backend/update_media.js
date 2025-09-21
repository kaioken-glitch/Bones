const database = require('./src/config/database.js');

const result = database.prepare(`
    UPDATE posts 
    SET has_media = 1 
    WHERE (media_type IS NOT NULL AND media_url IS NOT NULL AND media_url != '') 
    AND has_media = 0
`).run();

console.log('Updated', result.changes, 'additional posts with media');

// Show the updated posts
const posts = database.prepare(`
    SELECT title, media_type, has_media, media_url 
    FROM posts 
    WHERE media_type IS NOT NULL
`).all();

console.log('\nPosts with media:');
console.table(posts);
