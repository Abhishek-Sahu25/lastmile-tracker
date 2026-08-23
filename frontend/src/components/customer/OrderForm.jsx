import { useState } from 'react';

const emptyAddress = { line1: '', line2: '', city: '', state: '', pincode: '' };

/**
 * Pure form component - collects all order input fields and calls
 * onSubmit(formData) when the user clicks "Preview Charge".
 * Does not talk to the API itself - that's handled by the parent page,
 * so this component stays reusable/testable in isolation.
 */
const OrderForm = ({ onPreview, submitting }) => {
  const [pickupAddress, setPickupAddress] = useState({ ...emptyAddress });
  const [dropAddress, setDropAddress] = useState({ ...emptyAddress });
  const [pkg, setPkg] = useState({ lengthCm: '', breadthCm: '', heightCm: '', actualWeightKg: '' });
  const [orderType, setOrderType] = useState('B2C');
  const [paymentType, setPaymentType] = useState('Prepaid');

  const handleSubmit = (e) => {
    e.preventDefault();
    onPreview({
      pickupAddress,
      dropAddress,
      package: {
        lengthCm: Number(pkg.lengthCm),
        breadthCm: Number(pkg.breadthCm),
        heightCm: Number(pkg.heightCm),
        actualWeightKg: Number(pkg.actualWeightKg),
      },
      orderType,
      paymentType,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <fieldset style={fieldsetStyle}>
        <legend>Pickup Address</legend>
        <AddressFields value={pickupAddress} onChange={setPickupAddress} />
      </fieldset>

      <fieldset style={fieldsetStyle}>
        <legend>Drop Address</legend>
        <AddressFields value={dropAddress} onChange={setDropAddress} />
      </fieldset>

      <fieldset style={fieldsetStyle}>
        <legend>Package Details</legend>
        <div style={row}>
          <input type="number" step="0.1" placeholder="Length (cm)" value={pkg.lengthCm} onChange={(e) => setPkg({ ...pkg, lengthCm: e.target.value })} required style={inputStyle} />
          <input type="number" step="0.1" placeholder="Breadth (cm)" value={pkg.breadthCm} onChange={(e) => setPkg({ ...pkg, breadthCm: e.target.value })} required style={inputStyle} />
          <input type="number" step="0.1" placeholder="Height (cm)" value={pkg.heightCm} onChange={(e) => setPkg({ ...pkg, heightCm: e.target.value })} required style={inputStyle} />
        </div>
        <input type="number" step="0.01" placeholder="Actual weight (kg)" value={pkg.actualWeightKg} onChange={(e) => setPkg({ ...pkg, actualWeightKg: e.target.value })} required style={inputStyle} />
      </fieldset>

      <fieldset style={fieldsetStyle}>
        <legend>Order Type & Payment</legend>
        <div style={row}>
          <select value={orderType} onChange={(e) => setOrderType(e.target.value)} style={inputStyle}>
            <option value="B2C">B2C</option>
            <option value="B2B">B2B</option>
          </select>
          <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} style={inputStyle}>
            <option value="Prepaid">Prepaid</option>
            <option value="COD">COD</option>
          </select>
        </div>
      </fieldset>

      <button type="submit" disabled={submitting} style={btnStyle}>
        {submitting ? 'Calculating...' : 'Preview Charge'}
      </button>
    </form>
  );
};

const AddressFields = ({ value, onChange }) => (
  <>
    <input placeholder="Address line 1" value={value.line1} onChange={(e) => onChange({ ...value, line1: e.target.value })} required style={inputStyle} />
    <input placeholder="Address line 2 (optional)" value={value.line2} onChange={(e) => onChange({ ...value, line2: e.target.value })} style={inputStyle} />
    <div style={row}>
      <input placeholder="City" value={value.city} onChange={(e) => onChange({ ...value, city: e.target.value })} required style={inputStyle} />
      <input placeholder="State" value={value.state} onChange={(e) => onChange({ ...value, state: e.target.value })} required style={inputStyle} />
      <input placeholder="Pincode" value={value.pincode} onChange={(e) => onChange({ ...value, pincode: e.target.value })} required style={inputStyle} />
    </div>
  </>
);

const fieldsetStyle = { border: '1px solid #ddd', borderRadius: 6, padding: 16, marginBottom: 16 };
const row = { display: 'flex', gap: 8 };
const inputStyle = { flex: 1, padding: 10, marginBottom: 10, boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: 4 };
const btnStyle = { width: '100%', padding: 12, background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 15 };

export default OrderForm;