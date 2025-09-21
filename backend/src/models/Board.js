const database = require('../config/database');

class Board {
    static async create(boardData) {
        try {
            const {
                name,
                slug,
                description,
                category,
                creator_id,
                is_nsfw,
                is_private
            } = boardData;

            const sql = `
                INSERT INTO boards (name, slug, description, category, creator_id, is_nsfw, is_private)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `;

            // Convert boolean values to integers for SQLite
            const nsfwValue = is_nsfw ? 1 : 0;
            const privateValue = is_private ? 1 : 0;

            const result = database.prepare(sql).run(name, slug, description, category, creator_id, nsfwValue, privateValue);
            return { id: result.lastInsertRowid, ...boardData };
        } catch (err) {
            console.error('Error creating board:', err);
            throw err;
        }
    }

    static async findAll(options = {}) {
        try {
            const {
                page = 1,
                limit = 20,
                category = '',
                search = '',
                sortBy = 'popular'
            } = options;

            let sql = `
                SELECT b.*, 
                       COUNT(DISTINCT p.id) as post_count,
                       COUNT(DISTINCT ub.user_id) as member_count,
                       COUNT(DISTINCT recent_posts.id) as recent_post_count
                FROM boards b
                LEFT JOIN posts p ON b.id = p.board_id
                LEFT JOIN user_boards ub ON b.id = ub.board_id
                LEFT JOIN posts recent_posts ON b.id = recent_posts.board_id 
                    AND recent_posts.created_at > datetime('now', '-7 days')
            `;

            const params = [];
            const whereConditions = [];

            // Add category filter
            if (category) {
                whereConditions.push('b.category = ?');
                params.push(category);
            }

            // Add search filter
            if (search) {
                whereConditions.push('(b.name LIKE ? OR b.description LIKE ?)');
                const searchTerm = `%${search}%`;
                params.push(searchTerm, searchTerm);
            }

            // Add WHERE clause if needed
            if (whereConditions.length > 0) {
                sql += ' WHERE ' + whereConditions.join(' AND ');
            }

            sql += ' GROUP BY b.id';

            // Add sorting
            switch (sortBy) {
                case 'recent':
                    sql += ' ORDER BY b.created_at DESC';
                    break;
                case 'alphabetical':
                    sql += ' ORDER BY b.name ASC';
                    break;
                case 'popular':
                default:
                    sql += ' ORDER BY recent_post_count DESC, member_count DESC, post_count DESC';
                    break;
            }

            // Add pagination
            const offset = (page - 1) * limit;
            sql += ' LIMIT ? OFFSET ?';
            params.push(limit, offset);

            const boards = database.prepare(sql).all(...params);

            // Get total count for pagination
            let countSql = 'SELECT COUNT(*) as total FROM boards b';
            const countParams = [];

            if (whereConditions.length > 0) {
                countSql += ' WHERE ' + whereConditions.join(' AND ');
                // Add the same parameters for count query
                if (category) countParams.push(category);
                if (search) {
                    const searchTerm = `%${search}%`;
                    countParams.push(searchTerm, searchTerm);
                }
            }

            const totalResult = database.prepare(countSql).get(...countParams);
            const total = totalResult.total;

            return {
                boards,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            };
        } catch (err) {
            console.error('Error fetching boards:', err);
            throw err;
        }
    }

    static async findById(id) {
        try {
            const sql = `
                SELECT b.*, 
                       COUNT(DISTINCT p.id) as post_count,
                       COUNT(DISTINCT ub.user_id) as member_count
                FROM boards b
                LEFT JOIN posts p ON b.id = p.board_id
                LEFT JOIN user_boards ub ON b.id = ub.board_id
                WHERE b.id = ?
                GROUP BY b.id
            `;

            return database.prepare(sql).get(id);
        } catch (err) {
            console.error('Error finding board by id:', err);
            throw err;
        }
    }

    static async findByName(name) {
        try {
            const sql = `
                SELECT b.*, 
                       COUNT(DISTINCT p.id) as post_count,
                       COUNT(DISTINCT ub.user_id) as member_count
                FROM boards b
                LEFT JOIN posts p ON b.id = p.board_id
                LEFT JOIN user_boards ub ON b.id = ub.board_id
                WHERE b.name = ?
                GROUP BY b.id
            `;

            return database.prepare(sql).get(name);
        } catch (err) {
            console.error('Error finding board by name:', err);
            throw err;
        }
    }

    static async findBySlug(slug) {
        try {
            const sql = `
                SELECT b.*, 
                       COUNT(DISTINCT p.id) as post_count,
                       COUNT(DISTINCT ub.user_id) as member_count
                FROM boards b
                LEFT JOIN posts p ON b.id = p.board_id
                LEFT JOIN user_boards ub ON b.id = ub.board_id
                WHERE b.slug = ?
                GROUP BY b.id
            `;

            return database.prepare(sql).get(slug);
        } catch (err) {
            console.error('Error finding board by slug:', err);
            throw err;
        }
    }

