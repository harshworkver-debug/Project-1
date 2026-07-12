const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON');

const { Schema } = mongoose;

const calculatedEmissionSchema = new Schema({
  entryId: { type: Schema.Types.ObjectId, ref: 'Entry', required: true },
  companyId: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
  co2eKg: { type: Number, required: true },
  factorIdUsed: { type: Schema.Types.ObjectId, ref: 'EmissionFactor', required: true },
  calculatedAt: { type: Date, default: Date.now },
});

toJSONPlugin(calculatedEmissionSchema);

module.exports = mongoose.model('CalculatedEmission', calculatedEmissionSchema);
