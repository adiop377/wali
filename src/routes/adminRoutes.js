const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// Mount Middlewares to all Admin routes
router.use(protect);
router.use(adminOnly);

// ==================================================
// 1. Dashboard Overview Stats
// ==================================================
router.get('/overview', async (req, res) => {
    try {
        if (db.isFallback()) {
            const mockDb = db.mockDb;
            
            // Calculate stats
            const totalStudents = mockDb.users.filter(u => u.role === 'student').length;
            const totalCourses = mockDb.courses.length;
            const totalEnrollments = mockDb.enrollments.length;
            const totalRevenue = mockDb.enrollments.reduce((sum, e) => sum + parseFloat(e.amount_paid || 0), 0);
            
            // Make mock recent enrollments
            const recentEnrollments = mockDb.enrollments.map(e => {
                const user = mockDb.users.find(u => u.id === e.user_id) || { name: 'Student' };
                const course = mockDb.courses.find(c => c.id === e.course_id) || { title: 'Course Batch' };
                return {
                    id: e.id,
                    student_name: user.name,
                    course_title: course.title,
                    amount_paid: e.amount_paid,
                    enrolled_at: e.enrolled_at
                };
            });

            return res.json({
                success: true,
                stats: { totalStudents, totalCourses, totalEnrollments, totalRevenue },
                recentCourses: mockDb.courses,
                recentEnrollments
            });
        }

        // Live PostgreSQL execution
        const studentsQuery = "SELECT COUNT(*) FROM users WHERE role = 'student'";
        const coursesQuery = "SELECT COUNT(*) FROM courses";
        const enrollmentsQuery = "SELECT COUNT(*) FROM enrollments";
        const revenueQuery = "SELECT COALESCE(SUM(amount_paid), 0) as total FROM enrollments";

        const studentsRes = await db.query(studentsQuery);
        const coursesRes = await db.query(coursesQuery);
        const enrollmentsRes = await db.query(enrollmentsQuery);
        const revenueRes = await db.query(revenueQuery);

        const recentCoursesRes = await db.query("SELECT * FROM courses ORDER BY created_at DESC LIMIT 5");
        
        const recentEnrollmentsQuery = `
            SELECT e.id, u.name as student_name, c.title as course_title, e.amount_paid, e.enrolled_at
            FROM enrollments e
            JOIN users u ON e.user_id = u.id
            JOIN courses c ON e.course_id = c.id
            ORDER BY e.enrolled_at DESC LIMIT 5
        `;
        const recentEnrollmentsRes = await db.query(recentEnrollmentsQuery);

        return res.json({
            success: true,
            stats: {
                totalStudents: parseInt(studentsRes.rows[0].count),
                totalCourses: parseInt(coursesRes.rows[0].count),
                totalEnrollments: parseInt(enrollmentsRes.rows[0].count),
                totalRevenue: parseFloat(revenueRes.rows[0].total)
            },
            recentCourses: recentCoursesRes.rows,
            recentEnrollments: recentEnrollmentsRes.rows
        });
    } catch (err) {
        console.error('Error fetching admin overview:', err);
        res.status(500).json({ success: false, message: 'Server error fetching stats overview.' });
    }
});

// ==================================================
// 2. Manage Courses
// ==================================================

// Get all courses
router.get('/courses', async (req, res) => {
    try {
        if (db.isFallback()) {
            return res.json({ success: true, courses: db.mockDb.courses });
        }
        
        const result = await db.query("SELECT * FROM courses ORDER BY id ASC");
        return res.json({ success: true, courses: result.rows });
    } catch (err) {
        console.error('Error fetching admin courses:', err);
        res.status(500).json({ success: false, message: 'Server error loading courses.' });
    }
});

