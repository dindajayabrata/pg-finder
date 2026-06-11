const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { Owner, PG, Message } = require('../models/mongoose');
const { isOwnerAuthenticated } = require('../middleware/auth');
const { parseCSV } = require('../utils/parsers');

// Middleware to check if owner is logged in
// Use shared owner auth middleware

// GET /owners/dashboard - Display owner dashboard
router.get('/dashboard', isOwnerAuthenticated, async (req, res) => {
    try {
        // Get owner profile
        const owner = await Owner.findById(req.session.owner.id);
        if (!owner) {
            req.flash('error', 'Owner not found');
            return res.redirect('/owner/login');
        }

        // Get all PGs belonging to this owner
        const pgs = await PG.find({ ownerId: req.session.owner.id }).sort({ createdAt: -1 });

        // Get unread messages count
        const unreadCount = await Message.countDocuments({
            recipientId: req.session.owner.id,
            recipientType: 'owner',
            isRead: false
        });

        res.render('owners/dashboard', {
            title: 'Owner Dashboard',
            owner,
            pgs,
            unreadCount
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load dashboard');
        res.redirect('/');
    }
});

// GET /owners/profile - Display owner profile form
router.get('/profile', isOwnerAuthenticated, async (req, res) => {
    try {
        const owner = await Owner.findById(req.session.owner.id);
        if (!owner) {
            req.flash('error', 'Owner not found');
            return res.redirect('/owner/login');
        }

        res.render('owners/profile', {
            title: 'Edit Profile',
            owner
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load profile');
        res.redirect('/owners/dashboard');
    }
});

// POST /owners/profile - Update owner profile
router.post('/profile', isOwnerAuthenticated, [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('state').trim().notEmpty().withMessage('State is required'),
    body('pincode').trim().notEmpty().withMessage('Pincode is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('owners/profile', {
                title: 'Edit Profile',
                owner: { ...req.body, id: req.session.owner.id },
                errors: errors.array()
            });
        }

        // Update owner profile
        const owner = await Owner.findById(req.session.owner.id);
        if (!owner) {
            req.flash('error', 'Owner not found');
            return res.redirect('/owner/login');
        }

        // Update fields
        owner.name = req.body.name;
        owner.phone = req.body.phone;
        owner.address = req.body.address;
        owner.city = req.body.city;
        owner.state = req.body.state;
        owner.pincode = req.body.pincode;
        owner.description = req.body.description;

        await owner.save();

        // Update session with new name
        req.session.owner.name = owner.name;

        req.flash('success', 'Profile updated successfully');
        res.redirect('/owners/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to update profile');
        res.redirect('/owners/profile');
    }
});

// GET /owners/pgs/new - Display form to add new PG
router.get('/pgs/new', isOwnerAuthenticated, (req, res) => {
    res.render('owners/pgs/new', {
        title: 'Add New PG',
        formData: {}
    });
});

// POST /owners/pgs - Create new PG
router.post('/pgs', isOwnerAuthenticated, [
    body('name').trim().notEmpty().withMessage('PG name is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('contactPhone').trim().notEmpty().withMessage('Contact phone is required'),
    body('contactEmail').isEmail().withMessage('Valid contact email is required'),
    body('roomType').isIn(['Single', 'Double', 'Triple', 'Dormitory']).withMessage('Valid room type is required'),
    body('gender').isIn(['Male', 'Female', 'Any']).withMessage('Valid gender preference is required'),
    body('availableRooms').isInt({ min: 0 }).withMessage('Valid number of available rooms is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('owners/pgs/new', {
                title: 'Add New PG',
                formData: req.body,
                errors: errors.array()
            });
        }

        // Process arrays from form data
        const amenities = parseCSV(req.body.amenities);

        // Create new PG
        const pg = await PG.create({
            name: req.body.name,
            description: req.body.description,
            price: req.body.price,
            city: req.body.city,
            location: req.body.location,
            address: req.body.address,
            amenities: amenities,
            contactPhone: req.body.contactPhone,
            contactEmail: req.body.contactEmail,
            ownerId: req.session.owner.id,
            roomType: req.body.roomType,
            gender: req.body.gender,
            availableRooms: req.body.availableRooms,
            images: ['default-pg.svg']  // Default image
        });

        req.flash('success', 'PG listing created successfully. It will be reviewed by our team.');
        res.redirect('/owners/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to create PG listing');
        res.render('owners/pgs/new', {
            title: 'Add New PG',
            formData: req.body
        });
    }
});

