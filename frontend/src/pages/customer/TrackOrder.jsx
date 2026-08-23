import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import TrackingTimeline from '../../components/customer/TrackingTimeline';

const TrackOrder = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newDate, setNewDate] = useState('');
  const [reason, setReason] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleMsg, setRescheduleMsg] = useState('');

  const loadOrder = () => {
    setLoading(true);
    axiosClient
      .get(`/orders/${id}`)
      .then((res) => {
        setOrder(res.data.order);
        setHistory(res.data.trackingHistory);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load order'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleReschedule = async (e) => {
    e.preventDefault();
    setRescheduling(true);
    setRescheduleMsg('');
    try {
      await axiosClient.patch(`/orders/${id}/reschedule`, { newDeliveryDate: newDate, reason });
      setRescheduleMsg('Delivery rescheduled successfully.');
      loadOrder();
    } catch (err) {
      setRescheduleMsg(err.response?.data?.message || 'Failed to reschedule');
    } finally {
      setRescheduling(false);
    }
  };

  if (loading) return <p>Loading order...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (!order) return null;

  return (
    <div>
      <h2>Order {order.orderNumber}</h2>

      <div style={infoBox}>
        <Row label="Status" value={order.currentStatus} />
        <Row label="Route" value={`${order.pickupZone?.name} → ${order.dropZone?.name}`} />
        <Row label="Type" value={`${order.orderType} · ${order.paymentType}`} />
        <Row label="Billable Weight" value={`${order.package?.billableWeightKg} kg`} />
        <Row label="Total Charge" value={`₹${order.charge?.totalCharge}`} bold />
        {order.assignedAgent && <Row label="Delivery Agent" value={`${order.assignedAgent.name} (${order.assignedAgent.phone || 'no phone'})`} />}
      </div>

      {order.currentStatus === 'Failed' && (
        <div style={rescheduleBox}>
          <h3>Delivery Failed — Reschedule</h3>
          <form onSubmit={handleReschedule}>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
              style={inputStyle}
              min={new Date().toISOString().split('T')[0]}
            />
            <input
              placeholder="Reason / note (optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={inputStyle}
            />
            <button type="submit" disabled={rescheduling} style={btnStyle}>
              {rescheduling ? 'Rescheduling...' : 'Reschedule Delivery'}
            </button>
          </form>
          {rescheduleMsg && <p style={{ fontSize: 13, marginTop: 8 }}>{rescheduleMsg}</p>}
        </div>
      )}

      <h3 style={{ marginTop: 24 }}>Tracking Timeline</h3>
      <TrackingTimeline history={history} />
    </div>
  );
};

const Row = ({ label, value, bold }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: bold ? 'bold' : 'normal' }}>
    <span style={{ color: '#666' }}>{label}</span>
    <span>{value}</span>
  </div>
);

const infoBox = { border: '1px solid #ddd', borderRadius: 6, padding: 16, marginBottom: 16, background: '#fafafa' };
const rescheduleBox = { border: '1px solid #dc3545', borderRadius: 6, padding: 16, marginBottom: 16, background: '#fff5f5' };
const inputStyle = { display: 'block', width: '100%', padding: 10, marginBottom: 10, boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: 4 };
const btnStyle = { padding: '10px 16px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' };

export default TrackOrder;