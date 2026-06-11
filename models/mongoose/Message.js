const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    subject: { type: String, required: true },
    content: { type: String, required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, required: true },
    senderType: { type: String, enum: ['student', 'owner', 'admin'], required: true },
    senderName: { type: String, required: true },
    recipientId: { type: mongoose.Schema.Types.ObjectId, required: true },
    recipientType: { type: String, enum: ['student', 'owner', 'admin'], required: true },
    recipientName: { type: String, required: true },
    pgId: { type: mongoose.Schema.Types.ObjectId, ref: 'PG' },
    pgName: { type: String },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date }
}, { timestamps: true });

messageSchema.index({ senderId: 1, senderType: 1 });
messageSchema.index({ recipientId: 1, recipientType: 1 });
messageSchema.index({ pgId: 1 });
messageSchema.index({ isRead: 1 });

module.exports = mongoose.model('Message', messageSchema);


