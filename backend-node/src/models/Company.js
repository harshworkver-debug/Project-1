const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON');

const { Schema } = mongoose;

const companySchema = new Schema(
  {
    name: { type: String, required: true },
    industryType: { type: String, default: 'Manufacturing' },
    location: { type: String, default: '' },
    contactEmail: { type: String, required: true },
    contactPerson: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

toJSONPlugin(companySchema);

module.exports = mongoose.model('Company', companySchema);
