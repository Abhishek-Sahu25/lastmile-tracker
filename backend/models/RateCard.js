const mongoose = require('mongoose');

// One active RateCard per orderType ('B2B' | 'B2C').
// All numbers are admin-configurable — nothing is hardcoded in the
// rate calculation engine, it always reads from here.
const rateCardSchema = new mongoose.Schema(
  {
    orderType: {
      type: String,
      enum: ['B2B', 'B2C'],
      required: true,
      unique: true, // one rate card per order type
    },

    // Base charge applied to every order regardless of weight
    baseCharge: { type: Number, required: true, default: 0 },

    // Per-kg rate when pickup zone === drop zone
    intraZoneRatePerKg: { type: Number, required: true },

    // Per-kg rate when pickup zone !== drop zone
    interZoneRatePerKg: { type: Number, required: true },

    // Minimum billable weight in kg (e.g. even a 0.2kg parcel bills as 0.5kg)
    minBillableWeightKg: { type: Number, default: 0.5 },

    // COD surcharge for this order type — can be a flat fee, a percentage, or both
    codSurcharge: {
      flatFee: { type: Number, default: 0 },
      percentageOfCharge: { type: Number, default: 0 }, // e.g. 2 = 2%
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RateCard', rateCardSchema);