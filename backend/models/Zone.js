const mongoose = require('mongoose');

// Admin creates zones (e.g. "Zone North", "Zone South") and assigns
// pincodes/areas to each zone. This is what "zone detection" looks up
// against when an order is created.
const zoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },

    // pincodes belonging to this zone -> used for pickup/drop zone detection
    pincodes: [{ type: String, trim: true, index: true }],

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Zone', zoneSchema);