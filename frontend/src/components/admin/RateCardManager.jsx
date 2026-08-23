import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const emptyForm = {
  baseCharge: '',
  intraZoneRatePerKg: '',
  interZoneRatePerKg: '',
  minBillableWeightKg: '0.5',
  codFlatFee: '0',
  codPercentage: '0',
};

const RateCardManager = () => {
  const [rateCards, setRateCards] = useState([]);
  const [orderType, setOrderType] = useState('B2C');
  const [form, setForm] = useState({ ...emptyForm });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRateCards = () => {
    axiosClient.get('/ratecards').then((res) => setRateCards(res.data.rateCards));
  };

  useEffect(loadRateCards, []);

  // When switching order type tab, prefill the form with existing values if a card exists
  useEffect(() => {
    const existing = rateCards.find((rc) => rc.orderType === orderType);
    if (existing) {
      setForm({
        baseCharge: existing.baseCharge,
        intraZoneRatePerKg: existing.intraZoneRatePerKg,
        interZoneRatePerKg: existing.interZoneRatePerKg,
        minBillableWeightKg: existing.minBillableWeightKg,
        codFlatFee: existing.codSurcharge?.flatFee ?? 0,
        codPercentage: existing.codSurcharge?.percentageOfCharge ?? 0,
      });
    } else {
      setForm({ ...emptyForm });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderType, rateCards]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await axiosClient.post('/ratecards', {
        orderType,
        baseCharge: Number(form.baseCharge),
        intraZoneRatePerKg: Number(form.intraZoneRatePerKg),
        interZoneRatePerKg: Number(form.interZoneRatePerKg),
        minBillableWeightKg: Number(form.minBillableWeightKg),
        codSurcharge: {
          flatFee: Number(form.codFlatFee),
          percentageOfCharge: Number(form.codPercentage),
        },
      });
      setSuccess(`${orderType} rate card saved.`);
      loadRateCards();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save rate card');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h2>Rate Cards</h2>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={() => setOrderType('B2C')} style={orderType === 'B2C' ? tabActive : tab}>B2C</button>
        <button onClick={() => setOrderType('B2B')} style={orderType === 'B2B' ? tabActive : tab}>B2B</button>
      </div>

      <form onSubmit={handleSubmit} style={formBox}>
        <h3>{orderType} Rate Card</h3>

        <label style={label}>Base Charge (₹)</label>
        <input type="number" step="0.01" value={form.baseCharge} onChange={(e) => setForm({ ...form, baseCharge: e.target.value })} required style={inputStyle} />

        <label style={label}>Intra-zone Rate (₹/kg)</label>
        <input type="number" step="0.01" value={form.intraZoneRatePerKg} onChange={(e) => setForm({ ...form, intraZoneRatePerKg: e.target.value })} required style={inputStyle} />

        <label style={label}>Inter-zone Rate (₹/kg)</label>
        <input type="number" step="0.01" value={form.interZoneRatePerKg} onChange={(e) => setForm({ ...form, interZoneRatePerKg: e.target.value })} required style={inputStyle} />

        <label style={label}>Minimum Billable Weight (kg)</label>
        <input type="number" step="0.01" value={form.minBillableWeightKg} onChange={(e) => setForm({ ...form, minBillableWeightKg: e.target.value })} style={inputStyle} />

        <label style={label}>COD Flat Surcharge (₹)</label>
        <input type="number" step="0.01" value={form.codFlatFee} onChange={(e) => setForm({ ...form, codFlatFee: e.target.value })} style={inputStyle} />

        <label style={label}>COD Surcharge (% of charge)</label>
        <input type="number" step="0.01" value={form.codPercentage} onChange={(e) => setForm({ ...form, codPercentage: e.target.value })} style={inputStyle} />

        {error && <p style={{ color: 'red', fontSize: 13 }}>{error}</p>}
        {success && <p style={{ color: 'green', fontSize: 13 }}>{success}</p>}

        <button type="submit" disabled={submitting} style={btnStyle}>
          {submitting ? 'Saving...' : `Save ${orderType} Rate Card`}
        </button>
      </form>
    </div>
  );
};

const tab = { padding: '8px 20px', background: '#fff', border: '1px solid #1a1a2e', color: '#1a1a2e', borderRadius: 4, cursor: 'pointer' };
const tabActive = { ...tab, background: '#1a1a2e', color: '#fff' };
const formBox = { border: '1px solid #ddd', borderRadius: 6, padding: 16, background: '#fafafa', maxWidth: 420 };
const label = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4 };
const inputStyle = { display: 'block', width: '100%', padding: 10, marginBottom: 14, boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: 4 };
const btnStyle = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' };

export default RateCardManager;