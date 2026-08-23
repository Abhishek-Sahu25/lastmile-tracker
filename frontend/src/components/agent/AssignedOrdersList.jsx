import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import StatusUpdater from './StatusUpdater';

const STATUS_COLORS = {
  Placed: '#6c757d',
  'Picked Up': '#0d6efd',
  'In Transit': '#fd7e14',
  'Out for Delivery': '#6f42c1',
  Delivered: '#198754',
  Failed: '#dc3545',
  Rescheduled: '#ffc107',
};

const AssignedOrdersList = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);

  const loadOrders = () => {
    setLoading(true);
    // Backend already scopes GET /orders to assignedAgent = current agent
    axiosClient.get('/orders').then((res) => setOrders(res.data.orders)).finally(() => setLoading(false));
  };

  useEffect(loadOrders, []);

  const activeOrders = orders.filter((o) => !['Delivered', 'Failed'].includes(o.currentStatus));
  const completedOrders = orders.filter((o) => ['Delivered', 'Failed'].includes(o.currentStatus));
  const visibleOrders = showCompleted ? completedOrders : activeOrders;

  if (loading) return <p>Loading your deliveries...</p>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>My Deliveries</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setShowCompleted(false)} style={!showCompleted ? tabActive : tab}>
            Active ({activeOrders.length})
          </button>
          <button onClick={() => setShowCompleted(true)} style={showCompleted ? tabActive : tab}>
            Completed ({completedOrders.length})
          </button>
        </div>
      </div>

      {visibleOrders.length === 0 && <p style={{ marginTop: 16 }}>Nothing here right now.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
        {visibleOrders.map((order) => (
          <div key={order._id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <strong>{order.orderNumber}</strong>
                <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>
                  {order.customer?.name} · {order.customer?.phone}
                </p>
                <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>
                  {order.pickupZone?.name} → {order.dropZone?.name} · {order.paymentType}
                </p>
              </div>
              <span style={{ ...badge, background: STATUS_COLORS[order.currentStatus] }}>{order.currentStatus}</span>
            </div>

            {!showCompleted && <StatusUpdater order={order} onUpdated={loadOrders} />}
          </div>
        ))}
      </div>
    </div>
  );
};

const tab = { padding: '6px 14px', background: '#fff', border: '1px solid #1a1a2e', color: '#1a1a2e', borderRadius: 4, cursor: 'pointer', fontSize: 13 };
const tabActive = { ...tab, background: '#1a1a2e', color: '#fff' };
const card = { border: '1px solid #ddd', borderRadius: 6, padding: 14, background: '#fff' };
const badge = { color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 12, height: 'fit-content' };

export default AssignedOrdersList;