const User = require('../models/User');

/**
 * Zone-based auto-assignment (no GPS): finds delivery agents who
 *  - are role 'delivery_agent'
 *  - have agentProfile.isAvailable === true
 *  - have the order's pickupZone in their agentProfile.servingZones
 * Among matches, picks the one with the fewest currently-active orders
 * (activeOrderCount) - a simple load-balancing tiebreaker so agents in
 * the same zone don't get stacked unevenly.
 *
 * @param {ObjectId|string} pickupZoneId
 * @returns {Promise<import('mongoose').Document|null>} the chosen agent, or null if none available
 */
const findNearestAvailableAgent = async (pickupZoneId) => {
  const candidates = await User.find({
    role: 'delivery_agent',
    'agentProfile.isAvailable': true,
    'agentProfile.servingZones': pickupZoneId,
  }).sort({ 'agentProfile.activeOrderCount': 1 }); // fewest active orders first

  return candidates.length > 0 ? candidates[0] : null;
};

module.exports = { findNearestAvailableAgent };