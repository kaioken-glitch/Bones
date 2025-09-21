const database = require('../config/database');

class Like {
  static async toggleLike(userId, postId) {
    return new Promise((resolve, reject) => {
      try {
        // Check if like already exists
        const existingLike = database.prepare(
          'SELECT * FROM likes WHERE user_id = ? AND post_id = ?'
        ).get(userId, postId);

        if (existingLike) {
          // Unlike - remove the like
          database.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?')
            .run(userId, postId);
          
          resolve({ action: 'unliked', isLiked: false });
        } else {
          // Like - add the like
          database.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)')
            .run(userId, postId);
          
          resolve({ action: 'liked', isLiked: true });
        }
      } catch (error) {
        reject(error);
      }
    });
  }

  static async getLikeCount(postId) {
    return new Promise((resolve, reject) => {
      try {
        const result = database.prepare(
          'SELECT COUNT(*) as count FROM likes WHERE post_id = ?'
        ).get(postId);
        
        resolve(result.count || 0);
      } catch (error) {
        reject(error);
      }
    });
  }

  static async getUserLikeStatus(userId, postId) {
    return new Promise((resolve, reject) => {
      try {
        const result = database.prepare(
          'SELECT * FROM likes WHERE user_id = ? AND post_id = ?'
        ).get(userId, postId);
        
        resolve(!!result);
      } catch (error) {
        reject(error);
      }
    });
  }

  static async getUserLikedPosts(userId, options = {}) {
    return new Promise((resolve, reject) => {
      try {
        const { limit = 20, offset = 0 } = options;
        
        const sql = `
          SELECT p.*, l.created_at as liked_at
          FROM likes l
          JOIN posts p ON l.post_id = p.id
          WHERE l.user_id = ?
          ORDER BY l.created_at DESC
          LIMIT ? OFFSET ?
        `;
        
        const results = database.prepare(sql).all(userId, limit, offset);
        resolve(results);
      } catch (error) {
        reject(error);
      }
    });
  }

  static async createLikesTable() {
    try {
      const sql = `
        CREATE TABLE IF NOT EXISTS likes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          post_id INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
          UNIQUE(user_id, post_id)
        )
      `;
      
      database.exec(sql);
      
      // Create index for performance
      database.exec('CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id)');
      database.exec('CREATE INDEX IF NOT EXISTS idx_likes_post_id ON likes(post_id)');
      
      console.log('✅ Likes table created successfully');
    } catch (error) {
      console.error('❌ Error creating likes table:', error);
      throw error;
    }
  }
}

module.exports = Like;