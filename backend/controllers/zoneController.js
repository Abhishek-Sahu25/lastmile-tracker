const Zone = require('../models/Zone');

// @route POST /api/zones (admin only)
const createZone = async (req, res) => {
  try {
    const { name, description, pincodes } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Zone name is required' });
    }

    const existing = await Zone.findOne({ name: name.trim() });
    if (existing) {
      return res.status(409).json({ message: 'A zone with this name already exists' });
    }

    const zone = await Zone.create({
      name: name.trim(),
      description,
      pincodes: pincodes || [],
    });

    res.status(201).json({ zone });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create zone', error: err.message });
  }
};

// @route GET /api/zones (any authenticated user - needed for order form dropdowns etc.)
const listZones = async (req, res) => {
  try {
    const zones = await Zone.find({ isActive: true }).sort({ name: 1 });
    res.json({ zones });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch zones', error: err.message });
  }
};

// @route GET /api/zones/:id
const getZone = async (req, res) => {
  try {
    const zone = await Zone.findById(req.params.id);
    if (!zone) return res.status(404).json({ message: 'Zone not found' });
    res.json({ zone });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch zone', error: err.message });
  }
};

// @route PUT /api/zones/:id (admin only) - update name/description/pincodes
const updateZone = async (req, res) => {
  try {
    const { name, description, pincodes, isActive } = req.body;
    const zone = await Zone.findById(req.params.id);
    if (!zone) return res.status(404).json({ message: 'Zone not found' });

    if (name) zone.name = name.trim();
    if (description !== undefined) zone.description = description;
    if (pincodes) zone.pincodes = pincodes;
    if (isActive !== undefined) zone.isActive = isActive;

    await zone.save();
    res.json({ zone });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update zone', error: err.message });
  }
};

// @route POST /api/zones/:id/pincodes (admin only) - add pincodes without replacing the whole list
const addPincodes = async (req, res) => {
  try {
    const { pincodes } = req.body; // array of strings
    if (!Array.isArray(pincodes) || pincodes.length === 0) {
      return res.status(400).json({ message: 'pincodes must be a non-empty array' });
    }

    const zone = await Zone.findById(req.params.id);
    if (!zone) return res.status(404).json({ message: 'Zone not found' });

    // guard against the same pincode being assigned to two zones
    const clash = await Zone.findOne({
      _id: { $ne: zone._id },
      pincodes: { $in: pincodes },
    });
    if (clash) {
      return res.status(409).json({
        message: `One or more pincodes are already assigned to zone "${clash.name}"`,
      });
    }

    const merged = new Set([...zone.pincodes, ...pincodes.map((p) => p.trim())]);
    zone.pincodes = [...merged];
    await zone.save();

    res.json({ zone });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add pincodes', error: err.message });
  }
};

// @route DELETE /api/zones/:id (admin only) - soft delete
const deleteZone = async (req, res) => {
  try {
    const zone = await Zone.findById(req.params.id);
    if (!zone) return res.status(404).json({ message: 'Zone not found' });

    zone.isActive = false;
    await zone.save();

    res.json({ message: 'Zone deactivated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete zone', error: err.message });
  }
};

module.exports = { createZone, listZones, getZone, updateZone, addPincodes, deleteZone };