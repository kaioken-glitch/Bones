const database = require('../config/database');

class Post {
    static async create(postData) {
        return new Promise((resolve, reject) => {
            const {
                board_id,
                user_id,
                title,
                content,
                author_name,
                is_anonymous = false,
                media_type,
                media_title,
                has_media,
                media_urls,
                media_url
            } = postData;

            // Generate anonymous user ID for anonymous posts
            let anonymous_user_id = null;
            if (is_anonymous || !user_id) {
                anonymous_user_id = `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            }

            // Only use an explicit expires_at if provided in postData
            let expires_at = postData.expires_at || null;

            // Debug logging
            console.log('Post.create called with:', {
                board_id: typeof board_id, board_id,
                user_id: typeof user_id, user_id,
                anonymous_user_id,
                title: typeof title, title,
                content: typeof content, content,
                author_name: typeof author_name, author_name,
                is_anonymous: typeof is_anonymous, is_anonymous,
                media_type: typeof media_type, media_type,
                media_title: typeof media_title, media_title,
                has_media: typeof has_media, has_media,
                media_urls: typeof media_urls, media_urls,
                media_url: typeof media_url, media_url,
                expires_at: typeof expires_at, expires_at
            });

            const sql = `
                INSERT INTO posts (
                    board_id, user_id, anonymous_user_id, title, content, author_name, 
                    is_anonymous, media_type, media_title, has_media, media_urls, media_url, expires_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            // Ensure media_urls is a JSON string
            let mediaUrlsToInsert = media_urls;
            if (Array.isArray(media_urls)) {
                mediaUrlsToInsert = JSON.stringify(media_urls);
            }

            try {
                const result = database.prepare(sql).run(
                    board_id, user_id, anonymous_user_id, title, content, author_name,
                    is_anonymous ? 1 : 0, // Convert boolean to integer for SQLite
                    media_type, media_title, has_media ? 1 : 0, mediaUrlsToInsert, media_url, expires_at
                );
                // Update board post count
                Post.updateBoardStats(board_id);
                resolve({ 
                    id: result.lastInsertRowid, 
                    ...postData, 
                    anonymous_user_id 
                });
            } catch (error) {
                console.error('SQLite error in Post.create:', error);
                console.error('Values being bound:', [
                    board_id, user_id, anonymous_user_id, title, content, author_name,
                    is_anonymous ? 1 : 0, media_type, media_title, has_media ? 1 : 0, mediaUrlsToInsert, media_url, expires_at
                ]);
                reject(error);
            }
        });
    }

    static async findById(id) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT p.*, 
                       b.name as board_name, 
                       b.slug as board_slug,
                       b.id as board_id,
                       COUNT(DISTINCT l.id) as likes,
                       (SELECT COUNT(*) FROM users u WHERE JSON_EXTRACT(u.saved_posts, '$') LIKE '%' || p.id || '%') as saves
                FROM posts p
                JOIN boards b ON p.board_id = b.id
                LEFT JOIN likes l ON p.id = l.post_id
                WHERE p.id = ?
                GROUP BY p.id
            `;

            const row = database.prepare(sql).get(id);
            resolve(row);
        });
    }

    static async findByBoard(boardId, options = {}) {
        return new Promise((resolve, reject) => {
            const { limit = 20, offset = 0, sort = 'created_at DESC' } = options;
            
            const sql = `
                SELECT p.*, 
                       b.name as board_name, 
                       b.slug as board_slug,
                       b.id as board_id,
                       COUNT(DISTINCT c.id) as comment_count,
                       COUNT(DISTINCT l.id) as likes,
                       (SELECT COUNT(*) FROM users u WHERE JSON_EXTRACT(u.saved_posts, '$') LIKE '%' || p.id || '%') as saves
                FROM posts p
                JOIN boards b ON p.board_id = b.id
                LEFT JOIN comments c ON p.id = c.post_id
                LEFT JOIN likes l ON p.id = l.post_id
                WHERE p.board_id = ?
                GROUP BY p.id
                ORDER BY ${sort}
                LIMIT ? OFFSET ?
            `;

            const rows = database.prepare(sql).all(boardId, limit, offset);
            resolve(rows);
        });
    }

    static async findAll(options = {}) {
        return new Promise((resolve, reject) => {
            const { limit = 20, offset = 0, sort = 'created_at DESC', trending = false } = options;
            
            let sql = `
                SELECT p.*, 
                       b.name as board_name, 
                       b.slug as board_slug,
                       b.id as board_id,
                       COUNT(DISTINCT c.id) as comment_count,
                       COUNT(DISTINCT l.id) as likes,
                       (SELECT COUNT(*) FROM users u WHERE JSON_EXTRACT(u.saved_posts, '$') LIKE '%' || p.id || '%') as saves
                FROM posts p
                JOIN boards b ON p.board_id = b.id
                LEFT JOIN comments c ON p.id = c.post_id
                LEFT JOIN likes l ON p.id = l.post_id
                WHERE 1=1
            `;

            if (trending) {
                sql += ` AND p.is_trending = 1`;
            }

            sql += `
                GROUP BY p.id
                ORDER BY ${sort}
                LIMIT ? OFFSET ?
            `;

            const rows = database.prepare(sql).all(limit, offset);
            resolve(rows);
        });
    }

    static async update(id, updateData) {
        return new Promise((resolve, reject) => {
            const fields = Object.keys(updateData);
            const values = Object.values(updateData);
            
            const setClause = fields.map(field => `${field} = ?`).join(', ');
            const sql = `UPDATE posts SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

            const result = database.prepare(sql).run(...values, id);
            if (result.changes === 0) {
                reject(new Error('Post not found'));
            } else {
                resolve({ id, ...updateData });
            }
        });
    }

    static async delete(id) {
        return new Promise((resolve, reject) => {
            const sql = 'DELETE FROM posts WHERE id = ?';

            const result = database.prepare(sql).run(id);
            if (result.changes === 0) {
                reject(new Error('Post not found'));
            } else {
                resolve({ message: 'Post deleted successfully' });
            }
        });
    }

    static async incrementViews(id) {
        try {
            const sql = 'UPDATE posts SET view_count = view_count + 1 WHERE id = ?';
            const result = database.prepare(sql).run(id);
            return { views_incremented: true, changes: result.changes };
        } catch (err) {
            console.error('Error incrementing views:', err);
            throw err;
        }
    }

    static async updateVotes(id, upvotes, downvotes) {
        return new Promise((resolve, reject) => {
            const sql = 'UPDATE posts SET upvotes = ?, downvotes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';

            const result = database.prepare(sql).run(upvotes, downvotes, id);
            if (result.changes === 0) {
                reject(new Error('Post not found'));
            } else {
                resolve({ 
                    id, 
                    upvotes, 
                    downvotes,
                    message: 'Votes updated successfully' 
                });
            }
        });
    }

    static updateBoardStats(boardId) {
        // Update board statistics (increment post count)
        try {
            const sql = `
                UPDATE boards 
                SET post_count = post_count + 1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `;

            const result = database.prepare(sql).run(boardId);
            return { board_stats_updated: true, changes: result.changes };
        } catch (err) {
            console.error('Error updating board stats:', err);
            throw err;
        }
    }

    static async getWithComments(id) {
        return new Promise(async (resolve, reject) => {
            try {
                console.log('🔍 Getting post with ID:', id);
                const post = await Post.findById(id);
                if (!post) {
                    console.log('❌ Post not found with ID:', id);
                    reject(new Error('Post not found'));
                    return;
                }
                console.log('✅ Post found:', post.title);

                try {
                    const Comment = require('./Comment');
                    console.log('🔍 Fetching comments for post:', id);
                    const comments = await Comment.findByPost(id);
                    console.log('✅ Comments fetched, count:', comments.length);
                    
                    console.log('🔍 Building comment tree...');
                    const commentTree = Comment.buildCommentTree(comments);
                    console.log('✅ Comment tree built');
                    
                    resolve({
                        ...post,
                        comments: commentTree
                    });
                } catch (commentError) {
                    console.warn('⚠️ Comment loading failed, returning post without comments:', commentError.message);
                    // Return post without comments if comment loading fails
                    resolve({
                        ...post,
                        comments: []
                    });
                }
            } catch (error) {
                console.error('❌ Error in getWithComments:', error);
                reject(error);
            }
        });
    }

    static async cleanupExpiredPosts() {
        return new Promise((resolve, reject) => {
            try {
                const sql = `
                    DELETE FROM posts 
                    WHERE expires_at IS NOT NULL 
                    AND expires_at <= datetime('now')
                `;
                
                const result = database.prepare(sql).run();
                console.log(`🧹 Cleaned up ${result.changes} expired posts`);
                resolve(result.changes);
            } catch (error) {
                console.error('❌ Error cleaning up expired posts:', error);
                reject(error);
            }
        });
    }

    static async getExpiringPosts(hoursUntilExpiry = 1) {
        return new Promise((resolve, reject) => {
            try {
                const sql = `
                    SELECT p.*, 
                           b.name as board_name,
                           (julianday(p.expires_at) - julianday('now')) * 24 as hours_remaining
                    FROM posts p
                    JOIN boards b ON p.board_id = b.id
                    WHERE p.expires_at IS NOT NULL 
                    AND p.expires_at > datetime('now')
                    AND p.expires_at <= datetime('now', '+${hoursUntilExpiry} hours')
                    ORDER BY p.expires_at ASC
                `;
                
                const rows = database.prepare(sql).all();
                resolve(rows);
            } catch (error) {
                console.error('❌ Error getting expiring posts:', error);
                reject(error);
            }
        });
    }
}

module.exports = Post;
