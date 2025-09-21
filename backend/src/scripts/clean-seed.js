const db = require('../config/database');

// Only create boards - no mock users, posts, or comments
const boards = [
    // Technology & Development
    {
        name: 'Technology',
        slug: 'tech',
        description: 'Technology & Programming discussions, latest tech news, and development tips',
        category: 'Technology'
    },
    {
        name: 'Web Development',
        slug: 'webdev',
        description: 'Frontend, backend, and full-stack web development',
        category: 'Technology'
    },
    {
        name: 'Mobile Development',
        slug: 'mobile',
        description: 'iOS, Android, and cross-platform mobile app development',
        category: 'Technology'
    },
    {
        name: 'Artificial Intelligence',
        slug: 'ai',
        description: 'AI, machine learning, and neural networks',
        category: 'Technology'
    },
    {
        name: 'Data Science',
        slug: 'datascience',
        description: 'Data analysis, statistics, and data visualization',
        category: 'Technology'
    },
    
    // Entertainment & Media
    {
        name: 'Gaming',
        slug: 'gaming',
        description: 'Video games, reviews, and gaming culture',
        category: 'Entertainment'
    },
    {
        name: 'Movies & TV',
        slug: 'movies',
        description: 'Movie reviews, TV show discussions, and entertainment news',
        category: 'Entertainment'
    },
    {
        name: 'Music',
        slug: 'music',
        description: 'Music discussion, artist recommendations, and audio gear',
        category: 'Entertainment'
    },
    {
        name: 'Books & Literature',
        slug: 'books',
        description: 'Book reviews, reading recommendations, and literary discussions',
        category: 'Entertainment'
    },
    {
        name: 'Horror & Scary Stories',
        slug: 'horror',
        description: 'Horror stories, creepy experiences, and supernatural discussions',
        category: 'Entertainment'
    },
    
    // Lifestyle & Health
    {
        name: 'Health & Fitness',
        slug: 'fitness',
        description: 'Workout routines, nutrition advice, and wellness tips',
        category: 'Lifestyle'
    },
    {
        name: 'Life Advice & Stories',
        slug: 'life',
        description: 'Personal experiences, life advice, and meaningful discussions',
        category: 'Lifestyle'
    },
    {
        name: 'Food & Cooking',
        slug: 'cooking',
        description: 'Recipes, cooking techniques, and food culture',
        category: 'Lifestyle'
    },
    
    // Creative & Arts
    {
        name: 'Art & Creative',
        slug: 'art',
        description: 'Visual arts, digital art, and creative inspiration',
        category: 'Creative'
    },
    {
        name: 'Photography',
        slug: 'photography',
        description: 'Photography techniques, gear reviews, and photo sharing',
        category: 'Creative'
    },
    {
        name: 'Design',
        slug: 'design',
        description: 'UI/UX design, graphic design, and design inspiration',
        category: 'Creative'
    },
    
    // Science & Education
    {
        name: 'Science',
        slug: 'science',
        description: 'Scientific discoveries, research, and STEM discussions',
        category: 'Science'
    },
    {
        name: 'Space & Astronomy',
        slug: 'space',
        description: 'Space exploration, astronomy, and cosmic discoveries',
        category: 'Science'
    },
    
    // Professional & Career
    {
        name: 'Career Development',
        slug: 'career',
        description: 'Job searching, career advice, and professional growth',
        category: 'Professional'
    },
    {
        name: 'Entrepreneurship',
        slug: 'entrepreneurship',
        description: 'Startup advice, business ideas, and entrepreneur stories',
        category: 'Professional'
    },
    
    // General
    {
        name: 'General Discussion',
        slug: 'general',
        description: 'General discussion and random topics',
        category: 'General'
    }
];

const cleanSeedDatabase = () => {
    console.log('🧹 Starting clean database seed...');
    
    try {
        // Clear all existing data
        console.log('🗑️ Clearing existing data...');
        db.exec('DELETE FROM post_comments');
        db.exec('DELETE FROM user_boards');
        db.exec('DELETE FROM posts');
        db.exec('DELETE FROM users'); 
        db.exec('DELETE FROM boards');
        
        // Reset auto-increment counters
        db.exec('DELETE FROM sqlite_sequence');
        
        console.log('✅ All existing data cleared');
        
        // Insert only boards - no mock users or content
        console.log('🏗️ Creating boards...');
        const insertBoard = db.prepare(`
            INSERT INTO boards (name, slug, description, category, creator_id, is_nsfw, is_private)
            VALUES (?, ?, ?, ?, NULL, 0, 0)
        `);
        
        const insertBoards = db.transaction((boards) => {
            for (const board of boards) {
                insertBoard.run(board.name, board.slug, board.description, board.category);
            }
        });
        
        insertBoards(boards);
        console.log(`✅ Created ${boards.length} boards`);
        
        console.log('🎉 Clean seed completed successfully!');
        console.log('📝 Database is now ready for organic user registration and content creation');
        console.log('🚫 No mock users, posts, or comments - everything will be real user-generated content');
        
    } catch (error) {
        console.error('❌ Seed failed:', error);
        throw error;
    }
};

module.exports = { cleanSeedDatabase };

// Run if called directly
if (require.main === module) {
    cleanSeedDatabase();
}
