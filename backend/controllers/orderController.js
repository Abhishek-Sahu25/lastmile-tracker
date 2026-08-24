const Order = require('../models/Order');
const User = require('../models/User');
const TrackingHistory = require('../models/TrackingHistory');
const { detectZoneByPincode } = require('../utils/zoneDetector');
const { calculateCharge, calculateVolumetricWeight, calculateBillableWeight } = require('../utils/rateCalculator');
const { generateOrderNumber } = require('../utils/generateOrderNumber');
const { findNearestAvailableAgent } = require('../utils/autoAssign');
const { notifyCustomer } = require('../utils/notify');

// Defines which status an order is allowed to move to next, for agents.
// Admin can override to ANY status regardless of this map (per spec:
// "Admin can view all orders... and override any order status").
const VALID_TRANSITIONS = {
  Placed: ['Picked Up'],
  'Picked Up': ['In Transit'],
  'In Transit': ['Out for Delivery'],
  'Out for Delivery': ['Delivered', 'Failed'],
  Delivered: [],
  Failed: [], // only moves forward via customer reschedule, not a direct agent transition
  Rescheduled: ['Picked Up'],
};

// Statuses where the agent is considered "done" with the order and their
// active-order slot should free up (so auto-assign can give them new work).
const TERMINAL_STATUSES = ['Delivered', 'Failed'];

/**
 * Shared helper: validates the request body, resolves pickup/drop zones,
 * and runs the rate calculation. Used by both previewCharge (read-only)
 * and createOrder (persists), so the numbers can never drift apart.
 */
const resolveOrderPricing = async (body) => {
  const {
    pickupAddress,
    dropAddress,
    package: pkg,
    orderType,
    paymentType,
  } = body;

  if (!pickupAddress?.pincode || !dropAddress?.pincode) {
    throw new Error('Pickup and drop addresses (with pincode) are required');
  }
  if (!pkg?.lengthCm || !pkg?.breadthCm || !pkg?.heightCm || !pkg?.actualWeightKg) {
    throw new Error('Package length, breadth, height and actualWeightKg are required');
  }
  if (!orderType || !['B2B', 'B2C'].includes(orderType)) {
    throw new Error('orderType must be B2B or B2C');
  }
  if (!paymentType || !['Prepaid', 'COD'].includes(paymentType)) {
    throw new Error('paymentType must be Prepaid or COD');
  }

  const pickupZone = await detectZoneByPincode(pickupAddress.pincode);
  const dropZone = await detectZoneByPincode(dropAddress.pincode);

  const pricing = await calculateCharge({
    lengthCm: pkg.lengthCm,
    breadthCm: pkg.breadthCm,
    heightCm: pkg.heightCm,
    actualWeightKg: pkg.actualWeightKg,
    orderType,
    paymentType,
    pickupZoneId: pickupZone._id,
    dropZoneId: dropZone._id,
  });

  return { pickupZone, dropZone, pricing };
};

