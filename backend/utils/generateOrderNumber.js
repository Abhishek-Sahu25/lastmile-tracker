const Order = require('../models/Order');

/**
 * Generates a human-readable, sequential order number like LM-000123.
 * Uses the current count of orders + 1. Not perfectly race-proof under
 * extremely high concurrency, but fine for this scale; the unique index
 * on Order.orderNumber will reject a rare collision and the caller can retry.
 */
const generateOrderNumber = async () => {
  const count = await Order.countDocuments();
  const next = count + 1;
  return `LM-${String(next).padStart(6, '0')}`;
};

module.exports = { generateOrderNumber };