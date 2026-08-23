const User = require('../models/User');
const { sendEmail } = require('./sendEmail');

const STATUS_MESSAGES = {
  Placed: 'Your order has been placed successfully and is awaiting pickup.',
  'Picked Up': 'Your package has been picked up by our delivery agent.',
  'In Transit': 'Your package is in transit to the destination city.',
  'Out for Delivery': 'Your package is out for delivery and will arrive soon today.',
  Delivered: 'Your package has been delivered successfully.',
  Failed: 'We were unable to deliver your package on this attempt. Please reschedule a new delivery date from your order page.',
  Rescheduled: 'Your delivery has been rescheduled and a new attempt has been arranged.',
};

const notifyCustomer = async (order, status, note) => {
  try {
    const customer = order.customer?.email
      ? order.customer
      : await User.findById(order.customer).select('name email');

    if (!customer?.email) {
      console.warn(`[notify] No customer email found for order ${order.orderNumber}, skipping notification`);
      return;
    }

    const message = STATUS_MESSAGES[status] || `Your order status has been updated to "${status}".`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #2b2b2b;">Order ${order.orderNumber}</h2>
        <p style="font-size: 16px; color: #1a73e8; font-weight: bold;">Status: ${status}</p>
        <p style="font-size: 14px; color: #444;">${message}</p>
        ${note ? `<p style="font-size: 13px; color: #777;">Note: ${note}</p>` : ''}
        <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;" />
        <p style="font-size: 12px; color: #999;">Last-Mile Delivery Tracker</p>
      </div>
    `;

    await sendEmail({
      to: customer.email,
      subject: `Order ${order.orderNumber} - ${status}`,
      html,
    });
  } catch (err) {
    console.error(`[notify] Failed to notify customer for order ${order.orderNumber}:`, err.message);
  }
};

module.exports = { notifyCustomer };