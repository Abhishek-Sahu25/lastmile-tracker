import { useState } from 'react';
import axiosClient from '../../api/axiosClient';

// Mirrors the backend's VALID_TRANSITIONS map, so the agent only ever
// sees buttons for statuses they're actually allowed to move to next.
const VALID_TRANSITIONS = {
  Placed: ['Picked Up'],
  'Picked Up': ['In Transit'],
  'In Transit': ['Out for Delivery'],
  'Out for Delivery': ['Delivered', 'Failed'],
  Delivered: [],
  Failed: [],
  Rescheduled: ['Picked Up'],
};

/**
 * Renders the next-status buttons for a single order, and calls
 * onUpdated() after a successful status change so the parent list can refresh.
 */
const StatusUpdater = ({ order, onUpdated }) => {
  const [updating, setUpdating] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const nextStatuses = VALID_TRANSITIONS[order.currentStatus] || [];

  const handleUpdate = async (status) => {
    setError('');
    setUpdating(true);
    try {
      await axiosClient.patch(`/orders/${order._id}/status`, { status, note: note || undefined });
      setNote('');
      onUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  if (nextStatuses.length === 0) {
    return <p style={{ fontSize: 13, color: '#888', marginTop: 8 }}>No further action needed on this order.</p>;
  }

  return (
    <div style={{ marginTop: 10 }}>
      <input
        placeholder={order.currentStatus === 'Out for Delivery' ? 'Note (e.g. failure reason if marking Failed)' : 'Note (optional)'}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        style={noteInput}
      />
      <div style={{ display: 'flex', gap: 8 }}>
        {nextStatuses.map((status) => (
          <button
            key={status}
            onClick={() => handleUpdate(status)}
            disabled={updating}
            style={status === 'Failed' ? failBtn : primaryBtn}
          >
            {updating ? 'Updating...' : `Mark as ${status}`}
          </button>
        ))}
      </div>
      {error && <p style={{ color: 'red', fontSize: 13, marginTop: 6 }}>{error}</p>}
    </div>
  );
};

const noteInput = { display: 'block', width: '100%', padding: 8, marginBottom: 8, boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: 4, fontSize: 13 };
const primaryBtn = { padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 };
const failBtn = { ...primaryBtn, background: '#dc3545' };

export default StatusUpdater;