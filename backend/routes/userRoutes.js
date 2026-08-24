const express = require('express');
const router = express.Router();
const { createUser, listAgents, setAgentAvailability, setAgentZones, listAgentApplications, reviewAgentApplication } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, authorize('admin'), createUser);
router.get('/agents', protect, authorize('admin'), listAgents);
router.get('/agents/applications', protect, authorize('admin'), listAgentApplications);
router.patch('/agents/:id/review', protect, authorize('admin'), reviewAgentApplication);
router.patch('/agents/:id/availability', protect, authorize('admin', 'delivery_agent'), setAgentAvailability);
router.patch('/agents/:id/zones', protect, authorize('admin'), setAgentZones);

module.exports = router;