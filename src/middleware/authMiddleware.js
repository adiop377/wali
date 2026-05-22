// Protect routes: Check if user is logged in
const protect = (req, res, next) => {
    if (req.session && req.session.user) {
        next();
    } else {
        res.status(401).json({ success: false, message: 'Access denied. Please log in first.' });
    }
};

// Protect routes: Verify Admin role
const adminOnly = (req, res, next) => {
    if (req.session && req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ success: false, message: 'Access forbidden. Administrator privileges required.' });
    }
};

module.exports = {
    protect,
    adminOnly
};
