import { useEffect, useState } from 'react';
import axiosClient from '../../api/axiosClient';

const ZoneManager = () => {
  const [zones, setZones] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pincodesInput, setPincodesInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // per-zone "add pincode" input state, keyed by zone id
  const [addPincodeInputs, setAddPincodeInputs] = useState({});

  const loadZones = () => {
    axiosClient.get('/zones').then((res) => setZones(res.data.zones));
  };

  useEffect(loadZones, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const pincodes = pincodesInput.split(',').map((p) => p.trim()).filter(Boolean);
      await axiosClient.post('/zones', { name, description, pincodes });
      setName('');
      setDescription('');
      setPincodesInput('');
      loadZones();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create zone');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddPincodes = async (zoneId) => {
    const raw = addPincodeInputs[zoneId] || '';
    const pincodes = raw.split(',').map((p) => p.trim()).filter(Boolean);
    if (pincodes.length === 0) return;

    try {
      await axiosClient.post(`/zones/${zoneId}/pincodes`, { pincodes });
      setAddPincodeInputs({ ...addPincodeInputs, [zoneId]: '' });
      loadZones();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add pincodes');
    }
  };

  return (
    <div>
      <h2>Zones</h2>

      <form onSubmit={handleCreate} style={formBox}>
        <h3>Create New Zone</h3>
        <input placeholder="Zone name (e.g. Zone North)" value={name} onChange={(e) => setName(e.target.value)} required style={inputStyle} />
        <input placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} style={inputStyle} />
        <input
          placeholder="Pincodes, comma-separated (e.g. 110001, 110002)"
          value={pincodesInput}
          onChange={(e) => setPincodesInput(e.target.value)}
          style={inputStyle}
        />
        {error && <p style={{ color: 'red', fontSize: 13 }}>{error}</p>}
        <button type="submit" disabled={submitting} style={btnStyle}>
          {submitting ? 'Creating...' : 'Create Zone'}
        </button>
      </form>

      <h3>Existing Zones</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {zones.map((zone) => (
          <div key={zone._id} style={card}>
            <strong>{zone.name}</strong>
            {zone.description && <p style={{ margin: '4px 0', fontSize: 13, color: '#666' }}>{zone.description}</p>}
            <p style={{ margin: '4px 0', fontSize: 13 }}>
              <b>Pincodes:</b> {zone.pincodes?.length ? zone.pincodes.join(', ') : 'none yet'}
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                placeholder="Add pincodes, comma-separated"
                value={addPincodeInputs[zone._id] || ''}
                onChange={(e) => setAddPincodeInputs({ ...addPincodeInputs, [zone._id]: e.target.value })}
                style={{ ...inputStyle, marginBottom: 0, flex: 1 }}
              />
              <button onClick={() => handleAddPincodes(zone._id)} style={smallBtn}>Add</button>
            </div>
          </div>
        ))}
        {zones.length === 0 && <p>No zones created yet.</p>}
      </div>
    </div>
  );
};

const formBox = { border: '1px solid #ddd', borderRadius: 6, padding: 16, marginBottom: 24, background: '#fafafa' };
const inputStyle = { display: 'block', width: '100%', padding: 10, marginBottom: 10, boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: 4 };
const btnStyle = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' };
const smallBtn = { padding: '8px 16px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 13 };
const card = { border: '1px solid #ddd', borderRadius: 6, padding: 14, background: '#fff' };

export default ZoneManager;