// Add new course
router.post('/courses', async (req, res) => {
    const { title, description, syllabus, price, duration, video_links } = req.body;

    if (!title || !price || !duration) {
        return res.status(400).json({ success: false, message: 'Please provide course title, price, and duration.' });
    }

    try {
        if (db.isFallback()) {
            const newCourse = {
                id: db.mockDb.courses.length + 1,
                title,
                description,
                syllabus,
                price: parseFloat(price),
                original_price: parseFloat(price) * 2, // Mock discount
                duration,
                thumbnail_url: "assets/course_webdev.png",
                video_links: video_links || [],
                created_at: new Date()
            };
            db.mockDb.courses.push(newCourse);
            return res.status(201).json({ success: true, course: newCourse });
        }

        const insertQuery = `
            INSERT INTO courses (title, description, syllabus, price, original_price, duration, thumbnail_url, video_links)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
        `;
        const result = await db.query(insertQuery, [
            title,
            description,
            syllabus,
            parseFloat(price),
            parseFloat(price) * 2,
            duration,
            "assets/course_webdev.png",
            video_links || []
        ]);

        return res.status(201).json({ success: true, course: result.rows[0] });
    } catch (err) {
        console.error('Error creating course:', err);
        res.status(500).json({ success: false, message: 'Server error creating course.' });
    }
});

