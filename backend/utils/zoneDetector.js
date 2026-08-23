const Zone = require('../models/Zone');

/**
 * Given a pincode, finds and returns the Zone document it belongs to.
 * Throws an error (with a clear message) if no zone is mapped to it,
 * since an order cannot be priced without a resolved zone.
 *
 * @param {string} pincode
 * @returns {Promise<import('mongoose').Document>} Zone document
 */
const detectZoneByPincode = async (pincode) => {
  if (!pincode) {
    throw new Error('Pincode is required for zone detection');
  }

  const zone = await Zone.findOne({ pincodes: pincode.trim(), isActive: true });

  if (!zone) {
    throw new Error(
      `No zone is configured for pincode ${pincode}. Please contact admin to map this pincode to a zone.`
    );
  }

  return zone;
};

module.exports = { detectZoneByPincode };