// GET /owners/pgs/:id/edit - Display form to edit PG
router.get('/pgs/:id/edit', isOwnerAuthenticated, async (req, res) => {
    try {
        const pg = await PG.findOne({ _id: req.params.id, ownerId: req.session.owner.id });

        if (!pg) {
            req.flash('error', 'PG not found or you do not have permission to edit it');
            return res.redirect('/owners/dashboard');
        }

        res.render('owners/pgs/edit', {
            title: 'Edit PG',
            pg
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load PG details');
        res.redirect('/owners/dashboard');
    }
});

// POST /owners/pgs/:id - Update PG
router.post('/pgs/:id', isOwnerAuthenticated, [
    body('name').trim().notEmpty().withMessage('PG name is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
    body('city').trim().notEmpty().withMessage('City is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('contactPhone').trim().notEmpty().withMessage('Contact phone is required'),
    body('contactEmail').isEmail().withMessage('Valid contact email is required'),
    body('roomType').isIn(['Single', 'Double', 'Triple', 'Dormitory']).withMessage('Valid room type is required'),
    body('gender').isIn(['Male', 'Female', 'Any']).withMessage('Valid gender preference is required'),
    body('availableRooms').isInt({ min: 0 }).withMessage('Valid number of available rooms is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('owners/pgs/edit', {
                title: 'Edit PG',
                pg: { ...req.body, id: req.params.id },
                errors: errors.array()
            });
        }

        // Find the PG
        const pg = await PG.findOne({ _id: req.params.id, ownerId: req.session.owner.id });

        if (!pg) {
            req.flash('error', 'PG not found or you do not have permission to edit it');
            return res.redirect('/owners/dashboard');
        }

        // Process arrays from form data
        const amenities = parseCSV(req.body.amenities);

        // Update PG
        pg.name = req.body.name;
        pg.description = req.body.description;
        pg.price = req.body.price;
        pg.city = req.body.city;
        pg.location = req.body.location;
        pg.address = req.body.address;
        pg.amenities = amenities;
        pg.contactPhone = req.body.contactPhone;
        pg.contactEmail = req.body.contactEmail;
        pg.roomType = req.body.roomType;
        pg.gender = req.body.gender;
        pg.availableRooms = req.body.availableRooms;

        // Save changes
        await pg.save();

        req.flash('success', 'PG listing updated successfully');
        res.redirect('/owners/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to update PG listing');
        res.redirect(`/owners/pgs/${req.params.id}/edit`);
    }
});

// POST /owners/pgs/:id/delete - Delete PG
router.post('/pgs/:id/delete', isOwnerAuthenticated, async (req, res) => {
    try {
        const pg = await PG.findOne({ _id: req.params.id, ownerId: req.session.owner.id });

        if (!pg) {
            req.flash('error', 'PG not found or you do not have permission to delete it');
            return res.redirect('/owners/dashboard');
        }

        await pg.deleteOne();

        req.flash('success', 'PG listing deleted successfully');
        res.redirect('/owners/dashboard');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to delete PG listing');
        res.redirect('/owners/dashboard');
    }
});

// GET /owners/messages - View owner messages
router.get('/messages', isOwnerAuthenticated, async (req, res) => {
    try {
        const messages = await Message.find({
            recipientId: req.session.owner.id,
            recipientType: 'owner'
        }).sort({ createdAt: -1 });

        res.render('owners/messages', {
            title: 'Messages',
            messages,
            currentTab: 'inbox'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load messages');
        res.redirect('/owners/dashboard');
    }
});

// GET /owners/messages/sent - View sent messages
router.get('/messages/sent', isOwnerAuthenticated, async (req, res) => {
    try {
        const messages = await Message.find({
            senderId: req.session.owner.id,
            senderType: 'owner'
        }).sort({ createdAt: -1 });

        res.render('owners/messages-sent', {
            title: 'Sent Messages',
            messages,
            currentTab: 'sent'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load sent messages');
        res.redirect('/owners/messages');
    }
});

// GET /owners/messages/:id - View message details
router.get('/messages/:id', isOwnerAuthenticated, async (req, res) => {
    try {
        const message = await Message.findOne({
            _id: req.params.id,
            $or: [
                { recipientId: req.session.owner.id, recipientType: 'owner' },
                { senderId: req.session.owner.id, senderType: 'owner' }
            ]
        });

        if (!message) {
            req.flash('error', 'Message not found');
            return res.redirect('/owners/messages');
        }

        // Mark message as read if owner is recipient
        if (message.recipientId === req.session.owner.id &&
            message.recipientType === 'owner' &&
            !message.isRead) {
            message.isRead = true;
            message.readAt = new Date();
            await message.save();
        }

        res.render('owners/message-view', {
            title: 'View Message',
            message,
            currentTab: message.senderId === req.session.owner.id ? 'sent' : 'inbox'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load message');
        res.redirect('/owners/messages');
    }
});

// POST /owners/messages/:id/reply - Reply to a message
router.post('/messages/:id/reply', isOwnerAuthenticated, [
    body('content').trim().notEmpty().withMessage('Reply content is required')
], async (req, res) => {
    try {
        // Validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.flash('error', errors.array()[0].msg);
            return res.redirect(`/owners/messages/${req.params.id}`);
        }

        // Find original message
        const originalMessage = await Message.findOne({
            _id: req.params.id,
            recipientId: req.session.owner.id,
            recipientType: 'owner'
        });

        if (!originalMessage) {
            req.flash('error', 'Original message not found');
            return res.redirect('/owners/messages');
        }

        // Create reply
        await Message.create({
            subject: `Re: ${originalMessage.subject}`,
            content: req.body.content,
            senderId: req.session.owner.id,
            senderType: 'owner',
            senderName: req.session.owner.name,
            recipientId: originalMessage.senderId,
            recipientType: originalMessage.senderType,
            recipientName: originalMessage.senderName,
            pgId: originalMessage.pgId,
            pgName: originalMessage.pgName
        });

        req.flash('success', 'Reply sent successfully');
        res.redirect('/owners/messages/sent');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to send reply');
        res.redirect(`/owners/messages/${req.params.id}`);
    }
});

module.exports = router; 