// @route POST /api/orders/preview-charge (customer/admin)
// Read-only: computes and returns the charge WITHOUT creating an order,
// so the frontend can "show charge before the customer confirms".
const previewCharge = async (req, res) => {
  try {
    const { pickupZone, dropZone, pricing } = await resolveOrderPricing(req.body);

    res.json({
      pickupZone: { id: pickupZone._id, name: pickupZone.name },
      dropZone: { id: dropZone._id, name: dropZone.name },
      volumetricWeightKg: pricing.volumetricWeightKg,
      billableWeightKg: pricing.billableWeightKg,
      isIntraZone: pricing.isIntraZone,
      charge: pricing.charge,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @route POST /api/orders (customer places own order, or admin places on behalf of a customer)
const createOrder = async (req, res) => {
  try {
    const { pickupAddress, dropAddress, package: pkg, orderType, paymentType, customerId } = req.body;

    // Determine who the order is for
    let customer;
    if (req.user.role === 'admin') {
      if (!customerId) {
        return res.status(400).json({ message: 'admin must provide customerId to place an order on behalf of a customer' });
      }
      customer = await User.findById(customerId);
      if (!customer || customer.role !== 'customer') {
        return res.status(404).json({ message: 'Customer not found' });
      }
    } else if (req.user.role === 'customer') {
      customer = req.user;
    } else {
      return res.status(403).json({ message: 'Only customers or admins can create orders' });
    }

    const { pickupZone, dropZone, pricing } = await resolveOrderPricing(req.body);
    const orderNumber = await generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      customer: customer._id,
      createdByAdmin: req.user.role === 'admin' ? req.user._id : undefined,
      pickupAddress,
      dropAddress,
      pickupZone: pickupZone._id,
      dropZone: dropZone._id,
      package: {
        lengthCm: pkg.lengthCm,
        breadthCm: pkg.breadthCm,
        heightCm: pkg.heightCm,
        actualWeightKg: pkg.actualWeightKg,
        volumetricWeightKg: pricing.volumetricWeightKg,
        billableWeightKg: pricing.billableWeightKg,
      },
      orderType,
      paymentType,
      charge: pricing.charge,
      currentStatus: 'Placed',
    });

    // First entry in the immutable tracking history
    await TrackingHistory.create({
      order: order._id,
      status: 'Placed',
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note: req.user.role === 'admin' ? 'Order created by admin on behalf of customer' : 'Order placed by customer',
    });

    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @route PATCH /api/orders/:id/assign (admin only) - manual assignment to a specific agent
const assignAgentManually = async (req, res) => {
  try {
    const { agentId } = req.body;
    if (!agentId) return res.status(400).json({ message: 'agentId is required' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const agent = await User.findById(agentId);
    if (!agent || agent.role !== 'delivery_agent') {
      return res.status(404).json({ message: 'Delivery agent not found' });
    }

    // If the order already has an agent, decrement that agent's active count first
    if (order.assignedAgent) {
      await User.findByIdAndUpdate(order.assignedAgent, { $inc: { 'agentProfile.activeOrderCount': -1 } });
    }

    order.assignedAgent = agent._id;
    order.assignmentType = 'manual';
    await order.save();

    await User.findByIdAndUpdate(agent._id, { $inc: { 'agentProfile.activeOrderCount': 1 } });

    await TrackingHistory.create({
      order: order._id,
      status: order.currentStatus, // assignment doesn't change status, just logs the event
      changedBy: req.user._id,
      changedByRole: 'admin',
      note: `Manually assigned to agent ${agent.name}`,
    });

    res.json({ order });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @route PATCH /api/orders/:id/auto-assign (admin only) - trigger auto-assignment
const autoAssignAgent = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const agent = await findNearestAvailableAgent(order.pickupZone);
    if (!agent) {
      return res.status(409).json({
        message: 'No available delivery agent found for the pickup zone. Try manual assignment or add more agents to this zone.',
      });
    }

    if (order.assignedAgent) {
      await User.findByIdAndUpdate(order.assignedAgent, { $inc: { 'agentProfile.activeOrderCount': -1 } });
    }

    order.assignedAgent = agent._id;
    order.assignmentType = 'auto';
    await order.save();

    await User.findByIdAndUpdate(agent._id, { $inc: { 'agentProfile.activeOrderCount': 1 } });

    await TrackingHistory.create({
      order: order._id,
      status: order.currentStatus,
      changedBy: req.user._id,
      changedByRole: 'admin',
      note: `Auto-assigned to nearest available agent: ${agent.name}`,
    });

    res.json({ order, assignedAgent: { id: agent._id, name: agent.name } });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @route GET /api/orders (admin: all orders, filterable; customer: own orders; agent: assigned orders)
const listOrders = async (req, res) => {
  try {
    const { status, zone, agent } = req.query;
    const filter = {};

    if (req.user.role === 'customer') {
      filter.customer = req.user._id;
    } else if (req.user.role === 'delivery_agent') {
      filter.assignedAgent = req.user._id;
    }
    // admin: no base filter, sees everything, can layer query filters below

    if (status) filter.currentStatus = status;
    if (zone) filter.$or = [{ pickupZone: zone }, { dropZone: zone }];
    if (agent && req.user.role === 'admin') filter.assignedAgent = agent;

    const orders = await Order.find(filter)
      .populate('customer', 'name email phone')
      .populate('assignedAgent', 'name phone')
      .populate('pickupZone', 'name')
      .populate('dropZone', 'name')
      .sort({ createdAt: -1 });

    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders', error: err.message });
  }
};

// @route GET /api/orders/:id (customer: own order only; agent: assigned only; admin: any)
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('assignedAgent', 'name phone')
      .populate('pickupZone', 'name')
      .populate('dropZone', 'name');

    if (!order) return res.status(404).json({ message: 'Order not found' });

    const isOwner = req.user.role === 'customer' && String(order.customer._id) === String(req.user._id);
    const isAssignedAgent = req.user.role === 'delivery_agent' && order.assignedAgent && String(order.assignedAgent._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAssignedAgent && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    const history = await TrackingHistory.find({ order: order._id }).sort({ timestamp: 1 });

    res.json({ order, trackingHistory: history });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch order', error: err.message });
  }
};

// @route PATCH /api/orders/:id/status
// Agent: must be the assigned agent, must follow VALID_TRANSITIONS.
// Admin: can override to any status directly (bypasses transition check).
const updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    const allStatuses = ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed', 'Rescheduled'];

    if (!status || !allStatuses.includes(status)) {
      return res.status(400).json({ message: `status must be one of: ${allStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const isAdmin = req.user.role === 'admin';
    const isAssignedAgent = req.user.role === 'delivery_agent' && order.assignedAgent && String(order.assignedAgent) === String(req.user._id);

    if (!isAdmin && !isAssignedAgent) {
      return res.status(403).json({ message: 'Only the assigned agent or an admin can update this order\'s status' });
    }

    // Agents must follow the defined lifecycle; admin can override freely.
    if (!isAdmin) {
      const allowedNext = VALID_TRANSITIONS[order.currentStatus] || [];
      if (!allowedNext.includes(status)) {
        return res.status(400).json({
          message: `Cannot move order from "${order.currentStatus}" to "${status}". Allowed next statuses: ${allowedNext.join(', ') || 'none'}`,
        });
      }
    }

    const previousStatus = order.currentStatus;
    order.currentStatus = status;

    if (status === 'Delivered') {
      order.deliveredAt = new Date();
    }

    // Free up the agent's slot once the order reaches a terminal state,
    // so auto-assignment can hand them new orders.
    if (TERMINAL_STATUSES.includes(status) && !TERMINAL_STATUSES.includes(previousStatus) && order.assignedAgent) {
      await User.findByIdAndUpdate(order.assignedAgent, { $inc: { 'agentProfile.activeOrderCount': -1 } });
    }

    await order.save();

    await TrackingHistory.create({
      order: order._id,
      status,
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note: note || (isAdmin ? 'Status overridden by admin' : undefined),
    });

    // Email the customer on every status change (Step 7 implements the real send)
    await notifyCustomer(order, status, note);

    res.json({ order });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @route PATCH /api/orders/:id/reschedule (customer only) - only valid when order is Failed
const rescheduleOrder = async (req, res) => {
  try {
    const { newDeliveryDate, reason } = req.body;
    if (!newDeliveryDate) {
      return res.status(400).json({ message: 'newDeliveryDate is required' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (String(order.customer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only reschedule your own orders' });
    }
    if (order.currentStatus !== 'Failed') {
      return res.status(400).json({ message: 'Only orders with status "Failed" can be rescheduled' });
    }

    const lastFailureEntry = await TrackingHistory.findOne({ order: order._id, status: 'Failed' }).sort({ timestamp: -1 });

    order.reschedule = {
      isRescheduled: true,
      newDeliveryDate: new Date(newDeliveryDate),
      reason,
      previousFailureNote: lastFailureEntry?.note,
    };
    order.currentStatus = 'Rescheduled';
    await order.save();

    await TrackingHistory.create({
      order: order._id,
      status: 'Rescheduled',
      changedBy: req.user._id,
      changedByRole: 'customer',
      note: reason || 'Customer rescheduled delivery after failed attempt',
    });

    // Agent is reassigned for the rescheduled attempt (auto-assign into pickup zone).
    // If no agent is available, order stays unassigned until admin manually assigns.
    const agent = await findNearestAvailableAgent(order.pickupZone);
    if (agent) {
      order.assignedAgent = agent._id;
      order.assignmentType = 'auto';
      await order.save();
      await User.findByIdAndUpdate(agent._id, { $inc: { 'agentProfile.activeOrderCount': 1 } });

      await TrackingHistory.create({
        order: order._id,
        status: 'Rescheduled',
        changedBy: req.user._id,
        changedByRole: 'system',
        note: `Reassigned to agent ${agent.name} for rescheduled attempt`,
      });
    }

    await notifyCustomer(order, 'Rescheduled', reason);

    res.json({ order, reassignedAgent: agent ? { id: agent._id, name: agent.name } : null });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// @route DELETE /api/orders/:id (admin only)
// Removes the order and its tracking history entirely. This is the only
// path that can remove an order - customers and agents can never delete one,
// only progress its status.
const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Free up the assigned agent's active-order slot if the order was still active
    if (order.assignedAgent && !['Delivered', 'Failed'].includes(order.currentStatus)) {
      await User.findByIdAndUpdate(order.assignedAgent, { $inc: { 'agentProfile.activeOrderCount': -1 } });
    }

    await TrackingHistory.deleteMany({ order: order._id });
    await order.deleteOne();

    res.json({ message: `Order ${order.orderNumber} deleted` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete order', error: err.message });
  }
};

module.exports = {
  previewCharge,
  createOrder,
  assignAgentManually,
  autoAssignAgent,
  listOrders,
  getOrderById,
  updateOrderStatus,
  rescheduleOrder,
  deleteOrder,
};