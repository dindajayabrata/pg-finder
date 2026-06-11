const mongoose = require('mongoose');

const pgSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    city: { type: String, required: true, trim: true, index: true },
    location: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    amenities: [{ type: String, trim: true }],
    images: [{ type: String, trim: true }],
    contactPhone: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, trim: true, lowercase: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner' },
    roomType: { type: String, enum: ['Single', 'Double', 'Triple', 'Dormitory'], default: 'Single' },
    gender: { type: String, enum: ['Male', 'Female', 'Any'], default: 'Any' },
    availableRooms: { type: Number, default: 1 },
    isApproved: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false }
}, { timestamps: true });

pgSchema.index({ name: 'text', description: 'text', amenities: 'text' });
pgSchema.index({ price: 1 });
pgSchema.index({ city: 1, price: 1 });

module.exports = mongoose.model('PG', pgSchema);


