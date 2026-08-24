const bcrypt = require('bcryptjs');
const User = require('../models/User');

// @route POST /api/users  (admin only)
// Admin uses this to create delivery_agent or admin accounts, since public
// registration only allows the 'customer' role.
const createUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, servingZones } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'name, email, password and role are required' });
    }
    if (!['customer', 'delivery_agent', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone,
      role,
    };

    if (role === 'delivery_agent') {
      userData.agentProfile = {
        isAvailable: true,
        servingZones: servingZones || [],
        activeOrderCount: 0,
      };
    }

    const user = await User.create(userData);
    res.status(201).json({
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create user', error: err.message });
  }
};

// @route GET /api/users/agents  (admin only) - list all delivery agents
const listAgents = async (req, res) => {
  try {
    const agents = await User.find({
      role: 'delivery_agent',
      $or: [
        { 'agentProfile.applicationStatus': 'approved' },
        { 'agentProfile.applicationStatus': { $exists: false } },
      ],
    })
      .select('-password')
      .populate('agentProfile.servingZones', 'name');
    res.json({ agents });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch agents', error: err.message });
  }
};

// @route PATCH /api/users/agents/:id/availability  (agent themself, or admin)
const setAgentAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body;
    const agent = await User.findById(req.params.id);

    if (!agent || agent.role !== 'delivery_agent') {
      return res.status(404).json({ message: 'Agent not found' });
    }

    // agents may only update their own availability; admins may update any
    if (req.user.role === 'delivery_agent' && String(req.user._id) !== String(agent._id)) {
      return res.status(403).json({ message: 'Cannot update another agent\'s availability' });
    }

    agent.agentProfile.isAvailable = !!isAvailable;
    await agent.save();

    res.json({ message: 'Availability updated', agent: { id: agent._id, isAvailable: agent.agentProfile.isAvailable } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update availability', error: err.message });
  }
};

// @route PATCH /api/users/agents/:id/zones (admin only) - assign serving zones to an agent
const setAgentZones = async (req, res) => {
  try {
    const { zoneIds } = req.body; // array of Zone _ids
    const agent = await User.findById(req.params.id);

    if (!agent || agent.role !== 'delivery_agent') {
      return res.status(404).json({ message: 'Agent not found' });
    }

    agent.agentProfile.servingZones = zoneIds || [];
    await agent.save();

    res.json({ message: 'Serving zones updated', agent });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update zones', error: err.message });
  }
};

// @route GET /api/users/agents/applications?status=pending (admin only)
const listAgentApplications = async (req, res) => {
  try {
    const status = req.query.status || 'pending';
    const applications = await User.find({
      role: 'delivery_agent',
      'agentProfile.applicationStatus': status,
    }).select('-password');
    res.json({ applications });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch applications', error: err.message });
  }
};

// @route PATCH /api/users/agents/:id/review (admin only) - approve or reject an application
const reviewAgentApplication = async (req, res) => {
  try {
    const { decision } = req.body; // 'approved' | 'rejected'
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: 'decision must be "approved" or "rejected"' });
    }

    const agent = await User.findById(req.params.id);
    if (!agent || agent.role !== 'delivery_agent') {
      return res.status(404).json({ message: 'Agent application not found' });
    }

    agent.agentProfile.applicationStatus = decision;
    if (decision === 'approved') {
      agent.agentProfile.isAvailable = true;
    }
    await agent.save();

    res.json({ message: `Application ${decision}`, agent: { id: agent._id, name: agent.name, status: decision } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to review application', error: err.message });
  }
};

module.exports = { createUser, listAgents, setAgentAvailability, setAgentZones, listAgentApplications, reviewAgentApplication };