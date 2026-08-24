import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const AgentManager = () => {
  const [agents, setAgents] = useState([]);
  const [applications, setApplications] = useState([]);
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // per-agent zone-selection state, keyed by agent id -> array of selected zone ids
  const [zoneSelections, setZoneSelections] = useState({});

  const loadApplications = () => {
    axiosClient.get('/users/agents/applications', { params: { status: 'pending' } }).then((res) => setApplications(res.data.applications));
  };

  const reviewApplication = async (id, decision) => {
    try {
      await axiosClient.patch(`/users/agents/${id}/review`, { decision });
      loadApplications();
      loadAgents();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to review application');
    }
  };

  const loadAgents = () => {
    axiosClient.get('/users/agents').then((res) => {
      setAgents(res.data.agents);
      const selections = {};
      res.data.agents.forEach((a) => {
        selections[a._id] = a.agentProfile?.servingZones?.map((z) => z._id) || [];
      });
      setZoneSelections(selections);
    });
  };

  useEffect(() => {
    loadAgents();
    loadApplications();
    axiosClient.get('/zones').then((res) => setZones(res.data.zones));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await axiosClient.post('/users', { ...form, role: 'delivery_agent' });
      setForm({ name: '', email: '', password: '', phone: '' });
      loadAgents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create agent');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleZone = (agentId, zoneId) => {
    const current = zoneSelections[agentId] || [];
    const next = current.includes(zoneId) ? current.filter((z) => z !== zoneId) : [...current, zoneId];
    setZoneSelections({ ...zoneSelections, [agentId]: next });
  };

  const saveZones = async (agentId) => {
    try {
      await axiosClient.patch(`/users/agents/${agentId}/zones`, { zoneIds: zoneSelections[agentId] || [] });
      loadAgents();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update zones');
    }
  };

  const toggleAvailability = async (agent) => {
    try {
      await axiosClient.patch(`/users/agents/${agent._id}/availability`, { isAvailable: !agent.agentProfile.isAvailable });
      loadAgents();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update availability');
    }
  };

  return (
    <div>
      <h2>Delivery Agents</h2>

      {applications.length > 0 && (
        <div style={{ ...formBox, borderColor: 'var(--color-warning, #B8860B)', marginBottom: 24 }}>
          <h3>Pending Applications ({applications.length})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {applications.map((app) => (
              <div key={app._id} style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{app.name}</strong>
                  <p style={{ margin: '2px 0', fontSize: 13, color: '#666' }}>{app.email} · {app.phone}</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => reviewApplication(app._id, 'approved')} style={approveBtn}>Approve</button>
                  <button onClick={() => reviewApplication(app._id, 'rejected')} style={rejectBtn}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleCreate} style={formBox}>
        <h3>Add New Agent</h3>
        <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={inputStyle} />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required style={inputStyle} />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
        <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required style={inputStyle} />
        {error && <p style={{ color: 'red', fontSize: 13 }}>{error}</p>}
        <button type="submit" disabled={submitting} style={btnStyle}>
          {submitting ? 'Creating...' : 'Create Agent'}
        </button>
      </form>

      <h3>Existing Agents</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {agents.map((agent) => (
          <div key={agent._id} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong>{agent.name}</strong>
                <p style={{ margin: '2px 0', fontSize: 13, color: '#666' }}>{agent.email} · {agent.phone}</p>
                <p style={{ margin: '2px 0', fontSize: 13 }}>Active orders: {agent.agentProfile?.activeOrderCount ?? 0}</p>
              </div>
              <button onClick={() => toggleAvailability(agent)} style={agent.agentProfile?.isAvailable ? availBtn : unavailBtn}>
                {agent.agentProfile?.isAvailable ? 'Available' : 'Unavailable'}
              </button>
            </div>

            <p style={{ fontSize: 13, marginTop: 10, marginBottom: 6 }}><b>Serving Zones:</b></p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {zones.map((zone) => {
                const selected = (zoneSelections[agent._id] || []).includes(zone._id);
                return (
                  <button
                    key={zone._id}
                    onClick={() => toggleZone(agent._id, zone._id)}
                    style={selected ? zoneChipActive : zoneChip}
                  >
                    {zone.name}
                  </button>
                );
              })}
            </div>
            <button onClick={() => saveZones(agent._id)} style={{ ...smallBtn, marginTop: 8 }}>Save Zones</button>
          </div>
        ))}
        {agents.length === 0 && <p>No agents created yet.</p>}
      </div>
    </div>
  );
};

const formBox = { border: '1px solid #ddd', borderRadius: 6, padding: 16, marginBottom: 24, background: '#fafafa', maxWidth: 400 };
const inputStyle = { display: 'block', width: '100%', padding: 10, marginBottom: 10, boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: 4 };
const btnStyle = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' };
const smallBtn = { padding: '6px 14px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 };
const card = { border: '1px solid #ddd', borderRadius: 6, padding: 14, background: '#fff' };
const availBtn = { padding: '6px 14px', background: '#198754', color: '#fff', border: 'none', borderRadius: 12, cursor: 'pointer', fontSize: 12, height: 'fit-content' };
const unavailBtn = { ...availBtn, background: '#6c757d' };
const zoneChip = { padding: '4px 12px', border: '1px solid #ccc', borderRadius: 14, background: '#fff', cursor: 'pointer', fontSize: 12 };
const zoneChipActive = { ...zoneChip, background: '#1a1a2e', color: '#fff', borderColor: '#1a1a2e' };
const approveBtn = { padding: '6px 14px', background: '#198754', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 };
const rejectBtn = { padding: '6px 14px', background: '#dc3545', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 };

export default AgentManager;