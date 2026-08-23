const express = require('express');
const router = express.Router();
const { upsertRateCard, listRateCards, getRateCardByType } = require('../controllers/rateCardController');
const { protect, authorize } = require('../middleware/auth');

// All rate card endpoints are admin-only - customers never see raw rate cards
router.post('/', protect, authorize('admin'), upsertRateCard);
router.get('/', protect, authorize('admin'), listRateCards);
router.get('/:orderType', protect, authorize('admin'), getRateCardByType);

module.exports = router;