import { useEffect, useState } from 'react';
import client from '../api/client';
import { useAuth } from '../auth/AuthContext';

const EMPTY = { item_code: '', item_name: '', item_type: '', default_rate: '0', hsn_code: '', gst_rate: '0' };

export default function Items() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  function load() {
    client.get('/items/?page_size=100').then((res) => setItems(res.data.results));
  }

  useEffect(load, []);

  function startEdit(it) {
    setEditingId(it.id);
    setForm(it);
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
        await client.put(`/items/${editingId}/`, form);
      } else {
        await client.post('/items/', form);
      }
      resetForm();
      load();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || 'Save failed'));
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this item?')) return;
    await client.delete(`/items/${id}/`);
    load();
  }

  return (
    <div>
      <h1>Items</h1>

      {isAdmin && (
        <form className="card-form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit item' : 'New item'}</h2>
          <div className="form-grid">
            <label>Code<input required value={form.item_code} onChange={(e) => setForm({ ...form, item_code: e.target.value })} /></label>
            <label>Name<input required value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} /></label>
            <label>Type<input value={form.item_type} onChange={(e) => setForm({ ...form, item_type: e.target.value })} /></label>
            <label>Default Rate<input type="number" step="0.01" value={form.default_rate} onChange={(e) => setForm({ ...form, default_rate: e.target.value })} /></label>
            <label>HSN Code<input value={form.hsn_code} onChange={(e) => setForm({ ...form, hsn_code: e.target.value })} /></label>
            <label>GST Rate %<input type="number" step="0.01" value={form.gst_rate} onChange={(e) => setForm({ ...form, gst_rate: e.target.value })} /></label>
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
            <th>Code</th><th>Name</th><th>Type</th><th>Rate</th><th>HSN</th><th>GST %</th>
            {isAdmin && <th></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td>{it.item_code}</td>
              <td>{it.item_name}</td>
              <td>{it.item_type}</td>
              <td>{it.default_rate}</td>
              <td>{it.hsn_code}</td>
              <td>{it.gst_rate}</td>
              {isAdmin && (
                <td className="row-actions">
                  <button onClick={() => startEdit(it)}>Edit</button>
                  <button onClick={() => handleDelete(it.id)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
