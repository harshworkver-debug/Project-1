const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON');

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, required: true },
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    role: { type: String, enum: ['admin', 'client'], default: 'client' },
    onboarded: { type: Boolean, default: false },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

toJSONPlugin(userSchema, ['passwordHash']);

module.exports = mongoose.model('User', userSchema);
