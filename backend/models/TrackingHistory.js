const mongoose = require('mongoose');

// Append-only. We NEVER update or delete documents in this collection —
// every status change on an order creates a new entry here, giving us
// a full immutable audit trail.
const trackingHistorySchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    status: {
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
      required: true,
    },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedByRole: { type: String, enum: ['customer', 'delivery_agent', 'admin', 'system'] },
    note: { type: String, trim: true }, // e.g. failure reason, reschedule note
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false } // we manage our own `timestamp`, no updatedAt needed (immutable)
);

// Prevent accidental updates in app code (defense in depth — enforced at controller level too)
trackingHistorySchema.pre('findOneAndUpdate', function (next) {
  next(new Error('TrackingHistory is immutable and cannot be updated.'));
});

module.exports = mongoose.model('TrackingHistory', trackingHistorySchema);