    static async update(id, updateData) {
        return new Promise((resolve, reject) => {
            const fields = Object.keys(updateData);
            const values = Object.values(updateData);
            
            const setClause = fields.map(field => `${field} = ?`).join(', ');
            const sql = `UPDATE boards SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;

            database.run(sql, [...values, id], function(err) {
                if (err) {
                    reject(err);
                } else if (this.changes === 0) {
                    reject(new Error('Board not found'));
                } else {
                    resolve({ id, ...updateData });
                }
            });
        });
    }

    static async delete(id) {
        return new Promise((resolve, reject) => {
            const sql = 'DELETE FROM boards WHERE id = ?';

            database.run(sql, [id], function(err) {
                if (err) {
                    reject(err);
                } else if (this.changes === 0) {
                    reject(new Error('Board not found'));
                } else {
                    resolve({ message: 'Board deleted successfully' });
                }
            });
        });
    }

    static async joinBoard(userId, boardId) {
        return new Promise((resolve, reject) => {
            const sql = 'INSERT OR IGNORE INTO user_boards (user_id, board_id) VALUES (?, ?)';

            database.run(sql, [userId, boardId], function(err) {
                if (err) {
                    reject(err);
                } else {
                    // Update board member count
                    Board.updateMemberCount(boardId);
                    resolve({ joined: true });
                }
            });
        });
    }

    static async leaveBoard(userId, boardId) {
        return new Promise((resolve, reject) => {
            const sql = 'DELETE FROM user_boards WHERE user_id = ? AND board_id = ?';

            database.run(sql, [userId, boardId], function(err) {
                if (err) {
                    reject(err);
                } else {
                    // Update board member count
                    Board.updateMemberCount(boardId);
                    resolve({ left: true });
                }
            });
        });
    }

    static async isMember(userId, boardId) {
        try {
            const sql = 'SELECT 1 FROM user_boards WHERE user_id = ? AND board_id = ?';
            const row = database.prepare(sql).get(userId, boardId);
            return !!row;
        } catch (err) {
            console.error('Error checking board membership:', err);
            throw err;
        }
    }

    static updateMemberCount(boardId) {
        try {
            const sql = `
                UPDATE boards 
                SET member_count = (
                    SELECT COUNT(*) FROM user_boards WHERE board_id = ?
                )
                WHERE id = ?
            `;

            database.prepare(sql).run(boardId, boardId);
        } catch (err) {
            console.error('Error updating board member count:', err);
        }
    }

    static async getPopular(limit = 10) {
        try {
            const sql = `
                SELECT b.*, 
                       COUNT(DISTINCT p.id) as post_count,
                       COUNT(DISTINCT ub.user_id) as member_count,
                       COUNT(DISTINCT recent_posts.id) as recent_post_count
                FROM boards b
                LEFT JOIN posts p ON b.id = p.board_id
                LEFT JOIN user_boards ub ON b.id = ub.board_id
                LEFT JOIN posts recent_posts ON b.id = recent_posts.board_id 
                    AND recent_posts.created_at > datetime('now', '-7 days')
                GROUP BY b.id
                ORDER BY recent_post_count DESC, member_count DESC
                LIMIT ?
            `;

            return database.prepare(sql).all(limit);
        } catch (err) {
            console.error('Error fetching popular boards:', err);
            throw err;
        }
    }

    static async joinBoard(boardId, userId) {
        try {
            // Check if user is already a member
            const isMember = await Board.isMember(userId, boardId);
            if (isMember) {
                throw new Error('User already joined this board');
            }

            const sql = 'INSERT INTO user_boards (user_id, board_id, joined_at) VALUES (?, ?, CURRENT_TIMESTAMP)';
            const result = database.prepare(sql).run(userId, boardId);
            
            // Update member count
            Board.updateMemberCount(boardId);
            
            return result;
        } catch (err) {
            console.error('Error joining board:', err);
            throw err;
        }
    }

    static async leaveBoard(boardId, userId) {
        try {
            // Check if user is a member
            const isMember = await Board.isMember(userId, boardId);
            if (!isMember) {
                throw new Error('User is not a member of this board');
            }

            const sql = 'DELETE FROM user_boards WHERE user_id = ? AND board_id = ?';
            const result = database.prepare(sql).run(userId, boardId);
            
            // Update member count
            Board.updateMemberCount(boardId);
            
            return result;
        } catch (err) {
            console.error('Error leaving board:', err);
            throw err;
        }
    }

    static async getMembers(boardId, options = {}) {
        try {
            const { page = 1, limit = 20 } = options;
            const offset = (page - 1) * limit;

            const sql = `
                SELECT u.id, u.username, u.email, ub.joined_at
                FROM user_boards ub
                JOIN users u ON ub.user_id = u.id
                WHERE ub.board_id = ?
                ORDER BY ub.joined_at DESC
                LIMIT ? OFFSET ?
            `;

            const members = database.prepare(sql).all(boardId, limit, offset);

            // Get total count
            const countSql = 'SELECT COUNT(*) as total FROM user_boards WHERE board_id = ?';
            const countResult = database.prepare(countSql).get(boardId);
            const total = countResult.total;

            return {
                members,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                    hasMore: offset + members.length < total
                }
            };
        } catch (err) {
            console.error('Error fetching board members:', err);
            throw err;
        }
    }
}

module.exports = Board;
