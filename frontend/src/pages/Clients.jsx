import { useEffect, useState } from 'react';
import client from '../api/client';
import { useAuth } from '../auth/AuthContext';

const EMPTY = {
  client_code: '', client_name: '', address1: '', address2: '', address3: '',
  city: '', state: '', country: 'IN', pincode: '', contact_no: '', email: '', pan: '', gst: '',
};

export default function Clients() {
  const { isAdmin } = useAuth();
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  function load() {
    client.get('/clients/?page_size=100').then((res) => setClients(res.data.results));
  }

  useEffect(load, []);

  function startEdit(c) {
    setEditingId(c.id);
    setForm(c);
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await client.put(`/clients/${editingId}/`, form);
      } else {
        await client.post('/clients/', form);
      }
      resetForm();
      load();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || 'Save failed'));
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this client?')) return;
    await client.delete(`/clients/${id}/`);
    load();
  }

  return (
    <div>
      <h1>Clients</h1>

      {isAdmin && (
        <form className="card-form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit client' : 'New client'}</h2>
          <div className="form-grid">
            <label>Code<input required value={form.client_code} onChange={(e) => setForm({ ...form, client_code: e.target.value })} /></label>
            <label>Name<input required value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} /></label>
            <label>Address 1<input value={form.address1} onChange={(e) => setForm({ ...form, address1: e.target.value })} /></label>
            <label>Address 2<input value={form.address2} onChange={(e) => setForm({ ...form, address2: e.target.value })} /></label>
            <label>City<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
            <label>State<input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label>
            <label>Pincode<input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></label>
            <label>Contact No<input value={form.contact_no} onChange={(e) => setForm({ ...form, contact_no: e.target.value })} /></label>
            <label>Email<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label>PAN<input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} /></label>
            <label>GST<input value={form.gst} onChange={(e) => setForm({ ...form, gst: e.target.value })} /></label>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="form-actions">
            <button type="submit">{editingId ? 'Save' : 'Create'}</button>
            {editingId && <button type="button" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      )}

      <table className="data-table">
        <thead>
          <tr>
            <th>Code</th><th>Name</th><th>City</th><th>State</th><th>GST</th><th>Contact</th>
            {isAdmin && <th></th>}
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => (
            <tr key={c.id}>
              <td>{c.client_code}</td>
              <td>{c.client_name}</td>
              <td>{c.city}</td>
              <td>{c.state}</td>
              <td>{c.gst}</td>
              <td>{c.contact_no}</td>
              {isAdmin && (
                <td className="row-actions">
                  <button onClick={() => startEdit(c)}>Edit</button>
                  <button onClick={() => handleDelete(c.id)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
