const RateCard = require('../models/RateCard');

const VOLUMETRIC_DIVISOR = 5000; // industry-standard divisor for (L x B x H)/5000 => kg

/**
 * Computes volumetric weight from package dimensions (all in cm).
 * Formula (per spec): (L x B x H) / 5000
 */
const calculateVolumetricWeight = (lengthCm, breadthCm, heightCm) => {
  const volumetric = (lengthCm * breadthCm * heightCm) / VOLUMETRIC_DIVISOR;
  return roundTo2(volumetric);
};

/**
 * Billable weight = max(actual weight, volumetric weight, rate card's minimum),
 * per the spec's "bill on higher of actual vs volumetric weight" rule,
 * with an additional admin-configurable floor (minBillableWeightKg).
 */
const calculateBillableWeight = (actualWeightKg, volumetricWeightKg, minBillableWeightKg = 0) => {
  return roundTo2(Math.max(actualWeightKg, volumetricWeightKg, minBillableWeightKg));
};

/**
 * Full charge computation. This is the single source of truth for pricing -
 * called both when the customer previews a charge (before confirming an order)
 * and when the order is actually persisted, so the two never drift apart.
 *
 * @param {Object} params
 * @param {number} params.lengthCm
 * @param {number} params.breadthCm
 * @param {number} params.heightCm
 * @param {number} params.actualWeightKg
 * @param {string} params.orderType   'B2B' | 'B2C'
 * @param {string} params.paymentType 'Prepaid' | 'COD'
 * @param {ObjectId|string} params.pickupZoneId
 * @param {ObjectId|string} params.dropZoneId
 * @returns {Promise<Object>} full charge breakdown + intermediate values
 */
const calculateCharge = async ({
  lengthCm,
  breadthCm,
  heightCm,
  actualWeightKg,
  orderType,
  paymentType,
  pickupZoneId,
  dropZoneId,
}) => {
  if (!['B2B', 'B2C'].includes(orderType)) {
    throw new Error('orderType must be B2B or B2C');
  }
  if (![lengthCm, breadthCm, heightCm, actualWeightKg].every((v) => typeof v === 'number' && v > 0)) {
    throw new Error('Package dimensions and actual weight must be positive numbers');
  }

  const rateCard = await RateCard.findOne({ orderType, isActive: true });
  if (!rateCard) {
    throw new Error(`No active rate card configured for order type ${orderType}. Please contact admin.`);
  }

  const volumetricWeightKg = calculateVolumetricWeight(lengthCm, breadthCm, heightCm);
  const billableWeightKg = calculateBillableWeight(
    actualWeightKg,
    volumetricWeightKg,
    rateCard.minBillableWeightKg
  );

  const isIntraZone = String(pickupZoneId) === String(dropZoneId);
  const ratePerKg = isIntraZone ? rateCard.intraZoneRatePerKg : rateCard.interZoneRatePerKg;

  const baseCharge = rateCard.baseCharge;
  const weightCharge = roundTo2(billableWeightKg * ratePerKg);

  let codSurcharge = 0;
  if (paymentType === 'COD') {
    const preSurchargeTotal = baseCharge + weightCharge;
    const percentagePart = (rateCard.codSurcharge.percentageOfCharge / 100) * preSurchargeTotal;
    codSurcharge = roundTo2(rateCard.codSurcharge.flatFee + percentagePart);
  }

  const totalCharge = roundTo2(baseCharge + weightCharge + codSurcharge);

  return {
    volumetricWeightKg,
    billableWeightKg,
    isIntraZone,
    ratePerKgUsed: ratePerKg,
    charge: {
      baseCharge,
      weightCharge,
      codSurcharge,
      totalCharge,
      rateCardUsed: rateCard._id,
      isIntraZone,
    },
  };
};

const roundTo2 = (num) => Math.round(num * 100) / 100;

module.exports = {
  calculateVolumetricWeight,
  calculateBillableWeight,
  calculateCharge,
};