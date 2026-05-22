const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
require('dotenv').config();

// Initialize Database Schemas
const initDatabase = require('./src/config/dbInit');
initDatabase();

const app = express();
const PORT = process.env.PORT || 5000;

// Core Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Express Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'aether_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Set to true if running on HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours duration
    }
}));

// Static Files Serving
app.use(express.static(path.join(__dirname, 'public')));

// Mount API Routers
const authRoutes = require('./src/routes/authRoutes');
const studentRoutes = require('./src/routes/studentRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes);

// Public Course List API Endpoint
app.get('/api/courses', async (req, res) => {
    try {
        const db = require('./src/config/db');
        if (db.isFallback()) {
            return res.json({ success: true, courses: db.mockDb.courses });
        }
        const result = await db.query("SELECT * FROM courses ORDER BY id ASC");
        return res.json({ success: true, courses: result.rows });
    } catch (err) {
        console.error('Error fetching public courses:', err);
        res.status(500).json({ success: false, message: 'Server error loading courses.' });
    }
});

// Frontend Page Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/courses', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'courses.html'));
});

app.get('/why-us', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'why-us.html'));
});

app.get('/gallery', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'gallery.html'));
});

app.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'contact.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Fallback error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Something went wrong on the server' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`  AETHER ACADEMY SERVER STARTED`);
    console.log(`  Local Address: http://localhost:${PORT}`);
    console.log(`  Environment  : ${process.env.NODE_ENV || 'development'}`);
    console.log(`==================================================`);
});
