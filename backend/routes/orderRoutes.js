const express = require('express');
const router = express.Router();
const {
  previewCharge,
  createOrder,
  assignAgentManually,
  autoAssignAgent,
  listOrders,
  getOrderById,
  updateOrderStatus,
  rescheduleOrder,
  deleteOrder,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

// Preview charge before confirming - customer or admin (admin previewing on behalf of customer)
router.post('/preview-charge', protect, authorize('customer', 'admin'), previewCharge);

// Create order - customer (for self) or admin (on behalf of customer)
router.post('/', protect, authorize('customer', 'admin'), createOrder);

// List orders - role-based visibility handled inside controller (customer/agent/admin)
router.get('/', protect, listOrders);

// Get single order + full tracking history
router.get('/:id', protect, getOrderById);

// Assignment - admin only
router.patch('/:id/assign', protect, authorize('admin'), assignAgentManually);
router.patch('/:id/auto-assign', protect, authorize('admin'), autoAssignAgent);

// Status update - agent (assigned only, follows lifecycle) or admin (override, any status)
router.patch('/:id/status', protect, authorize('delivery_agent', 'admin'), updateOrderStatus);

// Reschedule after failed delivery - customer only
router.patch('/:id/reschedule', protect, authorize('customer'), rescheduleOrder);

// Delete an order - admin only, the ONLY role that can ever delete an order
router.delete('/:id', protect, authorize('admin'), deleteOrder);

module.exports = router;