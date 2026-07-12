const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON');

const { Schema } = mongoose;

const entrySchema = new Schema(
  {
    companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    enteredByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scope: { type: String, enum: ['scope_1', 'scope_2', 'scope_3'], required: true },
    category: { type: String, required: true },
    subType: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, required: true },
    entryDate: { type: String, required: true },
    reportingMonth: { type: Number, required: true },
    reportingYear: { type: Number, required: true },
    notes: { type: String, default: '' },
    correctsEntryId: { type: Schema.Types.ObjectId, ref: 'Entry', default: null },
    lockedAt: { type: Date, required: true },
    unlinked: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

entrySchema.index({ companyId: 1 });
entrySchema.index({ companyId: 1, reportingYear: 1, reportingMonth: 1 });

toJSONPlugin(entrySchema);

module.exports = mongoose.model('Entry', entrySchema);
