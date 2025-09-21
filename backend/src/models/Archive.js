const database = require('../config/database');

class Archive {
    static async create(archiveData) {
        return new Promise((resolve, reject) => {
            const { user_id, post_id, post_snapshot, notes = null } = archiveData;

            const sql = `
                INSERT INTO user_archives (user_id, post_id, post_snapshot, notes)
                VALUES (?, ?, ?, ?)
            `;

            try {
                const result = database.prepare(sql).run(
                    user_id, post_id, JSON.stringify(post_snapshot), notes
                );
                
                resolve({ 
                    id: result.lastInsertRowid, 
                    ...archiveData 
                });
            } catch (error) {
                console.error('Error creating archive:', error);
                reject(error);
            }
        });
    }

    static async findByUserId(userId, options = {}) {
        return new Promise((resolve, reject) => {
            const { limit = 20, offset = 0 } = options;
            
            const sql = `
                SELECT a.*, 
                       p.title as current_title,
                       p.content as current_content,
                       p.created_at as post_created_at,
                       CASE 
                           WHEN p.id IS NULL THEN 1 
                           ELSE 0 
                       END as is_deleted
                FROM user_archives a
                LEFT JOIN posts p ON a.post_id = p.id
                WHERE a.user_id = ?
                ORDER BY a.archived_at DESC
                LIMIT ? OFFSET ?
            `;

            try {
                const rows = database.prepare(sql).all(userId, limit, offset);
                
                // Parse the post_snapshot JSON for each row
                const archives = rows.map(row => ({
                    ...row,
                    post_snapshot: JSON.parse(row.post_snapshot)
                }));
                
                resolve(archives);
            } catch (error) {
                console.error('Error fetching user archives:', error);
                reject(error);
            }
        });
    }

    static async findById(id) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT a.*, 
                       p.title as current_title,
                       p.content as current_content
                FROM user_archives a
                LEFT JOIN posts p ON a.post_id = p.id
                WHERE a.id = ?
            `;

            try {
                const row = database.prepare(sql).get(id);
                if (row) {
                    row.post_snapshot = JSON.parse(row.post_snapshot);
                }
                resolve(row);
            } catch (error) {
                console.error('Error fetching archive by ID:', error);
                reject(error);
            }
        });
    }

    static async deleteByUserAndPost(userId, postId) {
        return new Promise((resolve, reject) => {
            const sql = `
                DELETE FROM user_archives 
                WHERE user_id = ? AND post_id = ?
            `;

            try {
                const result = database.prepare(sql).run(userId, postId);
                resolve(result.changes > 0);
            } catch (error) {
                console.error('Error deleting archive:', error);
                reject(error);
            }
        });
    }

    static async isArchived(userId, postId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT COUNT(*) as count 
                FROM user_archives 
                WHERE user_id = ? AND post_id = ?
            `;

            try {
                const row = database.prepare(sql).get(userId, postId);
                resolve(row.count > 0);
            } catch (error) {
                console.error('Error checking if archived:', error);
                reject(error);
            }
        });
    }

    static async getArchiveCount(userId) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT COUNT(*) as count 
                FROM user_archives 
                WHERE user_id = ?
            `;

            try {
                const row = database.prepare(sql).get(userId);
                resolve(row.count);
            } catch (error) {
                console.error('Error getting archive count:', error);
                reject(error);
            }
        });
    }
}

module.exports = Archive;