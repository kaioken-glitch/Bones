const db = require('../config/database');
const bcrypt = require('bcryptjs');
const { normalizeTimestampsOnObject, normalizeTimestampsOnArray } = require('../utils/timeUtils');

class User {
  static async create(userData) {
    try {
      const { username, email, password, is_anonymous = false, bio = '', avatar_url = null } = userData;
      const hashedPassword = await bcrypt.hash(password, 12);
      const isAnonymousInt = is_anonymous ? 1 : 0;

      const stmt = db.prepare(`
        INSERT INTO users (username, email, password, is_anonymous, bio, avatar_url, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `);

      const result = stmt.run(username, email, hashedPassword, isAnonymousInt, bio, avatar_url);
      return this.findById(result.lastInsertRowid);
    } catch (err) {
      console.error('Error creating user:', err);
      throw err;
    }
  }

  static findById(id) {
    try {
      const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
      const user = stmt.get(id);
      if (user) user.is_anonymous = Boolean(user.is_anonymous);
      return normalizeTimestampsOnObject(user);
    } catch (err) {
      console.error('Error finding user by ID:', err);
      throw err;
    }
  }

  static findByUsername(username) {
    try {
      const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
      const user = stmt.get(username);
      if (user) user.is_anonymous = Boolean(user.is_anonymous);
      return normalizeTimestampsOnObject(user);
    } catch (err) {
      console.error('Error finding user by username:', err);
      throw err;
    }
  }

  static findByEmail(email) {
    try {
      const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
      const user = stmt.get(email);
      if (user) user.is_anonymous = Boolean(user.is_anonymous);
      return normalizeTimestampsOnObject(user);
    } catch (err) {
      console.error('Error finding user by email:', err);
      throw err;
    }
  }

  static findByUsernameOrEmail(username, email) {
    try {
      if (!username && !email) return null;
      const conditions = [];
      const params = [];
      if (username) { conditions.push('username = ?'); params.push(username); }
      if (email) { conditions.push('email = ?'); params.push(email); }
      const query = `SELECT * FROM users WHERE ${conditions.join(' OR ')}`;
      const stmt = db.prepare(query);
      const user = stmt.get(...params);
      if (user) user.is_anonymous = Boolean(user.is_anonymous);
      return normalizeTimestampsOnObject(user);
    } catch (err) {
      console.error('Error finding user by username or email:', err);
      throw err;
    }
  }

