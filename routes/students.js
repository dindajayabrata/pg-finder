const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { Student } = require('../models/mongoose');
const { isStudentAuthenticated } = require('../middleware/auth');
const { parseCSV } = require('../utils/parsers');

// Use shared auth middleware

// GET /students - Display all students (with filters)
router.get('/', async (req, res) => {
    try {
        const filter = { isActive: true };

        // Apply filters if provided
        if (req.query.university) {
            filter.university = { $regex: req.query.university, $options: 'i' };
        }

        if (req.query.lookingFor) {
            filter.lookingFor = req.query.lookingFor;
        }

        if (req.query.gender) {
            filter.gender = req.query.gender;
        }

        // Budget range filter
        if (req.query.maxBudget) {
            filter.budgetMax = { $lte: parseInt(req.query.maxBudget) };
        }

        const students = await Student.find(filter).sort({ createdAt: -1 });

        res.render('students', {
            title: 'Student Profiles',
            students: students,
            filters: req.query
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

// GET /students/new - Display form to add new student
router.get('/new', (req, res) => {
    res.render('students/new', { title: 'Register as Student' });
});

// POST /students - Create new student
router.post('/', [
    // Validation
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('university').trim().notEmpty().withMessage('University is required'),
    body('gender').isIn(['Male', 'Female', 'Other', 'Prefer not to say']).withMessage('Valid gender is required'),
    body('lookingFor').optional().isIn(['PG', 'Flatmate', 'Hostel', 'Any']),
    body('budgetMin').optional().isNumeric().withMessage('Minimum budget must be a number'),
    body('budgetMax').optional().isNumeric().withMessage('Maximum budget must be a number')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('students/new', {
                title: 'Register as Student',
                errors: errors.array(),
                data: req.body
            });
        }

        // Process arrays from form data
        const preferredLocations = req.body.preferredLocations ?
            req.body.preferredLocations.split(',').map(loc => loc.trim()) : [];

        const interests = req.body.interests ?
            req.body.interests.split(',').map(interest => interest.trim()) : [];

        // Create new student
        const student = await Student.create({
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            university: req.body.university,
            course: req.body.course,
            year: req.body.year,
            lookingFor: req.body.lookingFor,
            budgetMin: req.body.budgetMin,
            budgetMax: req.body.budgetMax,
            preferredLocations: preferredLocations,
            bio: req.body.bio,
            interests: interests,
            gender: req.body.gender
        });

        res.redirect('/students');
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

// GET /students/:id - Display student details
router.get('/:id', async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).render('404', { title: 'Student Not Found' });
        }

        res.render('students/show', {
            title: `${student.name}'s Profile`,
            student: student
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

// GET /students/edit - Display form to edit profile (protected)
router.get('/edit', isStudentAuthenticated, async (req, res) => {
    try {
        const student = await Student.findById(req.session.user.id);
        if (!student) {
            req.flash('error', 'Student profile not found');
            return res.redirect('/students');
        }

        res.render('students/edit', {
            title: 'Edit Profile',
            student
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

// PUT /students - Update student profile (protected)
router.post('/edit', isStudentAuthenticated, [
    // Validation
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('university').trim().notEmpty().withMessage('University is required'),
    body('gender').isIn(['Male', 'Female', 'Other', 'Prefer not to say']).withMessage('Valid gender is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('students/edit', {
                title: 'Edit Profile',
                errors: errors.array(),
                student: req.body
            });
        }

        const student = await Student.findById(req.session.user.id);
        if (!student) {
            req.flash('error', 'Student profile not found');
            return res.redirect('/students');
        }

        // Process arrays from form data
        const preferredLocations = parseCSV(req.body.preferredLocations);
        const interests = parseCSV(req.body.interests);

        // Update student
        await student.updateOne({
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            university: req.body.university,
            course: req.body.course,
            year: req.body.year,
            lookingFor: req.body.lookingFor,
            budgetMin: req.body.budgetMin,
            budgetMax: req.body.budgetMax,
            preferredLocations: preferredLocations,
            bio: req.body.bio,
            interests: interests,
            gender: req.body.gender
        });

        req.flash('success', 'Profile updated successfully');
        res.redirect(`/students/${student.id}`);
    } catch (err) {
        console.error(err);
        req.flash('error', 'An error occurred while updating your profile');
        res.redirect('/students/edit');
    }
});

module.exports = router; 