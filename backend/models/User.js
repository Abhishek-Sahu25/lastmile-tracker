const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // hashed
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ['customer', 'delivery_agent', 'admin'],
      default: 'customer',
      required: true,
    },

    // --- Fields only relevant when role === 'delivery_agent' ---
    agentProfile: {
      isAvailable: { type: Boolean, default: true },
      servingZones: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Zone' }],
      currentLocation: {
        lat: { type: Number },
        lng: { type: Number },
      },
      // how many active (not yet Delivered/Failed) orders this agent currently holds
      activeOrderCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);