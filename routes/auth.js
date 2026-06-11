const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const { Student } = require('../models/mongoose');

// Login Page
router.get('/login', (req, res) => {
    res.render('students/login', { title: 'Student Login' });
});

// Registration Page
router.get('/register', (req, res) => {
    res.render('students/register', { title: 'Student Registration' });
});

// Register Student
router.post('/register', [
    // Validation
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required')
        .custom(async value => {
            const existingUser = await Student.findOne({ email: value });
            if (existingUser) {
                throw new Error('Email is already registered');
            }
            return true;
        }),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('confirmPassword').custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error('Passwords do not match');
        }
        return true;
    }),
    body('university').trim().notEmpty().withMessage('University is required'),
    body('gender').isIn(['Male', 'Female', 'Other', 'Prefer not to say']).withMessage('Valid gender is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('students/register', {
                title: 'Student Registration',
                errors: errors.array(),
                data: req.body
            });
        }

        // Process arrays from form data
        const { parseCSV } = require('../utils/parsers');
        const preferredLocations = parseCSV(req.body.preferredLocations);

        // Create new student with password
        const student = await Student.create({
            name: req.body.name,
            email: req.body.email,
            password: req.body.password,
            phone: req.body.phone,
            university: req.body.university,
            course: req.body.course,
            year: req.body.year,
            gender: req.body.gender,
            preferredLocations: preferredLocations
        });

        // Set session & redirect
        req.session.user = {
            id: student.id,
            name: student.name,
            email: student.email
        };

        req.flash('success', 'Registration successful! You are now logged in.');
        res.redirect('/students');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred during registration');
        res.status(500).render('students/register', {
            title: 'Student Registration',
            data: req.body
        });
    }
});

// Login Process
router.post('/login', [
    body('email').trim().isEmail().withMessage('Please enter a valid email'),
    body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('students/login', {
                title: 'Student Login',
                error: errors.array()[0].msg
            });
        }

        // Find student by email
        const student = await Student.findOne({ email: req.body.email });
        if (!student) {
            req.flash('error', 'Invalid email or password');
            return res.render('students/login', { title: 'Student Login' });
        }

        // Check if password exists and is valid
        if (!student.password) {
            req.flash('error', 'Please reset your password to continue');
            return res.render('students/login', { title: 'Student Login' });
        }

        // Check password
        const isMatch = await student.comparePassword(req.body.password);
        if (!isMatch) {
            req.flash('error', 'Invalid email or password');
            return res.render('students/login', { title: 'Student Login' });
        }

        // Update last login time
        student.lastLogin = new Date();
        await student.save();

        // Set session and redirect
        req.session.user = {
            id: student.id,
            name: student.name,
            email: student.email
        };

        req.flash('success', 'You are now logged in');
        res.redirect('/students');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred during login');
        res.status(500).render('students/login', { title: 'Student Login' });
    }
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error('Error destroying session:', err);
            return res.redirect('/');
        }
        res.redirect('/auth/login');
    });
});

// Forgot password page
router.get('/forgot-password', (req, res) => {
    res.render('students/forgot-password', { title: 'Forgot Password' });
});

// Forgot password process
router.post('/forgot-password', [
    body('email').trim().isEmail().withMessage('Please enter a valid email')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('students/forgot-password', {
                title: 'Forgot Password',
                error: errors.array()[0].msg
            });
        }

        const student = await Student.findOne({ email: req.body.email });
        if (!student) {
            req.flash('success', 'If your email is registered, you will receive password reset instructions');
            return res.redirect('/auth/login');
        }

        // Generate reset token
        const token = jwt.sign({ id: student.id }, process.env.SESSION_SECRET, { expiresIn: '1h' });

        // Save token and expiration to database
        student.resetPasswordToken = token;
        student.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await student.save();

        // TODO: Send reset email (in a real app)
        // For now, just flash a message with the reset link
        const resetUrl = `${req.protocol}://${req.get('host')}/auth/reset-password/${token}`;

        req.flash('success', `Password reset instructions sent. For demo purposes, here's your reset link: ${resetUrl}`);
        res.redirect('/auth/login');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while processing your request');
        res.redirect('/auth/forgot-password');
    }
});

// Reset password page
router.get('/reset-password/:token', async (req, res) => {
    try {
        const student = await Student.findOne({
            resetPasswordToken: req.params.token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!student) {
            req.flash('error', 'Password reset token is invalid or has expired');
            return res.redirect('/auth/forgot-password');
        }

        res.render('students/reset-password', {
            title: 'Reset Password',
            token: req.params.token
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while processing your request');
        res.redirect('/auth/forgot-password');
    }
});

// Reset password process
router.post('/reset-password/:token', [
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('confirmPassword').custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error('Passwords do not match');
        }
        return true;
    })
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('students/reset-password', {
                title: 'Reset Password',
                token: req.params.token,
                error: errors.array()[0].msg
            });
        }

        const student = await Student.findOne({
            resetPasswordToken: req.params.token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!student) {
            req.flash('error', 'Password reset token is invalid or has expired');
            return res.redirect('/auth/forgot-password');
        }

        // Update password and clear reset token
        student.password = req.body.password;
        student.resetPasswordToken = null;
        student.resetPasswordExpires = null;
        await student.save();

        req.flash('success', 'Your password has been updated! You can now log in with your new password.');
        res.redirect('/auth/login');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while processing your request');
        res.redirect('/auth/forgot-password');
    }
});

module.exports = router; 