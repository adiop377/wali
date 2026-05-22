const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
    const { name, email, password } = req.body;

    // Basic Input Validation
    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });
    }

    if (password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
    }

    try {
        // Check if email already exists
        const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
        }

        // Hash Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Determine Role (First registered user is admin, else student)
        // Or default to student, and let them specify roles in seed files.
        // Let's check how many users exist. If zero, make admin, else student.
        const totalUsers = await pool.query('SELECT COUNT(*) FROM users');
        const count = parseInt(totalUsers.rows[0].count);
        const role = count === 0 ? 'admin' : 'student';

        // Insert User into DB
        const newUser = await pool.query(
            'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
            [name.trim(), email.toLowerCase().trim(), hashedPassword, role]
        );

        const user = newUser.rows[0];

        // Store user details in session
        req.session.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        return res.status(201).json({
            success: true,
            message: 'Registration successful!',
            user: req.session.user
        });
    } catch (err) {
        console.error('Registration controller error:', err);
        return res.status(500).json({ success: false, message: 'Server error during registration.' });
    }
};

// @desc    Log in user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    try {
        // Check if user exists
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
        if (result.rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        }

        const user = result.rows[0];

        // Match Hashed Password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        }

        // Store user details in session
        req.session.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        return res.json({
            success: true,
            message: 'Logged in successfully!',
            user: req.session.user
        });
    } catch (err) {
        console.error('Login controller error:', err);
        return res.status(500).json({ success: false, message: 'Server error during login.' });
    }
};

// @desc    Log out user / clear session
// @route   POST /api/auth/logout
// @access  Private (Student/Admin)
const logout = (req, res) => {
    if (!req.session.user) {
        return res.status(400).json({ success: false, message: 'No active session found.' });
    }

    req.session.destroy(err => {
        if (err) {
            console.error('Session destruction error:', err);
            return res.status(500).json({ success: false, message: 'Unable to log out. Try again.' });
        }
        res.clearCookie('connect.sid'); // Default Express Session cookie name
        return res.json({ success: true, message: 'Logged out successfully.' });
    });
};

// @desc    Get current logged in user details
// @route   GET /api/auth/me
// @access  Private (Student/Admin)
const getMe = (req, res) => {
    if (req.session.user) {
        return res.json({ success: true, user: req.session.user });
    } else {
        return res.status(401).json({ success: false, message: 'Not logged in.' });
    }
};

module.exports = {
    register,
    login,
    logout,
    getMe
};
