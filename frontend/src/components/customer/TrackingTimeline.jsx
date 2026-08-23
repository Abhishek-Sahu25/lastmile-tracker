const STATUS_COLORS = {
  Placed: '#6c757d',
  'Picked Up': '#0d6efd',
  'In Transit': '#fd7e14',
  'Out for Delivery': '#6f42c1',
  Delivered: '#198754',
  Failed: '#dc3545',
  Rescheduled: '#ffc107',
};

/**
 * Renders TrackingHistory entries (oldest first) as a vertical timeline.
 * Purely presentational - takes the array returned by GET /api/orders/:id.
 */
const TrackingTimeline = ({ history }) => {
  if (!history || history.length === 0) {
    return <p style={{ color: '#888' }}>No tracking events yet.</p>;
  }

  return (
    <div>
      {history.map((entry, idx) => (
        <div key={entry._id} style={{ display: 'flex', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ ...dot, background: STATUS_COLORS[entry.status] || '#6c757d' }} />
            {idx < history.length - 1 && <div style={line} />}
          </div>
          <div style={{ paddingBottom: 20 }}>
            <strong>{entry.status}</strong>
            <p style={{ margin: '2px 0', fontSize: 13, color: '#666' }}>
              {new Date(entry.timestamp).toLocaleString()} · by {entry.changedByRole}
            </p>
            {entry.note && <p style={{ margin: '2px 0', fontSize: 13, color: '#444' }}>{entry.note}</p>}
          </div>
        </div>
      ))}
    </div>
  );
};

const dot = { width: 14, height: 14, borderRadius: '50%', flexShrink: 0, marginTop: 2 };
const line = { flex: 1, width: 2, background: '#ddd', minHeight: 20 };

export default TrackingTimeline;