const RateCard = require('../models/RateCard');

// @route POST /api/ratecards (admin only)
// Since orderType is unique, if a card already exists for that type,
// this updates it instead of erroring - admin just re-submits the form.
const upsertRateCard = async (req, res) => {
  try {
    const {
      orderType,
      baseCharge,
      intraZoneRatePerKg,
      interZoneRatePerKg,
      minBillableWeightKg,
      codSurcharge,
    } = req.body;

    if (!orderType || !['B2B', 'B2C'].includes(orderType)) {
      return res.status(400).json({ message: 'orderType must be B2B or B2C' });
    }
    if (intraZoneRatePerKg == null || interZoneRatePerKg == null) {
      return res.status(400).json({ message: 'intraZoneRatePerKg and interZoneRatePerKg are required' });
    }

    const update = {
      orderType,
      baseCharge: baseCharge ?? 0,
      intraZoneRatePerKg,
      interZoneRatePerKg,
      minBillableWeightKg: minBillableWeightKg ?? 0.5,
      codSurcharge: {
        flatFee: codSurcharge?.flatFee ?? 0,
        percentageOfCharge: codSurcharge?.percentageOfCharge ?? 0,
      },
      isActive: true,
    };

    const rateCard = await RateCard.findOneAndUpdate(
      { orderType },
      update,
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({ rateCard });
  } catch (err) {
    res.status(500).json({ message: 'Failed to save rate card', error: err.message });
  }
};

// @route GET /api/ratecards (admin only - customers don't need to see raw rate cards,
// they only see the final computed charge)
const listRateCards = async (req, res) => {
  try {
    const rateCards = await RateCard.find();
    res.json({ rateCards });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch rate cards', error: err.message });
  }
};

// @route GET /api/ratecards/:orderType (admin only)
const getRateCardByType = async (req, res) => {
  try {
    const rateCard = await RateCard.findOne({ orderType: req.params.orderType, isActive: true });
    if (!rateCard) {
      return res.status(404).json({ message: `No active rate card found for ${req.params.orderType}` });
    }
    res.json({ rateCard });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch rate card', error: err.message });
  }
};

module.exports = { upsertRateCard, listRateCards, getRateCardByType };