// Edit course
router.put('/courses/:id', async (req, res) => {
    const courseId = parseInt(req.params.id);
    const { title, description, syllabus, price, duration, video_links } = req.body;

    try {
        if (db.isFallback()) {
            const index = db.mockDb.courses.findIndex(c => c.id === courseId);
            if (index === -1) {
                return res.status(404).json({ success: false, message: 'Course not found.' });
            }
            
            db.mockDb.courses[index] = {
                ...db.mockDb.courses[index],
                title,
                description,
                syllabus,
                price: parseFloat(price),
                duration,
                video_links: video_links || []
            };

            return res.json({ success: true, course: db.mockDb.courses[index] });
        }

        const updateQuery = `
            UPDATE courses 
            SET title = $1, description = $2, syllabus = $3, price = $4, duration = $5, video_links = $6
            WHERE id = $7 RETURNING *
        `;
        const result = await db.query(updateQuery, [
            title,
            description,
            syllabus,
            parseFloat(price),
            duration,
            video_links || [],
            courseId
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Course not found.' });
        }

        return res.json({ success: true, course: result.rows[0] });
    } catch (err) {
        console.error('Error updating course:', err);
        res.status(500).json({ success: false, message: 'Server error updating course.' });
    }
});

// Delete course
router.delete('/courses/:id', async (req, res) => {
    const courseId = parseInt(req.params.id);

    try {
        if (db.isFallback()) {
            const index = db.mockDb.courses.findIndex(c => c.id === courseId);
            if (index === -1) {
                return res.status(404).json({ success: false, message: 'Course not found.' });
            }
            db.mockDb.courses.splice(index, 1);
            return res.json({ success: true, message: 'Course deleted successfully.' });
        }

        const result = await db.query("DELETE FROM courses WHERE id = $1 RETURNING *", [courseId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Course not found.' });
        }
        return res.json({ success: true, message: 'Course deleted successfully.' });
    } catch (err) {
        console.error('Error deleting course:', err);
        res.status(500).json({ success: false, message: 'Server error deleting course.' });
    }
});

// ==================================================
// 3. Upload & Manage Study Materials
// ==================================================

// Get all materials
router.get('/materials', async (req, res) => {
    try {
        if (db.isFallback()) {
            return res.json({ success: true, materials: db.mockDb.study_materials });
        }

        const result = await db.query("SELECT * FROM study_materials ORDER BY id DESC");
        return res.json({ success: true, materials: result.rows });
    } catch (err) {
        console.error('Error fetching materials:', err);
        res.status(500).json({ success: false, message: 'Server error loading materials.' });
    }
});

// Upload material
router.post('/materials', async (req, res) => {
    const { course_id, title, file_url } = req.body;

    if (!course_id || !title || !file_url) {
        return res.status(400).json({ success: false, message: 'Please provide course ID, title, and file link.' });
    }

    try {
        if (db.isFallback()) {
            const newMaterial = {
                id: db.mockDb.study_materials.length + 1,
                course_id: parseInt(course_id),
                title,
                file_url,
                file_type: 'pdf',
                uploaded_at: new Date()
            };
            db.mockDb.study_materials.push(newMaterial);
            return res.status(201).json({ success: true, material: newMaterial });
        }

        const insertQuery = `
            INSERT INTO study_materials (course_id, title, file_url, file_type)
            VALUES ($1, $2, $3, $4) RETURNING *
        `;
        const result = await db.query(insertQuery, [
            parseInt(course_id),
            title,
            file_url,
            'pdf'
        ]);

        return res.status(201).json({ success: true, material: result.rows[0] });
    } catch (err) {
        console.error('Error uploading material:', err);
        res.status(500).json({ success: false, message: 'Server error uploading notes.' });
    }
});

// Delete material
router.delete('/materials/:id', async (req, res) => {
    const materialId = parseInt(req.params.id);

    try {
        if (db.isFallback()) {
            const index = db.mockDb.study_materials.findIndex(m => m.id === materialId);
            if (index === -1) {
                return res.status(404).json({ success: false, message: 'Material not found.' });
            }
            db.mockDb.study_materials.splice(index, 1);
            return res.json({ success: true, message: 'Material deleted successfully.' });
        }

        const result = await db.query("DELETE FROM study_materials WHERE id = $1 RETURNING *", [materialId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Material not found.' });
        }
        return res.json({ success: true, message: 'Material deleted successfully.' });
    } catch (err) {
        console.error('Error deleting material:', err);
        res.status(500).json({ success: false, message: 'Server error deleting notes.' });
    }
});

// ==================================================
// 4. Enrollments Tracking
// ==================================================
router.get('/enrollments', async (req, res) => {
    try {
        if (db.isFallback()) {
            const mockDb = db.mockDb;
            // Assemble detailed enrollments list
            const detailedEnrollments = mockDb.enrollments.map(e => {
                const user = mockDb.users.find(u => u.id === e.user_id) || { name: 'Rohan Sharma', email: 'rohan@example.com' };
                const course = mockDb.courses.find(c => c.id === e.course_id) || { title: 'IIT-JEE Course' };
                return {
                    id: e.id,
                    student_name: user.name,
                    student_email: user.email,
                    course_title: course.title,
                    payment_id: e.payment_id,
                    amount_paid: e.amount_paid,
                    enrolled_at: e.enrolled_at,
                    status: e.status
                };
            });

            // If empty, add a default student enrollment for demonstration
            if (detailedEnrollments.length === 0) {
                detailedEnrollments.push({
                    id: 1,
                    student_name: "Rohan Sharma",
                    student_email: "rohan@gmail.com",
                    course_title: "Full-Stack Web Development Bootcamp",
                    payment_id: "pay_Rzp17793845",
                    amount_paid: 9999.00,
                    enrolled_at: new Date(Date.now() - 36 * 3600 * 1000), // 36 hours ago
                    status: "active"
                });
            }

            return res.json({ success: true, enrollments: detailedEnrollments });
        }

        const queryText = `
            SELECT e.id, u.name as student_name, u.email as student_email, c.title as course_title, 
                   e.payment_id, e.amount_paid, e.enrolled_at, e.status
            FROM enrollments e
            JOIN users u ON e.user_id = u.id
            JOIN courses c ON e.course_id = c.id
            ORDER BY e.enrolled_at DESC
        `;
        const result = await db.query(queryText);
        return res.json({ success: true, enrollments: result.rows });
    } catch (err) {
        console.error('Error fetching admin enrollments:', err);
        res.status(500).json({ success: false, message: 'Server error loading enrollments.' });
    }
});

module.exports = router;
