const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (userId, role) => {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// @route POST /api/auth/register
// Public registration is only for 'customer'. Agents and admins are created
// by an existing admin via /api/users (see userController) — this stops
// anyone from self-registering as an admin or agent.
const register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone,
      role: 'customer',
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
};

// @route POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Self-applied agents can't log in until an admin approves them
    if (user.role === 'delivery_agent') {
      const status = user.agentProfile?.applicationStatus;
      if (status === 'pending') {
        return res.status(403).json({ message: 'Your delivery agent application is still pending admin approval.' });
      }
      if (status === 'rejected') {
        return res.status(403).json({ message: 'Your delivery agent application was not approved. Contact admin for details.' });
      }
    }

    const token = generateToken(user._id, user.role);

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

// @route GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: req.user });
};

// @route POST /auth/apply-agent
// Public - lets someone apply to become a delivery agent. Creates a
// delivery_agent account with applicationStatus 'pending'; they cannot
// log in until an admin approves the application (see login() below).
const applyAsAgent = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'name, email, phone and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone,
      role: 'delivery_agent',
      agentProfile: {
        isAvailable: false,
        servingZones: [],
        activeOrderCount: 0,
        applicationStatus: 'pending',
      },
    });

    res.status(201).json({
      message: 'Application submitted. An admin will review your request and you will be able to log in once approved.',
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit application', error: err.message });
  }
};

module.exports = { register, login, getMe, applyAsAgent };