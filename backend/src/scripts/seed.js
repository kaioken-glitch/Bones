const db = require('../config/database');

// Comprehensive boards with rich descriptions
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

// Rich sample posts with detailed content
const posts = [
    // Technology posts
    { 
        title: "Senior dev here: Stop using create-react-app for everything", 
        content: "I've been interviewing junior devs and 90% of them can't explain why they chose CRA for a simple landing page. Vite exists. Parcel exists. Sometimes you don't even need a build tool. Please learn the fundamentals before reaching for the shiny framework. Your 300kb bundle for a contact form is embarrassing.",
        type: 'text',
        board_slug: 'tech',
        is_anonymous: true,
        tags: 'react,vite,webdev,fundamentals',
        upvotes: 234,
        downvotes: 18
    },
    {
        title: "The Future of Web Development",
        content: "What do you think will be the next big thing in web development? WebAssembly is gaining traction, edge computing is becoming mainstream, and AI integration is everywhere. What are your predictions for the next 5 years?",
        type: 'text',
        board_slug: 'webdev',
        is_anonymous: false,
        author_name: 'TechGuru42',
        tags: 'webdev,future,technology,predictions',
        upvotes: 89,
        downvotes: 5
    },
    {
        title: "AI Code Generation: Game Changer or Overhyped?",
        content: "Been using GitHub Copilot and ChatGPT for coding for 6 months now. It's definitely improved my productivity, but I'm concerned about developers losing fundamental problem-solving skills. What's your experience?",
        type: 'text',
        board_slug: 'ai',
        is_anonymous: false,
        author_name: 'CodeWizard',
        tags: 'ai,copilot,productivity,development',
        upvotes: 156,
        downvotes: 23
    },
    
    // Gaming posts
    {
        title: "Cyberpunk 2077 is actually good now - detailed review after 3 years",
        content: "Played at launch, was disappointed, dropped it. Picked it up again last week and I'm blown away. The bugs are mostly gone, driving feels better, and the story is genuinely engaging. The DLC content is some of the best RPG storytelling I've experienced. If you wrote it off like I did, give it another chance.",
        type: 'text',
        board_slug: 'gaming',
        is_anonymous: false,
        author_name: 'GamerReborn',
        tags: 'cyberpunk,review,rpg,redemption',
        upvotes: 445,
        downvotes: 67,
        has_media: true,
        media_type: 'link',
        media_url: 'https://store.steampowered.com/app/1091500/Cyberpunk_2077/',
        media_title: 'Cyberpunk 2077 on Steam'
    },
    {
        title: "Best indie games of 2024 - Hidden gems you missed",
        content: "Pizza Tower, Blasphemous 2, Sea of Stars, Cocoon - this year has been incredible for indie games. These titles prove you don't need a massive budget to create memorable experiences. What indie games have impressed you this year?",
        type: 'text',
        board_slug: 'gaming',
        is_anonymous: false,
        author_name: 'IndieHunter',
        tags: 'indie,games,2024,recommendations',
        upvotes: 178,
        downvotes: 8
    },
    
    // Art & Creative posts
    {
        title: "How I learned digital painting in 6 months - progress photos inside",
        content: "Started with zero art experience. Posted my day 1 vs day 180 attempts at the same reference photo. The improvement is crazy. Key things: daily practice (even 30 min), study fundamentals before style, use references religiously, and don't compare yourself to pros. You can see the progression in the attached images.",
        type: 'text',
        board_slug: 'art',
        is_anonymous: false,
        author_name: 'ArtisticJourney',
        tags: 'digitalart,progress,tutorial,motivation',
        upvotes: 567,
        downvotes: 12,
        has_media: true,
        media_type: 'image',
        media_url: 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=600&h=400&fit=crop'
    },
    {
        title: "UI Design Trends That Need to Die in 2024",
        content: "Glassmorphism everywhere, buttons that don't look clickable, microscopic fonts, and hamburger menus on desktop. Let's talk about design trends that prioritize aesthetics over usability. What design choices make you immediately close a website?",
        type: 'text',
        board_slug: 'design',
        is_anonymous: true,
        tags: 'ui,ux,design,trends,usability',
        upvotes: 298,
        downvotes: 45
    },
    
    // Fitness & Health posts
    {
        title: "Lost 50lbs without a gym membership - here's how",
        content: "Before/after pics in comments. Started at 220lbs, now at 170lbs. No fancy equipment, no expensive meal plans. Just bodyweight exercises in my apartment and learning to cook real food. The mental health benefits have been just as important as the physical ones. Happy to share my routine if anyone's interested.",
        type: 'text',
        board_slug: 'fitness',
        is_anonymous: true,
        tags: 'weightloss,bodyweight,motivation,health',
        upvotes: 892,
        downvotes: 23,
        has_media: true,
        media_type: 'video',
        media_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        media_title: 'My Home Workout Routine - 50lb Weight Loss Journey'
    },
    
    // Life & Personal posts
    {
        title: "UPDATE: I confronted my roommate about eating my food",
        content: "Original post got a lot of responses so here's the update. Took everyone's advice and had a calm conversation. Turns out they've been struggling financially and were too embarrassed to ask for help. We worked out a grocery sharing system and they're paying me back slowly. Sometimes the situation is more complex than it appears. Thanks for the advice everyone.",
        type: 'text',
        board_slug: 'life',
        is_anonymous: true,
        tags: 'update,roommate,communication,resolution',
        upvotes: 445,
        downvotes: 12
    },
    {
        title: "Imposter syndrome is killing my career progress",
        content: "5 years of experience, consistently good performance reviews, but I still feel like I'm fooling everyone. Just got promoted to senior dev and I'm terrified they'll realize I don't deserve it. How do you deal with imposter syndrome in tech?",
        type: 'text',
        board_slug: 'career',
        is_anonymous: true,
        tags: 'impostersyndrome,career,mentalhealth,tech',
        upvotes: 234,
        downvotes: 8
    },
    
    // Music posts
    {
        title: "Small bands that deserve way more recognition - my top 10",
        content: "Been following underground music for 10+ years. These bands have under 10k monthly listeners but create incredible music. From experimental jazz to bedroom pop to math rock. Spotify playlist linked in comments. Support independent artists when you can - your $10 means more to them than to major labels.",
        type: 'text',
        board_slug: 'music',
        is_anonymous: false,
        author_name: 'MusicDigger',
        tags: 'underground,indie,recommendations,support',
        upvotes: 156,
        downvotes: 4
    },
    
    // Books & Literature posts
    {
        title: "Sci-fi recommendations that aren't the usual suspects",
        content: "Tired of seeing the same Dune/Foundation/Asimov recommendations. Here are some gems: 'The Fifth Season' by Jemisin, 'Station Eleven' by Mandel, 'Klara and the Sun' by Ishiguro. These books use sci-fi to explore humanity rather than just cool tech. Perfect for readers who want substance with their speculation.",
        type: 'text',
        board_slug: 'books',
        is_anonymous: true,
        tags: 'scifi,recommendations,literature,humanity',
        upvotes: 178,
        downvotes: 15
    },
    
    // Cooking posts
    {
        title: "Made perfect ramen from scratch - recipe and lessons learned",
        content: "Spent 3 days making authentic tonkotsu ramen. 18-hour bone broth, handmade noodles, soft-boiled eggs, chashu pork. Was it worth it? Absolutely. The depth of flavor is incomparable to instant stuff. Recipe and step-by-step photos in comments. Warning: this is a commitment, not a quick dinner.",
        type: 'text',
        board_slug: 'cooking',
        is_anonymous: false,
        author_name: 'RamenMaster',
        tags: 'ramen,recipe,authentic,cooking',
        upvotes: 634,
        downvotes: 18,
        has_media: true,
        media_type: 'image',
        media_url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&h=400&fit=crop'
    },
    
    // Horror posts
    {
        title: "The Thing in My Basement Still Haunts Me",
        content: "Three months in this old house. Every night, scratching from the basement. Last night I investigated. Found claw marks on the walls, deep gouges in the concrete. But the worst part? Fresh scratches that weren't there yesterday. I'm staying at a hotel tonight. Should I call someone or just move?",
        type: 'text',
        board_slug: 'horror',
        is_anonymous: true,
        tags: 'horror,basement,scary,paranormal',
        upvotes: 289,
        downvotes: 34
    },
    {
        title: "My grandmother's music box plays at 3:33 AM every night",
        content: "She passed last year and left me her antique music box. Beautiful thing, never wound it up. But every night at exactly 3:33 AM, it starts playing 'Für Elise'. Checked for mechanisms, battery compartments, nothing. Last night I recorded it. When I played back the recording, there was whispering underneath the melody...",
        type: 'text',
        board_slug: 'horror',
        is_anonymous: true,
        tags: 'paranormal,musicbox,grandmother,haunted',
        upvotes: 445,
        downvotes: 67
    },
    
    // Science posts
    {
        title: "James Webb telescope just changed everything we know about early galaxies",
        content: "The latest data shows galaxies forming much earlier and faster than our models predicted. We're seeing massive, mature galaxies just 600 million years after the Big Bang. This might require us to completely rethink galaxy formation theories. The universe keeps surprising us.",
        type: 'text',
        board_slug: 'space',
        is_anonymous: false,
        author_name: 'AstroPhysicist',
        tags: 'jwst,galaxies,astronomy,discovery',
        upvotes: 423,
        downvotes: 12
    },
    {
        title: "Breakthrough in quantum computing: Error correction milestone achieved",
        content: "IBM just demonstrated a quantum computer that can run longer algorithms with fewer errors than previous generations. This brings us significantly closer to practical quantum computing applications. The implications for cryptography, drug discovery, and optimization problems are enormous.",
        type: 'text',
        board_slug: 'science',
        is_anonymous: false,
        author_name: 'QuantumResearcher',
        tags: 'quantum,computing,breakthrough,technology',
        upvotes: 312,
        downvotes: 8
    },
    
    // Photography posts
    {
        title: "Street photography ethics: When is it okay to photograph strangers?",
        content: "Been doing street photography for 3 years. Recently had someone confront me about taking their photo in public. Made me question my approach. Do you ask permission? Shoot first and delete if asked? Only photograph from behind? What's your ethical framework for street photography?",
        type: 'text',
        board_slug: 'photography',
        is_anonymous: false,
        author_name: 'StreetShooter',
        tags: 'streetphotography,ethics,photography,consent',
        upvotes: 167,
        downvotes: 23
    },
    
    // Entrepreneurship posts
    {
        title: "Failed startup lessons: What I learned from burning through $500k",
        content: "Raised seed funding, had a great team, thought we had product-market fit. We didn't. Burned through everything in 18 months. Here are the costly mistakes we made and what I'd do differently. The biggest lesson: talk to customers constantly, not just at the beginning.",
        type: 'text',
        board_slug: 'entrepreneurship',
        is_anonymous: true,
        tags: 'startup,failure,lessons,entrepreneur',
        upvotes: 534,
        downvotes: 34
    }
];

