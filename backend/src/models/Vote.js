const database = require('../config/database');

class Vote {
    static async recordVote(userId, postId, commentId, voteType, anonymousUserId = null) {
        try {
            // First, check if user has already voted on this item
            const existingVote = await this.getUserVote(userId, postId, commentId, anonymousUserId);
            
            if (existingVote) {
                if (existingVote.vote_type === voteType) {
                    // Same vote - remove it (toggle off)
                    await this.removeVote(userId, postId, commentId, anonymousUserId);
                    return { action: 'removed', previousVote: voteType };
                } else {
                    // Different vote - update it
                    await this.updateVote(userId, postId, commentId, voteType, anonymousUserId);
                    return { action: 'updated', previousVote: existingVote.vote_type, newVote: voteType };
                }
            } else {
                // New vote
                await this.createVote(userId, postId, commentId, voteType, anonymousUserId);
                return { action: 'created', newVote: voteType };
            }
        } catch (err) {
            console.error('Error recording vote:', err);
            throw err;
        }
    }

    static async getUserVote(userId = null, postId = null, commentId = null, anonymousUserId = null) {
        try {
            let sql, params;
            
            if (postId) {
                if (userId) {
                    sql = 'SELECT * FROM votes WHERE user_id = ? AND post_id = ?';
                    params = [userId, postId];
                } else if (anonymousUserId) {
                    sql = 'SELECT * FROM votes WHERE anonymous_user_id = ? AND post_id = ?';
                    params = [anonymousUserId, postId];
                } else {
                    return null; // No user identification provided
                }
            } else if (commentId) {
                if (userId) {
                    sql = 'SELECT * FROM votes WHERE user_id = ? AND comment_id = ?';
                    params = [userId, commentId];
                } else if (anonymousUserId) {
                    sql = 'SELECT * FROM votes WHERE anonymous_user_id = ? AND comment_id = ?';
                    params = [anonymousUserId, commentId];
                } else {
                    return null; // No user identification provided
                }
            } else {
                throw new Error('Either postId or commentId must be provided');
            }

            return database.prepare(sql).get(...params);
        } catch (err) {
            console.error('Error getting user vote:', err);
            throw err;
        }
    }

    static async createVote(userId, postId, commentId, voteType, anonymousUserId = null) {
        try {
            const sql = `
                INSERT INTO votes (user_id, anonymous_user_id, post_id, comment_id, vote_type)
                VALUES (?, ?, ?, ?, ?)
            `;
            
            return database.prepare(sql).run(userId, anonymousUserId, postId, commentId, voteType);
        } catch (err) {
            console.error('Error creating vote:', err);
            throw err;
        }
    }

    static async updateVote(userId, postId, commentId, voteType, anonymousUserId = null) {
        try {
            let sql, params;
            
            if (postId) {
                if (userId) {
                    sql = 'UPDATE votes SET vote_type = ? WHERE user_id = ? AND post_id = ?';
                    params = [voteType, userId, postId];
                } else if (anonymousUserId) {
                    sql = 'UPDATE votes SET vote_type = ? WHERE anonymous_user_id = ? AND post_id = ?';
                    params = [voteType, anonymousUserId, postId];
                }
            } else if (commentId) {
                if (userId) {
                    sql = 'UPDATE votes SET vote_type = ? WHERE user_id = ? AND comment_id = ?';
                    params = [voteType, userId, commentId];
                } else if (anonymousUserId) {
                    sql = 'UPDATE votes SET vote_type = ? WHERE anonymous_user_id = ? AND comment_id = ?';
                    params = [voteType, anonymousUserId, commentId];
                }
            }

            return database.prepare(sql).run(...params);
        } catch (err) {
            console.error('Error updating vote:', err);
            throw err;
        }
    }

    static async removeVote(userId, postId, commentId, anonymousUserId = null) {
        try {
            let sql, params;
            
            if (postId) {
                if (userId) {
                    sql = 'DELETE FROM votes WHERE user_id = ? AND post_id = ?';
                    params = [userId, postId];
                } else if (anonymousUserId) {
                    sql = 'DELETE FROM votes WHERE anonymous_user_id = ? AND post_id = ?';
                    params = [anonymousUserId, postId];
                }
            } else if (commentId) {
                if (userId) {
                    sql = 'DELETE FROM votes WHERE user_id = ? AND comment_id = ?';
                    params = [userId, commentId];
                } else if (anonymousUserId) {
                    sql = 'DELETE FROM votes WHERE anonymous_user_id = ? AND comment_id = ?';
                    params = [anonymousUserId, commentId];
                }
            }

            return database.prepare(sql).run(...params);
        } catch (err) {
            console.error('Error removing vote:', err);
            throw err;
        }
    }

    static async getVoteCounts(postId = null, commentId = null) {
        try {
            let sql, params;
            
            if (postId) {
                sql = `
                    SELECT 
                        SUM(CASE WHEN vote_type = 1 THEN 1 ELSE 0 END) as upvotes,
                        SUM(CASE WHEN vote_type = -1 THEN 1 ELSE 0 END) as downvotes
                    FROM votes 
                    WHERE post_id = ?
                `;
                params = [postId];
            } else if (commentId) {
                sql = `
                    SELECT 
                        SUM(CASE WHEN vote_type = 1 THEN 1 ELSE 0 END) as upvotes,
                        SUM(CASE WHEN vote_type = -1 THEN 1 ELSE 0 END) as downvotes
                    FROM votes 
                    WHERE comment_id = ?
                `;
                params = [commentId];
            }

            const result = database.prepare(sql).get(...params);
            return {
                upvotes: result.upvotes || 0,
                downvotes: result.downvotes || 0
            };
        } catch (err) {
            console.error('Error getting vote counts:', err);
            throw err;
        }
    }
}

module.exports = Vote;
