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