  static async findAll({ page = 1, limit = 20, search = '' } = {}) {
    try {
      const offset = (page - 1) * limit;
      let query = 'SELECT id, username, email, is_anonymous, bio, avatar_url, created_at FROM users';
      const params = [];
      if (search) { query += ' WHERE username LIKE ? OR email LIKE ?'; params.push(`%${search}%`, `%${search}%`); }
      query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?'; params.push(limit, offset);
      const stmt = db.prepare(query);
      const users = stmt.all(...params);
      users.forEach(u => u.is_anonymous = Boolean(u.is_anonymous));
      const countStmt = db.prepare(search ? 'SELECT COUNT(*) as total FROM users WHERE username LIKE ? OR email LIKE ?' : 'SELECT COUNT(*) as total FROM users');
      const countParams = search ? [`%${search}%`, `%${search}%`] : [];
      const { total } = countStmt.get(...countParams);
      return { users: normalizeTimestampsOnArray(users), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    } catch (err) {
      console.error('Error finding all users:', err);
      throw err;
    }
  }

  static async update(id, updates) {
    try {
      const user = this.findById(id);
      if (!user) return null;
      const allowed = ['username', 'email', 'bio', 'avatar_url'];
      const fields = [];
      const vals = [];
      for (const k of allowed) if (updates[k] !== undefined) { fields.push(`${k} = ?`); vals.push(updates[k]); }
      if (updates.password) { const hp = await bcrypt.hash(updates.password, 12); fields.push('password = ?'); vals.push(hp); }
      if (fields.length === 0) return user;
      vals.push(id);
      const stmt = db.prepare(`UPDATE users SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`);
      const res = stmt.run(...vals);
      if (res.changes === 0) return null;
      return this.findById(id);
    } catch (err) {
      console.error('Error updating user:', err);
      throw err;
    }
  }

  static async delete(id) {
    try {
      const user = this.findById(id);
      if (!user) return false;
      const tx = db.transaction(() => {
        db.prepare('DELETE FROM votes WHERE user_id = ?').run(id);
        db.prepare('DELETE FROM user_boards WHERE user_id = ?').run(id);
        db.prepare('UPDATE posts SET user_id = NULL, is_anonymous = 1 WHERE user_id = ?').run(id);
        db.prepare('UPDATE comments SET user_id = NULL, is_anonymous = 1 WHERE user_id = ?').run(id);
        const r = db.prepare('DELETE FROM users WHERE id = ?').run(id);
        return r.changes > 0;
      });
      return tx();
    } catch (err) {
      console.error('Error deleting user:', err);
      throw err;
    }
  }

  static async getUserPosts(userId, { page = 1, limit = 10 } = {}) {
    try {
      const offset = (page - 1) * limit;
      const stmt = db.prepare(`SELECT p.*, b.name as board_name, b.slug as board_slug, COUNT(c.id) as comment_count FROM posts p LEFT JOIN boards b ON p.board_id = b.id LEFT JOIN comments c ON p.id = c.post_id WHERE p.user_id = ? GROUP BY p.id ORDER BY p.created_at DESC LIMIT ? OFFSET ?`);
      const posts = stmt.all(userId, limit, offset);
      const countStmt = db.prepare('SELECT COUNT(*) as total FROM posts WHERE user_id = ?');
      const { total } = countStmt.get(userId);
      return { posts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    } catch (err) { console.error('Error getting user posts:', err); throw err; }
  }

  static async getUserComments(userId, { page = 1, limit = 20 } = {}) {
    try {
      const offset = (page - 1) * limit;
      const stmt = db.prepare(`SELECT c.*, p.title as post_title, p.slug as post_slug, b.name as board_name, b.slug as board_slug FROM comments c LEFT JOIN posts p ON c.post_id = p.id LEFT JOIN boards b ON p.board_id = b.id WHERE c.user_id = ? ORDER BY c.created_at DESC LIMIT ? OFFSET ?`);
      const comments = stmt.all(userId, limit, offset);
      const countStmt = db.prepare('SELECT COUNT(*) as total FROM comments WHERE user_id = ?');
      const { total } = countStmt.get(userId);
      return { comments, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    } catch (err) { console.error('Error getting user comments:', err); throw err; }
  }

  static async getUserBoards(userId) {
    try {
      const stmt = db.prepare(`SELECT b.*, ub.joined_at, ub.is_moderator FROM boards b INNER JOIN user_boards ub ON b.id = ub.board_id WHERE ub.user_id = ? ORDER BY ub.joined_at DESC`);
      const boards = stmt.all(userId);
      boards.forEach(b => { if (b.is_moderator !== undefined) b.is_moderator = Boolean(b.is_moderator); if (b.joined_at) b.joined_at = b.joined_at.replace(' ', 'T') + 'Z'; });
      return normalizeTimestampsOnArray(boards);
    } catch (err) { console.error('Error getting user boards:', err); return []; }
  }

  static async verifyPassword(userId, password) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      return await bcrypt.compare(password, user.password);
    } catch (err) { console.error('Error verifying password:', err); return false; }
  }

  static async getStats(userId) {
    try {
      const user = this.findById(userId);
      if (!user) return null;
      const postCountStmt = db.prepare('SELECT COUNT(*) as count FROM posts WHERE user_id = ?');
      const { count: postCount } = postCountStmt.get(userId) || { count: 0 };
      const commentCountStmt = db.prepare('SELECT COUNT(*) as count FROM comments WHERE user_id = ?');
      const { count: commentCount } = commentCountStmt.get(userId) || { count: 0 };
      const upvotesStmt = db.prepare(`SELECT COALESCE(SUM(COALESCE(p.upvotes,0)),0) + COALESCE(SUM(COALESCE(c.upvotes,0)),0) as total_upvotes FROM users u LEFT JOIN posts p ON u.id = p.user_id LEFT JOIN comments c ON u.id = c.user_id WHERE u.id = ?`);
      const { total_upvotes } = upvotesStmt.get(userId) || { total_upvotes: 0 };
      const boardCountStmt = db.prepare('SELECT COUNT(*) as count FROM user_boards WHERE user_id = ?');
      const { count: boardCount } = boardCountStmt.get(userId) || { count: 0 };
      return { posts: postCount, comments: commentCount, upvotes: total_upvotes || 0, boards: boardCount, points: user.points || 0 };
    } catch (err) { console.error('Error getting user stats:', err); throw err; }
  }

  static async addJoinedBoard(userId, boardId) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      const joined = JSON.parse(user.joined_boards || '[]');
      if (!joined.includes(boardId)) {
        joined.push(boardId);
        const stmt = db.prepare("UPDATE users SET joined_boards = ?, updated_at = datetime('now') WHERE id = ?");
        const res = stmt.run(JSON.stringify(joined), userId);
        return res.changes > 0;
      }
      return true;
    } catch (err) { console.error('Error adding joined board:', err); return false; }
  }

  static async removeJoinedBoard(userId, boardId) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      const joined = JSON.parse(user.joined_boards || '[]');
      const updated = joined.filter(id => id !== boardId);
      const stmt = db.prepare("UPDATE users SET joined_boards = ?, updated_at = datetime('now') WHERE id = ?");
      const res = stmt.run(JSON.stringify(updated), userId);
      return res.changes > 0;
    } catch (err) { console.error('Error removing joined board:', err); return false; }
  }

  static async getJoinedBoards(userId) {
    try {
      const user = this.findById(userId);
      if (!user) return [];
      return JSON.parse(user.joined_boards || '[]');
    } catch (err) { console.error('Error getting joined boards:', err); return []; }
  }

  static async addUserComment(userId, commentId) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      const arr = JSON.parse(user.user_comments || '[]');
      if (!arr.includes(commentId)) { arr.push(commentId); const stmt = db.prepare("UPDATE users SET user_comments = ?, updated_at = datetime('now') WHERE id = ?"); const res = stmt.run(JSON.stringify(arr), userId); return res.changes > 0; }
      return true;
    } catch (err) { console.error('Error adding user comment:', err); return false; }
  }

  static async addUserReply(userId, replyId) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      const arr = JSON.parse(user.user_replies || '[]');
      if (!arr.includes(replyId)) { arr.push(replyId); const stmt = db.prepare("UPDATE users SET user_replies = ?, updated_at = datetime('now') WHERE id = ?"); const res = stmt.run(JSON.stringify(arr), userId); return res.changes > 0; }
      return true;
    } catch (err) { console.error('Error adding user reply:', err); return false; }
  }

  static async addLikedPost(userId, postId) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      const arr = JSON.parse(user.liked_posts || '[]');
      if (!arr.includes(postId)) { arr.push(postId); const stmt = db.prepare("UPDATE users SET liked_posts = ?, updated_at = datetime('now') WHERE id = ?"); const res = stmt.run(JSON.stringify(arr), userId); return res.changes > 0; }
      return true;
    } catch (err) { console.error('Error adding liked post:', err); return false; }
  }

  static async removeLikedPost(userId, postId) {
    try {
      const user = this.findById(userId);
      if (!user) return false;
      const arr = JSON.parse(user.liked_posts || '[]');
      const updated = arr.filter(id => id !== postId);
      const stmt = db.prepare("UPDATE users SET liked_posts = ?, updated_at = datetime('now') WHERE id = ?");
      const res = stmt.run(JSON.stringify(updated), userId);
      return res.changes > 0;
    } catch (err) { console.error('Error removing liked post:', err); return false; }
  }

  static async getLikedPosts(userId) {
    try { const user = this.findById(userId); if (!user) return []; return JSON.parse(user.liked_posts || '[]'); } catch (err) { console.error('Error getting liked posts:', err); return []; }
  }

  static async addSavedPost(userId, postId) {
    try { const user = this.findById(userId); if (!user) return false; const arr = JSON.parse(user.saved_posts || '[]'); if (!arr.includes(postId)) { arr.push(postId); const stmt = db.prepare("UPDATE users SET saved_posts = ?, updated_at = datetime('now') WHERE id = ?"); const res = stmt.run(JSON.stringify(arr), userId); return res.changes > 0; } return true; } catch (err) { console.error('Error adding saved post:', err); return false; }
  }

  static async removeSavedPost(userId, postId) {
    try { const user = this.findById(userId); if (!user) return false; const arr = JSON.parse(user.saved_posts || '[]'); const updated = arr.filter(id => id !== postId); const stmt = db.prepare("UPDATE users SET saved_posts = ?, updated_at = datetime('now') WHERE id = ?"); const res = stmt.run(JSON.stringify(updated), userId); return res.changes > 0; } catch (err) { console.error('Error removing saved post:', err); return false; }
  }

  static async getSavedPosts(userId) { try { const user = this.findById(userId); if (!user) return []; return JSON.parse(user.saved_posts || '[]'); } catch (err) { console.error('Error getting saved posts:', err); return []; } }

  static async findByIdSafe(id) { try { const user = this.findById(id); if (user) delete user.password; return user; } catch (err) { console.error('Error finding user safely:', err); return null; } }

  static exists(id) { try { const stmt = db.prepare('SELECT 1 FROM users WHERE id = ?'); return stmt.get(id) !== undefined; } catch (err) { console.error('Error checking if user exists:', err); return false; } }
}

module.exports = User;