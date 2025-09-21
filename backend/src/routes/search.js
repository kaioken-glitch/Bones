const express = require('express');
const router = express.Router();
const database = require('../config/database');

// Global search across posts, boards, and tags
router.get('/', async (req, res) => {
    try {
        const { q: query, types = 'posts,boards,tags', limit = 10 } = req.query;
        
        if (!query || query.trim().length < 2) {
            return res.status(400).json({ error: 'Query must be at least 2 characters long' });
        }
        
        const searchTerm = `%${query.trim()}%`;
        const searchTypes = types.split(',');
        const results = {};
        
        // Search posts
        if (searchTypes.includes('posts')) {
            const postsQuery = `
                SELECT p.*, b.name as board_name, b.slug as board_slug
                FROM posts p
                LEFT JOIN boards b ON p.board_id = b.id
                WHERE p.title LIKE ? OR p.content LIKE ?
                ORDER BY p.created_at DESC
                LIMIT ?
            `;
            
            const posts = database.prepare(postsQuery).all(searchTerm, searchTerm, limit);
            results.posts = posts;
        }
        
        // Search boards
        if (searchTypes.includes('boards')) {
            const boardsQuery = `
                SELECT id, name, slug, description, member_count, post_count, created_at
                FROM boards
                WHERE name LIKE ? OR description LIKE ? OR slug LIKE ?
                ORDER BY member_count DESC, post_count DESC
                LIMIT ?
            `;
            
            const boards = database.prepare(boardsQuery).all(searchTerm, searchTerm, searchTerm, limit);
            results.boards = boards;
        }
        
        // Search tags (if tags table exists)
        if (searchTypes.includes('tags')) {
            try {
                const tagsQuery = `
                    SELECT id, name, usage_count, created_at
                    FROM tags
                    WHERE name LIKE ?
                    ORDER BY usage_count DESC
                    LIMIT ?
                `;
                
                const tags = database.prepare(tagsQuery).all(searchTerm, limit);
                results.tags = tags;
            } catch (error) {
                // Tags table might not exist, skip this search
                console.warn('Tags table not found, skipping tag search');
                results.tags = [];
            }
        }
        
        res.json(results);
        
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Internal server error during search' });
    }
});

// Search posts only
router.get('/posts', async (req, res) => {
    try {
        const { q: query, limit = 20, board_id, sort = 'recent' } = req.query;
        
        if (!query || query.trim().length < 2) {
            return res.status(400).json({ error: 'Query must be at least 2 characters long' });
        }
        
        const searchTerm = `%${query.trim()}%`;
        let queryStr = `
            SELECT p.*, b.name as board_name, b.slug as board_slug
            FROM posts p
            LEFT JOIN boards b ON p.board_id = b.id
            WHERE (p.title LIKE ? OR p.content LIKE ?)
        `;
        
        const params = [searchTerm, searchTerm];
        
        // Add board filter if specified
        if (board_id) {
            queryStr += ` AND p.board_id = ?`;
            params.push(board_id);
        }
        
        // Add sorting
        switch (sort) {
            case 'popular':
                queryStr += ` ORDER BY p.upvotes DESC, p.created_at DESC`;
                break;
            case 'recent':
            default:
                queryStr += ` ORDER BY p.created_at DESC`;
                break;
        }
        
        queryStr += ` LIMIT ?`;
        params.push(parseInt(limit));
        
        const posts = database.prepare(queryStr).all(...params);
        
        res.json({ posts });
        
    } catch (error) {
        console.error('Posts search error:', error);
        res.status(500).json({ error: 'Internal server error during posts search' });
    }
});

// Search boards only
router.get('/boards', async (req, res) => {
    try {
        const { q: query, limit = 20, sort = 'popular' } = req.query;
        
        if (!query || query.trim().length < 2) {
            return res.status(400).json({ error: 'Query must be at least 2 characters long' });
        }
        
        const searchTerm = `%${query.trim()}%`;
        let queryStr = `
            SELECT id, name, slug, description, member_count, post_count, created_at
            FROM boards
            WHERE name LIKE ? OR description LIKE ? OR slug LIKE ?
        `;
        
        // Add sorting
        switch (sort) {
            case 'alphabetical':
                queryStr += ` ORDER BY name ASC`;
                break;
            case 'recent':
                queryStr += ` ORDER BY created_at DESC`;
                break;
            case 'popular':
            default:
                queryStr += ` ORDER BY member_count DESC, post_count DESC`;
                break;
        }
        
        queryStr += ` LIMIT ?`;
        
        const boards = database.prepare(queryStr).all(searchTerm, searchTerm, searchTerm, parseInt(limit));
        
        res.json({ boards });
        
    } catch (error) {
        console.error('Boards search error:', error);
        res.status(500).json({ error: 'Internal server error during boards search' });
    }
});

// Search tags only
router.get('/tags', async (req, res) => {
    try {
        const { q: query, limit = 20, sort = 'popular' } = req.query;
        
        if (!query || query.trim().length < 2) {
            return res.status(400).json({ error: 'Query must be at least 2 characters long' });
        }
        
        const searchTerm = `%${query.trim()}%`;
        let queryStr = `
            SELECT id, name, usage_count, created_at
            FROM tags
            WHERE name LIKE ?
        `;
        
        // Add sorting
        switch (sort) {
            case 'alphabetical':
                queryStr += ` ORDER BY name ASC`;
                break;
            case 'recent':
                queryStr += ` ORDER BY created_at DESC`;
                break;
            case 'popular':
            default:
                queryStr += ` ORDER BY usage_count DESC`;
                break;
        }
        
        queryStr += ` LIMIT ?`;
        
        try {
            const tags = database.prepare(queryStr).all(searchTerm, parseInt(limit));
            res.json({ tags });
        } catch (error) {
            // Tags table might not exist
            console.warn('Tags table not found:', error);
            res.json({ tags: [] });
        }
        
    } catch (error) {
        console.error('Tags search error:', error);
        res.status(500).json({ error: 'Internal server error during tags search' });
    }
});

// Trending searches or suggested searches
router.get('/suggestions', async (req, res) => {
    try {
        const suggestions = {
            trending: [
                'javascript',
                'python',
                'web development',
                'gaming',
                'tech news'
            ],
            popular_boards: [],
            recent_tags: []
        };
        
        // Get popular boards
        try {
            const popularBoards = database.prepare(`
                SELECT name, slug, member_count
                FROM boards
                ORDER BY member_count DESC, post_count DESC
                LIMIT 5
            `).all();
            
            suggestions.popular_boards = popularBoards.map(board => ({
                text: board.name,
                type: 'board',
                data: board
            }));
        } catch (error) {
            console.warn('Could not fetch popular boards:', error);
        }
        
        // Get recent tags
        try {
            const recentTags = database.prepare(`
                SELECT name, usage_count
                FROM tags
                ORDER BY created_at DESC
                LIMIT 5
            `).all();
            
            suggestions.recent_tags = recentTags.map(tag => ({
                text: `#${tag.name}`,
                type: 'tag',
                data: tag
            }));
        } catch (error) {
            console.warn('Could not fetch recent tags:', error);
        }
        
        res.json(suggestions);
        
    } catch (error) {
        console.error('Suggestions error:', error);
        res.status(500).json({ error: 'Internal server error fetching suggestions' });
    }
});

module.exports = router;
