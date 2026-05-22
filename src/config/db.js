const { Pool } = require('pg');
require('dotenv').config();

// Create PostgreSQL connection pool
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'your_postgres_password',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_DATABASE || 'aether_academy',
});

let dbConnected = false;

// Test connection and log state
pool.query('SELECT NOW()', (err, res) => {
    if (err) {
        console.log('==================================================');
        console.log('❌ DATABASE WARNING: PostgreSQL connection failed.');
        console.log(`   Error: ${err.message}`);
        console.log('   Enabling mock in-memory database fallback for testing...');
        console.log('==================================================');
        dbConnected = false;
    } else {
        console.log('✅ PostgreSQL connected successfully to database.');
        dbConnected = true;
    }
});

// Mock In-Memory Database for testing fallback
const bcrypt = require('bcryptjs');
const defaultHash = bcrypt.hashSync('password123', 10);

const mockDb = {
    users: [
        {
            id: 1,
            name: "Academy Admin",
            email: "admin@aether.com",
            password: defaultHash,
            role: "admin",
            created_at: new Date()
        },
        {
            id: 2,
            name: "Regular Student",
            email: "student@aether.com",
            password: defaultHash,
            role: "student",
            created_at: new Date()
        }
    ],
    courses: [
        {
            id: 1,
            title: "Engineering Mastery (IIT-JEE Main & Advanced)",
            description: "Comprehensive coaching covering Physics, Chemistry, and Mathematics from core concepts to advanced problem-solving techniques.",
            price: 12499.00,
            duration: "12 Months",
            thumbnail_url: "assets/course_engineering.png",
            video_links: ["Lecture 1: Core Physics Mechanics|https://example.com/v1", "Lecture 2: Core Physics Dynamics|https://example.com/v2"]
        },
        {
            id: 2,
            title: "NEET Elite Achievers (Medical Entrance)",
            description: "Excel in NEET Biology, Physics, and Chemistry. Includes daily mock tests, visual animated explanations, and custom worksheets.",
            price: 14999.00,
            duration: "12 Months",
            thumbnail_url: "assets/course_medical.png",
            video_links: ["Lecture 1: Cell division basics|https://example.com/v3", "Lecture 2: Photosynthesis pathways|https://example.com/v4"]
        },
        {
            id: 3,
            title: "Full-Stack Web Development Bootcamp",
            description: "Build real-world web apps. Learn HTML5, CSS3, Javascript, Node.js, Express, databases, and build fully production-ready apps.",
            price: 9999.00,
            duration: "6 Months",
            thumbnail_url: "assets/course_webdev.png",
            video_links: [
                "Lecture 01: Project Architecture & Git Workflow|https://example.com/v5",
                "Lecture 02: Advanced CSS Layouts (Grid & Flexbox)|https://example.com/v6",
                "Lecture 03: Asynchronous Javascript & API Integration|https://example.com/v7"
            ]
        }
    ],
    enrollments: [],
    study_materials: [
        { id: 1, course_id: 3, title: "HTML5 & CSS3 Advanced Cheat Sheet", file_url: "#", uploaded_at: new Date() },
        { id: 2, course_id: 3, title: "Javascript ES6+ Core Concepts Blueprint", file_url: "#", uploaded_at: new Date() },
        { id: 3, course_id: 3, title: "Express.js Routing and Middleware Notes", file_url: "#", uploaded_at: new Date() }
    ]
};

// Unified Query interface mapping SQL patterns to in-memory tables
const query = async (text, params) => {
    // If connected to PostgreSQL, run the actual query
    if (dbConnected) {
        try {
            return await pool.query(text, params);
        } catch (e) {
            console.log('⚠️ Database query failed. Falling back to mock database:', e.message);
        }
    }

    const normalizedText = text.toLowerCase().replace(/\s+/g, ' ');

    // 1. SELECT WHERE email = $1
    if (normalizedText.includes('select * from users where email =')) {
        const email = params[0].toLowerCase();
        const found = mockDb.users.filter(u => u.email === email);
        return { rows: found };
    }

    // 2. COUNT Users
    if (normalizedText.includes('select count(*) from users')) {
        return { rows: [{ count: mockDb.users.length }] };
    }

    // 3. INSERT User
    if (normalizedText.includes('insert into users')) {
        const newUser = {
            id: mockDb.users.length + 1,
            name: params[0],
            email: params[1],
            password: params[2],
            role: params[3],
            created_at: new Date()
        };
        mockDb.users.push(newUser);
        return { rows: [newUser] };
    }

    // 4. SELECT Enrolled Courses
    if (normalizedText.includes('select c.* from courses c join enrollments')) {
        const userId = params[0];
        const userEnrollments = mockDb.enrollments.filter(e => e.user_id === userId && e.status === 'active');
        const courseIds = userEnrollments.map(e => e.course_id);
        
        if (courseIds.length === 0) {
            // Default first-time experience fallback (Web Dev Bootcamp)
            const defaultCourses = mockDb.courses.filter(c => c.id === 3);
            return { rows: defaultCourses };
        }
        
        const enrolledCourses = mockDb.courses.filter(c => courseIds.includes(c.id));
        return { rows: enrolledCourses };
    }

    // 5. SELECT Study Materials
    if (normalizedText.includes('select * from study_materials')) {
        const courseIds = params[0];
        if (courseIds && Array.isArray(courseIds)) {
            const filteredMaterials = mockDb.study_materials.filter(m => courseIds.includes(m.course_id));
            return { rows: filteredMaterials };
        }
        return { rows: mockDb.study_materials };
    }

    // Default empty return
    return { rows: [] };
};

module.exports = {
    query,
    pool,
    isFallback: () => !dbConnected,
    mockDb
};
