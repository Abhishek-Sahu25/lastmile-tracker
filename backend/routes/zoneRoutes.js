const express = require('express');
const router = express.Router();
const {
  createZone,
  listZones,
  getZone,
  updateZone,
  addPincodes,
  deleteZone,
} = require('../controllers/zoneController');
const { protect, authorize } = require('../middleware/auth');

// Any logged-in user can list/view zones (needed for order form address entry)
router.get('/', protect, listZones);
router.get('/:id', protect, getZone);

// Only admin can manage zones
router.post('/', protect, authorize('admin'), createZone);
router.put('/:id', protect, authorize('admin'), updateZone);
router.post('/:id/pincodes', protect, authorize('admin'), addPincodes);
router.delete('/:id', protect, authorize('admin'), deleteZone);

module.exports = router;