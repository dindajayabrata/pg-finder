const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const { Owner } = require('../models/mongoose');

// Login Page
router.get('/login', (req, res) => {
    res.render('owners/login', { title: 'Owner Login' });
});

// Registration Page
router.get('/register', (req, res) => {
    res.render('owners/register', { title: 'Owner Registration' });
});

// Register Owner
router.post('/register', [
    // Validation
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required')
        .custom(async value => {
            const existingUser = await Owner.findOne({ email: value });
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
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('state').trim().notEmpty().withMessage('State is required'),
    body('pincode').trim().notEmpty().withMessage('Pincode is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('owners/register', {
                title: 'Owner Registration',
                errors: errors.array(),
                data: req.body
            });
        }

        // Create new owner with password
        const owner = await Owner.create({
            name: req.body.name,
            email: req.body.email,
            password: req.body.password,
            phone: req.body.phone,
            address: req.body.address,
            city: req.body.city,
            state: req.body.state,
            pincode: req.body.pincode,
            description: req.body.description
        });

        // Set session & redirect
        req.session.owner = {
            id: owner.id,
            name: owner.name,
            email: owner.email
        };

        req.flash('success', 'Registration successful! You are now logged in.');
        res.redirect('/owners/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred during registration');
        res.status(500).render('owners/register', {
            title: 'Owner Registration',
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
            return res.status(400).render('owners/login', {
                title: 'Owner Login',
                error: errors.array()[0].msg
            });
        }

        // Find owner by email
        const owner = await Owner.findOne({ email: req.body.email });
        if (!owner) {
            req.flash('error', 'Invalid email or password');
            return res.render('owners/login', { title: 'Owner Login' });
        }

        // Check if password exists and is valid
        if (!owner.password) {
            req.flash('error', 'Please reset your password to continue');
            return res.render('owners/login', { title: 'Owner Login' });
        }

        // Check password
        const isMatch = await owner.comparePassword(req.body.password);
        if (!isMatch) {
            req.flash('error', 'Invalid email or password');
            return res.render('owners/login', { title: 'Owner Login' });
        }

        // Update last login time
        owner.lastLogin = new Date();
        await owner.save();

        // Set session and redirect
        req.session.owner = {
            id: owner.id,
            name: owner.name,
            email: owner.email
        };

        req.flash('success', 'You are now logged in');
        res.redirect('/owners/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred during login');
        res.status(500).render('owners/login', { title: 'Owner Login' });
    }
});

// Logout
router.get('/logout', (req, res) => {
    req.session.owner = null;
    req.flash('success', 'You are now logged out');
    res.redirect('/owner/login');
});

// Forgot password page
router.get('/forgot-password', (req, res) => {
    res.render('owners/forgot-password', { title: 'Forgot Password' });
});

// Forgot password process
router.post('/forgot-password', [
    body('email').trim().isEmail().withMessage('Please enter a valid email')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('owners/forgot-password', {
                title: 'Forgot Password',
                error: errors.array()[0].msg
            });
        }

        const owner = await Owner.findOne({ where: { email: req.body.email } });
        if (!owner) {
            req.flash('success', 'If your email is registered, you will receive password reset instructions');
            return res.redirect('/owner/login');
        }

        // Generate reset token
        const token = jwt.sign({ id: owner.id }, process.env.SESSION_SECRET, { expiresIn: '1h' });

        // Save token and expiration to database
        owner.resetPasswordToken = token;
        owner.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await owner.save();

        // TODO: Send reset email (in a real app)
        // For now, just flash a message with the reset link
        const resetUrl = `${req.protocol}://${req.get('host')}/owner/reset-password/${token}`;

        req.flash('success', `Password reset instructions sent. For demo purposes, here's your reset link: ${resetUrl}`);
        res.redirect('/owner/login');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while processing your request');
        res.redirect('/owner/forgot-password');
    }
});

// Reset password page
router.get('/reset-password/:token', async (req, res) => {
    try {
        const owner = await Owner.findOne({
            resetPasswordToken: req.params.token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!owner) {
            req.flash('error', 'Password reset token is invalid or has expired');
            return res.redirect('/owner/forgot-password');
        }

        res.render('owners/reset-password', {
            title: 'Reset Password',
            token: req.params.token
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while processing your request');
        res.redirect('/owner/forgot-password');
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
            return res.status(400).render('owners/reset-password', {
                title: 'Reset Password',
                token: req.params.token,
                error: errors.array()[0].msg
            });
        }

        const owner = await Owner.findOne({
            resetPasswordToken: req.params.token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!owner) {
            req.flash('error', 'Password reset token is invalid or has expired');
            return res.redirect('/owner/forgot-password');
        }

        // Update password and clear reset token
        owner.password = req.body.password;
        owner.resetPasswordToken = null;
        owner.resetPasswordExpires = null;
        await owner.save();

        req.flash('success', 'Your password has been updated! You can now log in with your new password.');
        res.redirect('/owner/login');
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while processing your request');
        res.redirect('/owner/forgot-password');
    }
});

module.exports = router; 