// Rich sample comments with nested discussions
const comments = [
    // Comments for "Senior dev here: Stop using create-react-app for everything" (post_id: 1)
    {
        post_id: 1,
        content: "This is why I always ask candidates to build something vanilla first. If they can't do that, they're not ready for React.",
        is_anonymous: true,
        upvotes: 89,
        downvotes: 12
    },
    {
        post_id: 1,
        content: "Gatekeeping much? CRA gets people started quickly. Not everyone needs to be a webpack expert.",
        is_anonymous: false,
        author_name: 'JuniorDev2024',
        upvotes: 34,
        downvotes: 67
    },
    {
        post_id: 1,
        content: "OP is right though. I spent 3 years using tools I didn't understand. Now I build everything from scratch first.",
        is_anonymous: true,
        upvotes: 156,
        downvotes: 8
    },
    
    // Comments for "The Future of Web Development" (post_id: 2)
    {
        post_id: 2,
        content: "I think WebAssembly will be huge for performance-critical web apps. Already seeing it in image/video editing tools.",
        is_anonymous: false,
        author_name: 'WasmFan',
        upvotes: 78,
        downvotes: 5
    },
    {
        post_id: 2,
        content: "What about AI integration? That seems to be everywhere now. Code generation, content creation, user personalization.",
        is_anonymous: true,
        upvotes: 45,
        downvotes: 12
    },
    {
        post_id: 2,
        content: "Edge computing is the real game changer. Moving processing closer to users will enable entirely new types of applications.",
        is_anonymous: false,
        author_name: 'EdgeEngineer',
        upvotes: 67,
        downvotes: 3
    },
    
    // Comments for "AI Code Generation: Game Changer or Overhyped?" (post_id: 3)
    {
        post_id: 3,
        content: "Same experience here. It's great for boilerplate and simple functions, but I still need to understand what it's doing.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 15
    },
    {
        post_id: 3,
        content: "The real danger is junior devs using AI without understanding fundamentals. We'll have a generation that can't debug.",
        is_anonymous: false,
        author_name: 'SeniorArchitect',
        upvotes: 189,
        downvotes: 34
    },
    
    // Comments for "Cyberpunk 2077 is actually good now" (post_id: 4)
    {
        post_id: 4,
        content: "Picked it up on sale last month. The difference is night and day. Actually feels like the game they promised.",
        is_anonymous: true,
        upvotes: 123,
        downvotes: 8
    },
    {
        post_id: 4,
        content: "The DLC is incredible. Phantom Liberty has some of the best writing in any game I've played.",
        is_anonymous: false,
        author_name: 'RPGLover',
        upvotes: 89,
        downvotes: 4
    },
    {
        post_id: 4,
        content: "Still runs poorly on my PS4. Maybe it's better on newer consoles but the damage is done for me.",
        is_anonymous: true,
        upvotes: 45,
        downvotes: 67
    },
    
    // Comments for "Best indie games of 2024" (post_id: 5)
    {
        post_id: 5,
        content: "Pizza Tower is pure joy. The animation and music are incredible. Feels like playing a cartoon.",
        is_anonymous: false,
        author_name: 'PixelArtist',
        upvotes: 78,
        downvotes: 2
    },
    {
        post_id: 5,
        content: "Don't sleep on Cocoon! The puzzle design is brilliant and the art style is gorgeous.",
        is_anonymous: true,
        upvotes: 56,
        downvotes: 1
    },
    
    // Comments for "How I learned digital painting in 6 months" (post_id: 6)
    {
        post_id: 6,
        content: "This gives me hope. I'm on day 15 and still drawing stick figures lol",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 3
    },
    {
        post_id: 6,
        content: "What program did you use? Looking to start digital art myself.",
        is_anonymous: false,
        author_name: 'ArtNewbie',
        upvotes: 89,
        downvotes: 1
    },
    {
        post_id: 6,
        content: "The key is consistency. Even 15 minutes a day adds up over months. Great progress!",
        is_anonymous: false,
        author_name: 'VeteranArtist',
        upvotes: 156,
        downvotes: 2
    },
    
    // Comments for "UI Design Trends That Need to Die" (post_id: 7)
    {
        post_id: 7,
        content: "The invisible button trend drives me insane. I shouldn't have to guess what's clickable.",
        is_anonymous: true,
        upvotes: 345,
        downvotes: 12
    },
    {
        post_id: 7,
        content: "Auto-playing videos with sound. Instant close from me every time.",
        is_anonymous: true,
        upvotes: 267,
        downvotes: 8
    },
    
    // Comments for "Lost 50lbs without a gym membership" (post_id: 8)
    {
        post_id: 8,
        content: "Please share the routine! I'm in a similar starting position and this is inspiring.",
        is_anonymous: true,
        upvotes: 423,
        downvotes: 5
    },
    {
        post_id: 8,
        content: "The cooking part is huge. I lost 30lbs just by meal prepping and avoiding takeout.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 12
    },
    {
        post_id: 8,
        content: "Mental health benefits are so underrated. Exercise changed my whole outlook on life.",
        is_anonymous: false,
        author_name: 'FitnessJourney',
        upvotes: 189,
        downvotes: 3
    },
    
    // Comments for "UPDATE: I confronted my roommate" (post_id: 9)
    {
        post_id: 9,
        content: "This is wholesome. Good on you for approaching it with empathy instead of just being angry.",
        is_anonymous: true,
        upvotes: 567,
        downvotes: 8
    },
    {
        post_id: 9,
        content: "Communication wins again. Most problems can be solved by just talking to people like humans.",
        is_anonymous: true,
        upvotes: 345,
        downvotes: 12
    },
    
    // Comments for "Imposter syndrome is killing my career" (post_id: 10)
    {
        post_id: 10,
        content: "5 years in and I still google basic syntax. Imposter syndrome never really goes away, you just get better at managing it.",
        is_anonymous: true,
        upvotes: 456,
        downvotes: 23
    },
    {
        post_id: 10,
        content: "The fact that you got promoted means you earned it. Trust the people who made that decision.",
        is_anonymous: false,
        author_name: 'SeniorDev',
        upvotes: 234,
        downvotes: 8
    },
    
    // Comments for "Small bands that deserve recognition" (post_id: 11)
    {
        post_id: 11,
        content: "Added three of these to my rotation. Thanks for putting me onto some new stuff!",
        is_anonymous: true,
        upvotes: 123,
        downvotes: 2
    },
    {
        post_id: 11,
        content: "Streaming algorithms only show you the same popular stuff. Need more curated lists like this.",
        is_anonymous: true,
        upvotes: 89,
        downvotes: 5
    },
    
    // Comments for "Sci-fi recommendations" (post_id: 12)
    {
        post_id: 12,
        content: "Station Eleven destroyed me emotionally. So good but so heavy.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 12
    },
    {
        post_id: 12,
        content: "Adding these to my reading list. Thanks for the recs!",
        is_anonymous: false,
        author_name: 'BookLover',
        upvotes: 89,
        downvotes: 3
    },
    
    // Comments for "Made perfect ramen from scratch" (post_id: 13)
    {
        post_id: 13,
        content: "This looks restaurant quality! How long did the total process take?",
        is_anonymous: true,
        upvotes: 156,
        downvotes: 4
    },
    {
        post_id: 13,
        content: "I tried this recipe last month. The broth is incredible but definitely plan your weekend around it.",
        is_anonymous: false,
        author_name: 'HomeChef',
        upvotes: 123,
        downvotes: 2
    },
    
    // Comments for "The Thing in My Basement Still Haunts Me" (post_id: 14)
    {
        post_id: 14,
        content: "Get out now. Fresh scratches mean whatever it is, it's still active. Don't investigate alone.",
        is_anonymous: true,
        upvotes: 345,
        downvotes: 23
    },
    {
        post_id: 14,
        content: "Could be an animal that got in. Check for entry points before assuming supernatural.",
        is_anonymous: false,
        author_name: 'SkepticalRealist',
        upvotes: 156,
        downvotes: 67
    },
    {
        post_id: 14,
        content: "Install cameras first. If it's paranormal, you need evidence. If it's not, you need to know what you're dealing with.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 12
    },
    
    // Comments for "My grandmother's music box" (post_id: 15)
    {
        post_id: 15,
        content: "That's genuinely terrifying. Have you tried speaking to it? Sometimes spirits just want acknowledgment.",
        is_anonymous: true,
        upvotes: 189,
        downvotes: 34
    },
    {
        post_id: 15,
        content: "3:33 AM is significant in paranormal circles. It's the opposite of 3:33 PM when Christ died. Be careful.",
        is_anonymous: true,
        upvotes: 123,
        downvotes: 45
    },
    
    // Comments for "James Webb telescope changed everything" (post_id: 16)
    {
        post_id: 16,
        content: "The James Webb telescope images have been mind-blowing! This discovery is huge for cosmology.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 8
    },
    {
        post_id: 16,
        content: "This is why we fund space research. Every discovery changes our understanding of existence itself.",
        is_anonymous: false,
        author_name: 'SpaceEnthusiast',
        upvotes: 178,
        downvotes: 12
    },
    
    // Comments for other posts continue with similar engaging discussions...
    // Adding a few more key comments for variety
    
    // Comments for "Street photography ethics" (post_id: 19)
    {
        post_id: 19,
        content: "I always ask permission now. It's about respect, not just legal rights. People appreciate being asked.",
        is_anonymous: false,
        author_name: 'RespectfulPhotog',
        upvotes: 189,
        downvotes: 23
    },
    {
        post_id: 19,
        content: "Public space = fair game legally, but ethically it's more complex. Context matters a lot.",
        is_anonymous: true,
        upvotes: 123,
        downvotes: 45
    },
    
    // Comments for "Failed startup lessons" (post_id: 20)
    {
        post_id: 20,
        content: "Thank you for sharing this. More founders need to talk openly about failure. It's part of the process.",
        is_anonymous: false,
        author_name: 'EntrepreneurLife',
        upvotes: 456,
        downvotes: 12
    },
    {
        post_id: 20,
        content: "The customer validation point is so important. Too many startups build in isolation then wonder why nobody wants their product.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 8
    }
];

