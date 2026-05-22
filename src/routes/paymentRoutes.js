const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const db = require('../config/db');
const { protect } = require('../middleware/authMiddleware');

// @desc    Create Razorpay Order
// @route   POST /api/payment/create-order
// @access  Private (Student only)
router.post('/create-order', protect, async (req, res) => {
    const { course_id } = req.body;
    const userId = req.session.user.id;

    if (!course_id) {
        return res.status(400).json({ success: false, message: 'Please select a valid course.' });
    }

    try {
        let course = null;
        if (db.isFallback()) {
            course = db.mockDb.courses.find(c => c.id === parseInt(course_id));
        } else {
            const courseRes = await db.query("SELECT * FROM courses WHERE id = $1", [parseInt(course_id)]);
            if (courseRes.rows.length > 0) course = courseRes.rows[0];
        }

        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found.' });
        }

        const price = parseFloat(course.price);

        // Check if user is already enrolled in this course
        let enrolled = false;
        if (db.isFallback()) {
            enrolled = db.mockDb.enrollments.some(e => e.user_id === userId && e.course_id === course.id && e.status === 'active');
        } else {
            const checkQuery = "SELECT * FROM enrollments WHERE user_id = $1 AND course_id = $2 AND status = 'active'";
            const checkRes = await db.query(checkQuery, [userId, course.id]);
            if (checkRes.rows.length > 0) enrolled = true;
        }

        if (enrolled) {
            return res.status(400).json({ success: false, message: 'You are already enrolled in this batch.' });
        }

        const keyId = process.env.RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        // If credentials are empty or default, toggle Sandbox checkout mode
        if (!keyId || !keySecret || keyId === 'your_key_id' || keySecret === 'your_key_secret') {
            console.log('ℹ️ Razorpay credentials missing or default. Enabling demo checkout mode.');
            return res.json({
                success: true,
                testMode: true,
                amount: price
            });
        }

        // Initialize Razorpay SDK
        const rzp = new Razorpay({
            key_id: keyId,
            key_secret: keySecret
        });

        const options = {
            amount: Math.round(price * 100), // In paise
            currency: 'INR',
            receipt: `receipt_order_${userId}_${course.id}_${Date.now()}`
        };

        const order = await rzp.orders.create(options);
        return res.json({
            success: true,
            testMode: false,
            orderId: order.id,
            amount: options.amount,
            key: keyId
        });

    } catch (err) {
        console.error('Error creating checkout order:', err);
        return res.status(500).json({ success: false, message: 'Payment gateway initialization failed.' });
    }
});

// @desc    Verify Razorpay Signature & record enrollment
// @route   POST /api/payment/verify-signature
// @access  Private (Student only)
router.post('/verify-signature', protect, async (req, res) => {
    const userId = req.session.user.id;
    const { course_id, payment_id, isDemo, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!course_id) {
        return res.status(400).json({ success: false, message: 'Invalid payload.' });
    }

    try {
        let course = null;
        if (db.isFallback()) {
            course = db.mockDb.courses.find(c => c.id === parseInt(course_id));
        } else {
            const courseRes = await db.query("SELECT * FROM courses WHERE id = $1", [parseInt(course_id)]);
            if (courseRes.rows.length > 0) course = courseRes.rows[0];
        }

        if (!course) {
            return res.status(404).json({ success: false, message: 'Course not found.' });
        }

        const price = parseFloat(course.price);

        // A. Sandbox check verification
        if (isDemo) {
            if (db.isFallback()) {
                const newEnrollment = {
                    id: db.mockDb.enrollments.length + 1,
                    user_id: userId,
                    course_id: course.id,
                    payment_id: payment_id || 'pay_demo_' + Date.now(),
                    amount_paid: price,
                    status: 'active',
                    enrolled_at: new Date()
                };
                db.mockDb.enrollments.push(newEnrollment);
            } else {
                const insertQuery = `
                    INSERT INTO enrollments (user_id, course_id, payment_id, amount_paid, status)
                    VALUES ($1, $2, $3, $4, 'active')
                `;
                await db.query(insertQuery, [
                    userId,
                    course.id,
                    payment_id || 'pay_demo_' + Date.now(),
                    price
                ]);
            }

            return res.json({ success: true, message: 'Successfully enrolled in course!' });
        }

        // B. Secure Razorpay Cryptographic Verification
        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        const shasum = crypto.createHmac('sha256', keySecret);
        shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
        const digest = shasum.digest('hex');

        if (digest !== razorpay_signature) {
            return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
        }

        // Signature matches, create permanent enrollment
        if (db.isFallback()) {
            const newEnrollment = {
                id: db.mockDb.enrollments.length + 1,
                user_id: userId,
                course_id: course.id,
                payment_id: razorpay_payment_id,
                amount_paid: price,
                status: 'active',
                enrolled_at: new Date()
            };
            db.mockDb.enrollments.push(newEnrollment);
        } else {
            const insertQuery = `
                INSERT INTO enrollments (user_id, course_id, payment_id, amount_paid, status)
                VALUES ($1, $2, $3, $4, 'active')
            `;
            await db.query(insertQuery, [
                userId,
                course.id,
                razorpay_payment_id,
                price
            ]);
        }

        return res.json({ success: true, message: 'Payment verified! Enrollment successful.' });

    } catch (err) {
        console.error('Error verifying payment signature:', err);
        return res.status(500).json({ success: false, message: 'Server error processing transaction.' });
    }
});

module.exports = router;
