const database = require('../config/database');

class Comment {
    static async create(commentData) {
        return new Promise((resolve, reject) => {
            try {
                const {
                    post_id,
                    user_id,
                    parent_id,
                    content,
                    author_name,
                    is_anonymous = false
                } = commentData;

                const sql = `
                    INSERT INTO comments (
                        post_id, user_id, parent_id, content, author_name, is_anonymous
                    ) VALUES (?, ?, ?, ?, ?, ?)
                `;

                const result = database.prepare(sql).run(
                    post_id, user_id, parent_id, content, author_name, is_anonymous ? 1 : 0
                );

                // Update post comment count
                Comment.updatePostCommentCount(post_id);
                
                // Update parent comment reply count if this is a reply
                if (parent_id) {
                    Comment.updateReplyCount(parent_id);
                }

                resolve({ id: result.lastInsertRowid, ...commentData });
            } catch (error) {
                reject(error);
            }
        });
    }

    static async findById(id) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM comments WHERE id = ?';

            database.get(sql, [id], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    static async findByPost(postId) {
        return new Promise((resolve, reject) => {
            try {
                console.log('🔍 Finding comments for post ID:', postId);
                const sql = `
                    SELECT * FROM comments 
                    WHERE post_id = ? 
                    ORDER BY created_at ASC
                `;

                const rows = database.prepare(sql).all(postId);
                console.log('✅ Comments query successful, count:', rows.length);
                resolve(rows);
            } catch (err) {
                console.error('❌ Error in findByPost:', err);
                reject(err);
            }
        });
    }

    static async update(id, updateData) {
        return new Promise((resolve, reject) => {
            const fields = Object.keys(updateData);
            const values = Object.values(updateData);
            
            const setClause = fields.map(field => `${field} = ?`).join(', ');
            const sql = `UPDATE comments SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

            database.run(sql, [...values, id], function(err) {
                if (err) {
                    reject(err);
                } else if (this.changes === 0) {
                    reject(new Error('Comment not found'));
                } else {
                    resolve({ id, ...updateData });
                }
            });
        });
    }

    static async delete(id) {
        return new Promise((resolve, reject) => {
            // First get the comment to know post_id and parent_id
            Comment.findById(id).then(comment => {
                if (!comment) {
                    reject(new Error('Comment not found'));
                    return;
                }

                const sql = 'DELETE FROM comments WHERE id = ?';

                database.run(sql, [id], function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        // Update post comment count
                        Comment.updatePostCommentCount(comment.post_id);
                        
                        // Update parent comment reply count if this was a reply
                        if (comment.parent_id) {
                            Comment.updateReplyCount(comment.parent_id);
                        }

                        resolve({ message: 'Comment deleted successfully' });
                    }
                });
            }).catch(reject);
        });
    }

    static updatePostCommentCount(postId) {
        try {
            const sql = `
                UPDATE posts 
                SET comment_count = (
                    SELECT COUNT(*) FROM comments WHERE post_id = ?
                )
                WHERE id = ?
            `;

            database.prepare(sql).run(postId, postId);
        } catch (err) {
            console.error('Error updating post comment count:', err);
        }
    }

    static updateReplyCount(commentId) {
        try {
            const sql = `
                UPDATE comments 
                SET reply_count = (
                    SELECT COUNT(*) FROM comments WHERE parent_id = ?
                )
                WHERE id = ?
            `;

            database.prepare(sql).run(commentId, commentId);
        } catch (err) {
            console.error('Error updating comment reply count:', err);
        }
    }

    static buildCommentTree(comments) {
        try {
            console.log('🔍 Building comment tree for', comments.length, 'comments');
            const commentMap = new Map();
            const rootComments = [];

            // First pass: create comment objects and map them
            comments.forEach(comment => {
                comment.replies = [];
                commentMap.set(comment.id, comment);
            });

            // Second pass: build the tree structure
            comments.forEach(comment => {
                if (comment.parent_id) {
                    const parent = commentMap.get(comment.parent_id);
                    if (parent) {
                        parent.replies.push(comment);
                    }
                } else {
                    rootComments.push(comment);
                }
            });

            console.log('✅ Comment tree built successfully, root comments:', rootComments.length);
            return rootComments;
        } catch (error) {
            console.error('❌ Error building comment tree:', error);
            return []; // Return empty array on error to prevent complete failure
        }
    }

    static async updateVotes(id, upvotes, downvotes) {
        return new Promise((resolve, reject) => {
            const sql = 'UPDATE comments SET upvotes = ?, downvotes = ? WHERE id = ?';

            database.run(sql, [upvotes, downvotes, id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ votes_updated: true });
                }
            });
        });
    }
}

module.exports = Comment;
