const pool = require('./db');

const initDatabase = async () => {
    const createUsersTable = `
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) DEFAULT 'student' CHECK (role IN ('student', 'admin')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;

    const createCoursesTable = `
        CREATE TABLE IF NOT EXISTS courses (
            id SERIAL PRIMARY KEY,
            title VARCHAR(150) NOT NULL,
            description TEXT,
            syllabus TEXT,
            price DECIMAL(10,2) NOT NULL,
            original_price DECIMAL(10,2),
            duration VARCHAR(50),
            thumbnail_url VARCHAR(255),
            video_links TEXT[] DEFAULT '{}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;

    const createEnrollmentsTable = `
        CREATE TABLE IF NOT EXISTS enrollments (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
            payment_id VARCHAR(100),
            amount_paid DECIMAL(10,2),
            status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
            enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT unique_user_course UNIQUE (user_id, course_id)
        );
    `;

    const createStudyMaterialsTable = `
        CREATE TABLE IF NOT EXISTS study_materials (
            id SERIAL PRIMARY KEY,
            course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
            title VARCHAR(150) NOT NULL,
            file_url VARCHAR(255) NOT NULL,
            file_type VARCHAR(20) DEFAULT 'pdf',
            uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;

    try {
        // Run migrations
        await pool.query(createUsersTable);
        await pool.query(createCoursesTable);
        await pool.query(createEnrollmentsTable);
        await pool.query(createStudyMaterialsTable);
        console.log('✅ PostgreSQL schemas verified / created successfully.');
    } catch (err) {
        console.error('❌ Error initializing database tables:', err.message);
    }
};

module.exports = initDatabase;
