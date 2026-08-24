import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const STATUSES = ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed', 'Rescheduled'];

const STATUS_COLORS = {
  Placed: '#6c757d',
  'Picked Up': '#0d6efd',
  'In Transit': '#fd7e14',
  'Out for Delivery': '#6f42c1',
  Delivered: '#198754',
  Failed: '#dc3545',
  Rescheduled: '#ffc107',
};

const OrdersTable = () => {
  const [orders, setOrders] = useState([]);
  const [zones, setZones] = useState([]);
  const [agents, setAgents] = useState([]);
  const [filters, setFilters] = useState({ status: '', zone: '', agent: '' });
  const [loading, setLoading] = useState(true);
  const [manualAssignSelections, setManualAssignSelections] = useState({});

  const loadOrders = () => {
    setLoading(true);
    const params = {};
    if (filters.status) params.status = filters.status;
    if (filters.zone) params.zone = filters.zone;
    if (filters.agent) params.agent = filters.agent;

    axiosClient.get('/orders', { params }).then((res) => setOrders(res.data.orders)).finally(() => setLoading(false));
  };

  useEffect(() => {
    axiosClient.get('/zones').then((res) => setZones(res.data.zones));
    axiosClient.get('/users/agents').then((res) => setAgents(res.data.agents));
  }, []);

  useEffect(loadOrders, [filters]);

  const handleAutoAssign = async (orderId) => {
    try {
      await axiosClient.patch(`/orders/${orderId}/auto-assign`);
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Auto-assignment failed');
    }
  };

  const handleManualAssign = async (orderId) => {
    const agentId = manualAssignSelections[orderId];
    if (!agentId) return alert('Select an agent first');
    try {
      await axiosClient.patch(`/orders/${orderId}/assign`, { agentId });
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Manual assignment failed');
    }
  };

  const handleStatusOverride = async (orderId, status) => {
    try {
      await axiosClient.patch(`/orders/${orderId}/status`, { status, note: 'Overridden by admin' });
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleDelete = async (order) => {
    const confirmed = window.confirm(`Permanently delete order ${order.orderNumber}? This cannot be undone.`);
    if (!confirmed) return;
    try {
      await axiosClient.delete(`/orders/${order._id}`);
      loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete order');
    }
  };

  return (
    <div>
      <h2>All Orders</h2>

      <div style={filterBar}>
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} style={filterInput}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.zone} onChange={(e) => setFilters({ ...filters, zone: e.target.value })} style={filterInput}>
          <option value="">All Zones</option>
          {zones.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
        </select>
        <select value={filters.agent} onChange={(e) => setFilters({ ...filters, agent: e.target.value })} style={filterInput}>
          <option value="">All Agents</option>
          {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
      </div>

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders match these filters.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {orders.map((order) => (
            <div key={order._id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <strong>{order.orderNumber}</strong>
                  <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>
                    {order.customer?.name} ({order.customer?.email}) · {order.pickupZone?.name} → {order.dropZone?.name}
                  </p>
                  <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>
                    {order.orderType} · {order.paymentType} · ₹{order.charge?.totalCharge}
                  </p>
                  <p style={{ margin: '4px 0', fontSize: 13 }}>
                    Agent: {order.assignedAgent?.name || <em>Unassigned</em>}
                  </p>
                </div>
                <span style={{ ...badge, background: STATUS_COLORS[order.currentStatus] }}>{order.currentStatus}</span>
              </div>

              <div style={actionsRow}>
                {!order.assignedAgent && (
                  <>
                    <button onClick={() => handleAutoAssign(order._id)} style={smallBtn}>Auto-Assign</button>
                    <select
                      value={manualAssignSelections[order._id] || ''}
                      onChange={(e) => setManualAssignSelections({ ...manualAssignSelections, [order._id]: e.target.value })}
                      style={smallSelect}
                    >
                      <option value="">Select agent...</option>
                      {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                    </select>
                    <button onClick={() => handleManualAssign(order._id)} style={smallBtn}>Assign</button>
                  </>
                )}

                <select
                  onChange={(e) => e.target.value && handleStatusOverride(order._id, e.target.value)}
                  value=""
                  style={smallSelect}
                >
                  <option value="">Override status...</option>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>

                <button onClick={() => handleDelete(order)} style={deleteBtn}>Delete Order</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const filterBar = { display: 'flex', gap: 10, marginBottom: 20 };
const filterInput = { padding: 8, border: '1px solid #ccc', borderRadius: 4 };
const card = { border: '1px solid #ddd', borderRadius: 6, padding: 14, background: '#fff' };
const badge = { color: '#fff', fontSize: 12, padding: '4px 10px', borderRadius: 12, height: 'fit-content' };
const actionsRow = { display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' };
const smallBtn = { padding: '6px 14px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 };
const smallSelect = { padding: 6, border: '1px solid #ccc', borderRadius: 4, fontSize: 13 };
const deleteBtn = { padding: '6px 14px', background: 'transparent', color: '#dc3545', border: '1px solid #dc3545', borderRadius: 4, cursor: 'pointer', fontSize: 13, marginLeft: 'auto' };

export default OrdersTable;