// Nested replies (will be added as comments with parent_id set)
const replies = [
    // Replies to first comment on CRA post
    {
        post_id: 1,
        parent_comment_content: "This is why I always ask candidates to build something vanilla first. If they can't do that, they're not ready for React.",
        content: "Exactly! I see too many devs who can use React but can't write a simple for loop.",
        is_anonymous: true,
        upvotes: 67,
        downvotes: 8
    },
    // Reply to gatekeeping comment
    {
        post_id: 1,
        parent_comment_content: "Gatekeeping much? CRA gets people started quickly. Not everyone needs to be a webpack expert.",
        content: "There's a difference between gatekeeping and having standards. Understanding your tools matters.",
        is_anonymous: true,
        upvotes: 89,
        downvotes: 23
    },
    // Reply to art progress comment
    {
        post_id: 6,
        parent_comment_content: "This gives me hope. I'm on day 15 and still drawing stick figures lol",
        content: "Don't worry, we all start somewhere! Keep at it and you'll see progress soon.",
        is_anonymous: false,
        author_name: 'EncouragingArtist',
        upvotes: 156,
        downvotes: 2
    },
    // Reply to fitness meal prep comment
    {
        post_id: 8,
        parent_comment_content: "The cooking part is huge. I lost 30lbs just by meal prepping and avoiding takeout.",
        content: "Any meal prep tips? I always end up eating the same boring chicken and rice.",
        is_anonymous: true,
        upvotes: 78,
        downvotes: 3
    },
    // Reply to wholesome roommate comment
    {
        post_id: 9,
        parent_comment_content: "This is wholesome. Good on you for approaching it with empathy instead of just being angry.",
        content: "Communication is such an underrated skill. Props to both of you for handling it maturely.",
        is_anonymous: true,
        upvotes: 234,
        downvotes: 5
    },
    // Reply to Station Eleven comment
    {
        post_id: 12,
        parent_comment_content: "Station Eleven destroyed me emotionally. So good but so heavy.",
        content: "Same! That book stayed with me for weeks. The post-apocalyptic setting was so haunting.",
        is_anonymous: true,
        upvotes: 123,
        downvotes: 8
    },
    // Reply to ramen cooking time question
    {
        post_id: 13,
        parent_comment_content: "This looks restaurant quality! How long did the total process take?",
        content: "OP here - about 3 full days with the bone broth simmering. Totally worth it though!",
        is_anonymous: false,
        author_name: 'RamenMaster',
        upvotes: 89,
        downvotes: 4
    }
];

