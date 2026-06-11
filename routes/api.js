const express = require('express');
const router = express.Router();
const { PG, Student } = require('../models/mongoose');

// PG API endpoints
router.get('/pgs', async (req, res) => {
    try {
        const pgs = await PG.find();
        res.json(pgs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/pgs/search', async (req, res) => {
    try {
        const { q, city, minPrice, maxPrice } = req.query;
        const filter = {};

        if (q) {
            filter.$or = [
                { name: { $regex: q, $options: 'i' } },
                { description: { $regex: q, $options: 'i' } }
            ];
        }

        if (city) filter.city = { $regex: city, $options: 'i' };

        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseFloat(minPrice);
            if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        }

        const pgs = await PG.find(filter);
        res.json(pgs);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Student API endpoints
router.get('/students', async (req, res) => {
    try {
        const students = await Student.find({ isActive: true });
        res.json(students);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/students/search', async (req, res) => {
    try {
        const { q, university, lookingFor, gender, maxBudget } = req.query;
        const filter = { isActive: true };

        if (q) {
            filter.$or = [
                { name: { $regex: q, $options: 'i' } },
                { university: { $regex: q, $options: 'i' } },
                { course: { $regex: q, $options: 'i' } },
                { bio: { $regex: q, $options: 'i' } }
            ];
        }

        if (university) filter.university = { $regex: university, $options: 'i' };
        if (lookingFor) filter.lookingFor = lookingFor;
        if (gender) filter.gender = gender;

        if (maxBudget) {
            filter.budgetMax = { $lte: parseFloat(maxBudget) };
        }

        const students = await Student.find(filter);
        res.json(students);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/students/:id', async (req, res) => {
    try {
        const student = await Student.findById(req.params.id);
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        res.json(student);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/contact', async (req, res) => {
    try {
        // Log the complete request body including the subject field
        console.log('Contact form submission:', req.body);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
