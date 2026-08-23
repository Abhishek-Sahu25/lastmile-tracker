const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true }, // human-readable e.g. LM-000123

    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set if admin placed it on customer's behalf

    pickupAddress: { type: addressSchema, required: true },
    dropAddress: { type: addressSchema, required: true },

    pickupZone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
    dropZone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },

    package: {
      lengthCm: { type: Number, required: true },
      breadthCm: { type: Number, required: true },
      heightCm: { type: Number, required: true },
      actualWeightKg: { type: Number, required: true },
      volumetricWeightKg: { type: Number, required: true }, // computed = (L*B*H)/5000
      billableWeightKg: { type: Number, required: true }, // computed = max(actual, volumetric, minBillable)
    },

    orderType: { type: String, enum: ['B2B', 'B2C'], required: true },
    paymentType: { type: String, enum: ['Prepaid', 'COD'], required: true },

    charge: {
      baseCharge: Number,
      weightCharge: Number,
      codSurcharge: Number,
      totalCharge: { type: Number, required: true },
      rateCardUsed: { type: mongoose.Schema.Types.ObjectId, ref: 'RateCard' },
      isIntraZone: Boolean, // true = pickup & drop in same zone
    },

    assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignmentType: { type: String, enum: ['manual', 'auto', null], default: null },

    currentStatus: {
      type: String,
      enum: [
        'Placed',
        'Picked Up',
        'In Transit',
        'Out for Delivery',
        'Delivered',
        'Failed',
        'Rescheduled',
      ],
      default: 'Placed',
    },

    // Populated when a delivery attempt fails and customer reschedules
    reschedule: {
      isRescheduled: { type: Boolean, default: false },
      newDeliveryDate: { type: Date },
      reason: { type: String },
      previousFailureNote: { type: String },
    },

    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

orderSchema.index({ currentStatus: 1 });
orderSchema.index({ pickupZone: 1, dropZone: 1 });
orderSchema.index({ assignedAgent: 1 });

module.exports = mongoose.model('Order', orderSchema);