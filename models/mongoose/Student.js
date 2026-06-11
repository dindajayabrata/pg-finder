const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const studentSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: false },
    phone: { type: String, trim: true },
    university: { type: String, required: true, trim: true, index: true },
    course: { type: String, trim: true },
    year: { type: Number, min: 1, max: 5 },
    lookingFor: { type: String, enum: ['PG', 'Flatmate', 'Hostel', 'Any'], default: 'Any' },
    budgetMin: { type: Number, min: 0 },
    budgetMax: { type: Number, min: 0 },
    preferredLocations: [{ type: String, trim: true }],
    bio: { type: String, trim: true },
    interests: [{ type: String, trim: true }],
    gender: { type: String, enum: ['Male', 'Female', 'Other', 'Prefer not to say'], required: true },
    avatar: { type: String, default: 'default-student.svg' },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date }
}, { timestamps: true });

// Text indexes
studentSchema.index({ name: 'text', bio: 'text', university: 'text', course: 'text' });

// Password hashing hooks
studentSchema.pre('save', async function (next) {
    if (!this.isModified('password') || !this.password) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Instance methods
studentSchema.methods.comparePassword = async function (candidatePassword) {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('Student', studentSchema);


