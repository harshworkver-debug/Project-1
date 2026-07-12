const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON');

const { Schema } = mongoose;

const emissionFactorSchema = new Schema(
  {
    scope: { type: String, enum: ['scope_1', 'scope_2', 'scope_3'], required: true },
    category: { type: String, required: true },
    subType: { type: String, required: true },
    unit: { type: String, required: true },
    co2eFactor: { type: Number, required: true },
    source: { type: String, required: true },
    versionYear: { type: String, required: true },
    verifiedDate: { type: String, default: null },
    isProxyData: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

emissionFactorSchema.index({ scope: 1, subType: 1 }, { unique: true });

toJSONPlugin(emissionFactorSchema);

module.exports = mongoose.model('EmissionFactor', emissionFactorSchema);
