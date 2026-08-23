import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import OrderForm from '../../components/customer/OrderForm';

const PlaceOrder = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handlePreview = async (data) => {
    setError('');
    setPreview(null);
    setLoadingPreview(true);
    try {
      const res = await axiosClient.post('/orders/preview-charge', data);
      setFormData(data); // remember the exact data that produced this preview
      setPreview(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not calculate charge');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirm = async () => {
    setError('');
    setConfirming(true);
    try {
      const res = await axiosClient.post('/orders', formData);
      navigate(`/customer/orders/${res.data.order._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create order');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div>
      <h2>Place a New Order</h2>

      {!preview && (
        <OrderForm onPreview={handlePreview} submitting={loadingPreview} />
      )}

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {preview && (
        <div style={previewBox}>
          <h3>Charge Preview</h3>
          <Row label="Pickup Zone" value={preview.pickupZone.name} />
          <Row label="Drop Zone" value={preview.dropZone.name} />
          <Row label="Shipment Type" value={preview.isIntraZone ? 'Intra-zone' : 'Inter-zone'} />
          <Row label="Volumetric Weight" value={`${preview.volumetricWeightKg} kg`} />
          <Row label="Billable Weight" value={`${preview.billableWeightKg} kg`} />
          <hr />
          <Row label="Base Charge" value={`₹${preview.charge.baseCharge}`} />
          <Row label="Weight Charge" value={`₹${preview.charge.weightCharge}`} />
          {preview.charge.codSurcharge > 0 && <Row label="COD Surcharge" value={`₹${preview.charge.codSurcharge}`} />}
          <hr />
          <Row label="Total Charge" value={`₹${preview.charge.totalCharge}`} bold />

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button onClick={() => setPreview(null)} style={secondaryBtn}>Edit Details</button>
            <button onClick={handleConfirm} disabled={confirming} style={primaryBtn}>
              {confirming ? 'Placing order...' : 'Confirm Order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const Row = ({ label, value, bold }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: bold ? 'bold' : 'normal' }}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

const previewBox = { border: '1px solid #ddd', borderRadius: 6, padding: 20, background: '#fafafa' };
const primaryBtn = { flex: 1, padding: 12, background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' };
const secondaryBtn = { flex: 1, padding: 12, background: '#fff', color: '#1a1a2e', border: '1px solid #1a1a2e', borderRadius: 4, cursor: 'pointer' };

export default PlaceOrder;