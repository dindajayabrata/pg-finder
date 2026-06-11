const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { Message, Student, PG } = require('../models/mongoose');

const { isStudentAuthenticated } = require('../middleware/auth');

// GET /messages - Display inbox
router.get('/', isStudentAuthenticated, async (req, res) => {
    try {
        const messages = await Message.find({
            recipientId: req.session.user.id,
            recipientType: 'student'
        }).sort({ createdAt: -1 });

        res.render('messages/inbox', {
            title: 'My Messages',
            messages,
            currentTab: 'inbox'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load messages');
        res.redirect('/');
    }
});

// GET /messages/sent - Display sent messages
router.get('/sent', isStudentAuthenticated, async (req, res) => {
    try {
        const messages = await Message.find({
            senderId: req.session.user.id,
            senderType: 'student'
        }).sort({ createdAt: -1 });

        res.render('messages/sent', {
            title: 'Sent Messages',
            messages,
            currentTab: 'sent'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load sent messages');
        res.redirect('/messages');
    }
});

// GET /messages/new - Display form to compose new message
router.get('/new/:pgId?', isStudentAuthenticated, async (req, res) => {
    try {
        let pg = null;
        if (req.params.pgId) {
            pg = await PG.findById(req.params.pgId);
            if (!pg) {
                req.flash('error', 'PG not found');
                return res.redirect('/pgs/listings');
            }
        }

        res.render('messages/compose', {
            title: 'New Message',
            pg,
            currentTab: 'compose'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load message form');
        res.redirect('/messages');
    }
});

// POST /messages - Send a new message
router.post('/', isStudentAuthenticated, [
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('content').trim().notEmpty().withMessage('Message content is required'),
    body('pgId').optional().isNumeric().withMessage('Invalid PG ID')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render('messages/compose', {
                title: 'New Message',
                errors: errors.array(),
                formData: req.body,
                currentTab: 'compose'
            });
        }

        // Get PG info if pgId is provided
        let pg = null;
        if (req.body.pgId) {
            pg = await PG.findById(req.body.pgId);
            if (!pg) {
                req.flash('error', 'PG not found');
                return res.redirect('/messages/new');
            }
        }

        // Create the message
        await Message.create({
            subject: req.body.subject,
            content: req.body.content,
            senderId: req.session.user.id,
            senderType: 'student',
            senderName: req.session.user.name,
            recipientId: pg ? pg.id : req.body.recipientId, // If PG exists, use its ID
            recipientType: 'owner', // Default to 'owner' for now
            recipientName: pg ? pg.name : req.body.recipientName,
            pgId: pg ? pg.id : null,
            pgName: pg ? pg.name : null
        });

        req.flash('success', 'Message sent successfully');
        res.redirect('/messages/sent');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to send message');
        res.redirect('/messages/new');
    }
});

// GET /messages/:id - View a message
router.get('/:id', isStudentAuthenticated, async (req, res) => {
    try {
        const message = await Message.findOne({
            _id: req.params.id,
            $or: [
                { recipientId: req.session.user.id, recipientType: 'student' },
                { senderId: req.session.user.id, senderType: 'student' }
            ]
        });

        if (!message) {
            req.flash('error', 'Message not found');
            return res.redirect('/messages');
        }

        // Mark message as read if user is the recipient
        if (message.recipientId === req.session.user.id &&
            message.recipientType === 'student' &&
            !message.isRead) {
            message.isRead = true;
            message.readAt = new Date();
            await message.save();
        }

        res.render('messages/view', {
            title: 'View Message',
            message,
            currentTab: message.senderId === req.session.user.id ? 'sent' : 'inbox'
        });
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to load message');
        res.redirect('/messages');
    }
});

// POST /messages/:id/reply - Reply to a message
router.post('/:id/reply', isStudentAuthenticated, [
    body('content').trim().notEmpty().withMessage('Reply content is required')
], async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.flash('error', errors.array()[0].msg);
            return res.redirect(`/messages/${req.params.id}`);
        }

        // Find the original message
        const originalMessage = await Message.findOne({
            _id: req.params.id,
            recipientId: req.session.user.id,
            recipientType: 'student'
        });

        if (!originalMessage) {
            req.flash('error', 'Original message not found');
            return res.redirect('/messages');
        }

        // Create the reply message
        await Message.create({
            subject: `Re: ${originalMessage.subject}`,
            content: req.body.content,
            senderId: req.session.user.id,
            senderType: 'student',
            senderName: req.session.user.name,
            recipientId: originalMessage.senderId,
            recipientType: originalMessage.senderType,
            recipientName: originalMessage.senderName,
            pgId: originalMessage.pgId,
            pgName: originalMessage.pgName
        });

        req.flash('success', 'Reply sent successfully');
        res.redirect('/messages/sent');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to send reply');
        res.redirect('/messages');
    }
});

// DELETE /messages/:id - Delete a message
router.post('/:id/delete', isStudentAuthenticated, async (req, res) => {
    try {
        const message = await Message.findOne({
            _id: req.params.id,
            $or: [
                { recipientId: req.session.user.id, recipientType: 'student' },
                { senderId: req.session.user.id, senderType: 'student' }
            ]
        });

        if (!message) {
            req.flash('error', 'Message not found');
            return res.redirect('/messages');
        }

        await message.deleteOne();

        req.flash('success', 'Message deleted successfully');
        if (req.body.returnTo === 'sent') {
            res.redirect('/messages/sent');
        } else {
            res.redirect('/messages');
        }
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to delete message');
        res.redirect('/messages');
    }
});

module.exports = router; 