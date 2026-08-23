import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

const STATUS_COLORS = {
  Placed: '#6c757d',
  'Picked Up': '#0d6efd',
  'In Transit': '#fd7e14',
  'Out for Delivery': '#6f42c1',
  Delivered: '#198754',
  Failed: '#dc3545',
  Rescheduled: '#ffc107',
};

const CustomerDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient
      .get('/orders')
      .then((res) => setOrders(res.data.orders))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading orders...</p>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>My Orders</h2>
        <Link to="/customer/place-order" style={newOrderBtn}>+ New Order</Link>
      </div>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {orders.length === 0 && !error && <p>You haven't placed any orders yet.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {orders.map((order) => (
          <Link key={order._id} to={`/customer/orders/${order._id}`} style={cardLink}>
            <div style={card}>
              <div>
                <strong>{order.orderNumber}</strong>
                <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>
                  {order.pickupZone?.name} → {order.dropZone?.name} · {order.orderType} · {order.paymentType}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ ...badge, background: STATUS_COLORS[order.currentStatus] || '#6c757d' }}>
                  {order.currentStatus}
                </span>
                <p style={{ margin: '4px 0', fontSize: 14 }}>₹{order.charge?.totalCharge}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

const newOrderBtn = { padding: '8px 16px', background: '#1a1a2e', color: '#fff', borderRadius: 4, textDecoration: 'none', fontSize: 14 };
const cardLink = { textDecoration: 'none', color: 'inherit' };
const card = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  border: '1px solid #ddd',
  borderRadius: 6,
  padding: 14,
  background: '#fff',
};
const badge = { color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 12 };

export default CustomerDashboard;