const express = require('express');
const router = express.Router();
const { PG, Student } = require('../models/mongoose');

// Home Page
router.get('/', async (req, res) => {
    try {
        const featuredPgs = await PG.find({ isFeatured: true }).limit(6);

        const recentStudents = await Student.find({ isActive: true }).sort({ createdAt: -1 }).limit(4);

        res.render('index', {
            title: 'Home - Find PGs and Student Roommates',
            featuredPgs,
            recentStudents
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

// Contact Page
router.get('/contact', (req, res) => {
    res.render('contact', { title: 'Contact Us', message: req.query.message }); // Allow passing a message
});

// Handle Contact Form Submission
router.post('/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;
    try {
        // Here you can add logic to send an email to the admin or save the message to a database.
        console.log(`Contact form submitted: Name=${name}, Email=${email}, Subject=${subject}, Message=${message}`);
        res.redirect('/contact?message=Your message has been sent successfully!'); // Redirect with success message
    } catch (error) {
        console.error('Error sending contact form:', error);
        res.redirect('/contact?message=An error occurred while sending your message.'); // Redirect with error message
    }
});

// About Us Page
router.get('/about', (req, res) => {
    res.render('about', { title: 'About Us' });
});

// FAQ Page
router.get('/faq', (req, res) => {
    res.render('faq', { title: 'Frequently Asked Questions' });
});

// Terms of Service Page
router.get('/terms', (req, res) => {
    res.render('terms', { title: 'Terms of Service' });
});

// Privacy Policy Page
router.get('/privacy', (req, res) => {
    res.render('privacy', { title: 'Privacy Policy' });
});

// Search functionality for PGs
router.get('/search', async (req, res) => {
    const { query } = req.query;
    if (!query) {
        return res.redirect('/'); // Redirect to homepage if no query
    }

    try {
        const results = await PG.find({
            isActive: true,
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { location: { $regex: query, $options: 'i' } },
                { city: { $regex: query, $options: 'i' } }
            ]
        });

        res.render('search', { title: `Search Results for "${query}"`, results, query });
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

// Student search functionality.
router.get('/studentSearch', async (req, res) => {
    const { query } = req.query;
    if (!query) {
        return res.redirect('/'); // Redirect to homepage if no query
    }

    try {
        const results = await Student.find({
            isActive: true,
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { university: { $regex: query, $options: 'i' } },
                { course: { $regex: query, $options: 'i' } }
            ]
        });

        res.render('studentSearch', { title: `Search Results for "${query}"`, results, query });
    } catch (err) {
        console.error(err);
        res.status(500).render('500', { title: 'Server Error' });
    }
});

module.exports = router;