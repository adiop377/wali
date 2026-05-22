const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { protect } = require('../middleware/authMiddleware');

// @desc    Get logged in student's dashboard data (courses, study materials, videos)
// @route   GET /api/student/dashboard
// @access  Private (Student Only)
router.get('/dashboard', protect, async (req, res) => {
    const userId = req.session.user.id;
    
    try {
        // Query enrolled courses for user
        const enrolledQuery = `
            SELECT c.* FROM courses c
            JOIN enrollments e ON e.course_id = c.id
            WHERE e.user_id = $1 AND e.status = 'active'
        `;
        const coursesRes = await pool.query(enrolledQuery, [userId]);
        const courses = coursesRes.rows;
        
        if (courses.length === 0) {
            // Return empty lists so front-end defaults to premium mocks
            return res.json({ success: true, courses: [], materials: [], videos: [] });
        }
        
        const courseIds = courses.map(c => c.id);
        
        // Query study materials for these courses
        const materialsQuery = `
            SELECT * FROM study_materials
            WHERE course_id = ANY($1)
            ORDER BY uploaded_at DESC
        `;
        const materialsRes = await pool.query(materialsQuery, [courseIds]);
        
        // Assemble videos from courses arrays
        const videos = [];
        courses.forEach(course => {
            if (course.video_links && Array.isArray(course.video_links)) {
                course.video_links.forEach((link, index) => {
                    let title = `Lecture ${index + 1}: Lesson from ${course.title}`;
                    let url = link;
                    if (link.includes('|')) {
                        const parts = link.split('|');
                        title = parts[0];
                        url = parts[1];
                    }
                    videos.push({
                        id: `${course.id}-${index}`,
                        title,
                        url,
                        course_name: course.title,
                        duration: '1h 30m'
                    });
                });
            }
        });
        
        return res.json({
            success: true,
            courses,
            materials: materialsRes.rows.map(m => ({
                id: m.id,
                title: m.title,
                file_url: m.file_url,
                uploaded_at: new Date(m.uploaded_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                })
            })),
            videos
        });
    } catch (err) {
        console.error('Error fetching student dashboard data:', err);
        return res.status(500).json({ success: false, message: 'Server error loading student data.' });
    }
});

module.exports = router;