function seedDatabase() {
    console.log('🌱 Starting database seeding...');
    
    try {
        // Check if boards already exist
        const existingBoards = db.prepare('SELECT COUNT(*) as count FROM boards').get();
        if (existingBoards.count > 0) {
            console.log('✅ Database already seeded, skipping...');
            return;
        }

        // Insert default users first
        const insertUser = db.prepare(`
            INSERT INTO users (username, email, password, bio, is_anonymous)
            VALUES (?, ?, ?, ?, ?)
        `);
        
        const defaultUsers = [
            {
                username: 'TestUser',
                email: 'test@scaffold.com',
                password: 'mock_hash_123',
                bio: 'Test user for Scaffold platform',
                is_anonymous: 0
            },
            {
                username: 'AdminUser',
                email: 'admin@scaffold.com',
                password: 'mock_hash_456',
                bio: 'Admin user for Scaffold platform',
                is_anonymous: 0
            },
            {
                username: 'GuestUser',
                email: 'guest@scaffold.com',
                password: 'mock_hash_789',
                bio: 'Guest user for testing',
                is_anonymous: 0
            }
        ];
        
        const insertUsers = db.transaction((users) => {
            for (const user of users) {
                insertUser.run(user.username, user.email, user.password, user.bio, user.is_anonymous);
            }
        });
        
        insertUsers(defaultUsers);
        console.log(`✅ Inserted ${defaultUsers.length} users`);

        // Insert boards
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
        console.log(`✅ Inserted ${boards.length} boards`);
        
        // Get board IDs for posts
        const getBoardId = db.prepare('SELECT id FROM boards WHERE slug = ?');
        
        // Insert posts with media support
        const insertPost = db.prepare(`
            INSERT INTO posts (title, content, type, board_id, user_id, author_name, is_anonymous, tags, upvotes, downvotes, has_media, media_type, media_url, media_title)
            VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        const insertPosts = db.transaction((posts) => {
            for (const post of posts) {
                const board = getBoardId.get(post.board_slug);
                if (board) {
                    insertPost.run(
                        post.title,
                        post.content,
                        post.type,
                        board.id,
                        post.is_anonymous ? null : post.author_name,
                        post.is_anonymous ? 1 : 0,
                        post.tags,
                        post.upvotes || Math.floor(Math.random() * 50) + 5,
                        post.downvotes || Math.floor(Math.random() * 10),
                        post.has_media ? 1 : 0,
                        post.media_type || null,
                        post.media_url || null,
                        post.media_title || null
                    );
                }
            }
        });
        
        insertPosts(posts);
        console.log(`✅ Inserted ${posts.length} posts`);
        
        // Insert top-level comments
        const insertComment = db.prepare(`
            INSERT INTO comments (post_id, user_id, parent_id, content, author_name, is_anonymous, upvotes, downvotes)
            VALUES (?, NULL, NULL, ?, ?, ?, ?, ?)
        `);
        
        // Get all post IDs for mapping
        const allPosts = db.prepare('SELECT id, title FROM posts ORDER BY id').all();
        console.log(`Found ${allPosts.length} posts for comments`);
        
        const insertComments = db.transaction((comments) => {
            for (const comment of comments) {
                // Map comment post_id to actual database post IDs
                const actualPostId = allPosts[comment.post_id - 1]?.id;
                if (actualPostId) {
                    insertComment.run(
                        actualPostId,
                        comment.content,
                        comment.is_anonymous ? null : comment.author_name,
                        comment.is_anonymous ? 1 : 0,
                        comment.upvotes || Math.floor(Math.random() * 20) + 1,
                        comment.downvotes || Math.floor(Math.random() * 5)
                    );
                }
            }
        });
        
        insertComments(comments);
        console.log(`✅ Inserted ${comments.length} top-level comments`);
        
        // Insert nested replies
        const getCommentByContent = db.prepare('SELECT id FROM comments WHERE content = ? AND post_id = ? LIMIT 1');
        const insertReply = db.prepare(`
            INSERT INTO comments (post_id, user_id, parent_id, content, author_name, is_anonymous, upvotes, downvotes)
            VALUES (?, NULL, ?, ?, ?, ?, ?, ?)
        `);
        
        const insertReplies = db.transaction((replies) => {
            for (const reply of replies) {
                // Map reply post_id to actual database post IDs
                const actualPostId = allPosts[reply.post_id - 1]?.id;
                if (actualPostId) {
                    const parentComment = getCommentByContent.get(reply.parent_comment_content, actualPostId);
                    if (parentComment) {
                        insertReply.run(
                            actualPostId,
                            parentComment.id,
                            reply.content,
                            reply.is_anonymous ? null : reply.author_name,
                            reply.is_anonymous ? 1 : 0,
                            reply.upvotes || Math.floor(Math.random() * 15) + 1,
                            reply.downvotes || Math.floor(Math.random() * 3)
                        );
                    }
                }
            }
        });
        
        insertReplies(replies);
        console.log(`✅ Inserted ${replies.length} nested replies`);
        
        // Update board stats
        const updateBoardStats = db.prepare(`
            UPDATE boards 
            SET member_count = (
                SELECT COUNT(*) FROM posts WHERE board_id = boards.id
            ) * 15 + 50,
            post_count = (
                SELECT COUNT(*) FROM posts WHERE board_id = boards.id
            )
            WHERE id = ?
        `);
        
        const boardsToUpdate = db.prepare('SELECT id FROM boards').all();
        for (const board of boardsToUpdate) {
            updateBoardStats.run(board.id);
        }
        
        console.log('✅ Updated board statistics');
        
        // Update post reply counts
        const updatePostReplyCounts = db.prepare(`
            UPDATE posts 
            SET reply_count = (
                SELECT COUNT(*) FROM comments WHERE post_id = posts.id
            )
            WHERE id = ?
        `);
        
        const postsToUpdate = db.prepare('SELECT id FROM posts').all();
        for (const post of postsToUpdate) {
            updatePostReplyCounts.run(post.id);
        }
        
        console.log('✅ Updated post reply counts');
        console.log('🎉 Database seeding completed successfully!');
        
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        throw error;
    }
}

// Run seeding if this file is executed directly
if (require.main === module) {
    try {
        seedDatabase();
        console.log('✨ Seeding process finished');
        process.exit(0);
    } catch (error) {
        console.error('💥 Seeding failed:', error);
        process.exit(1);
    }
}

module.exports = { seedDatabase };
