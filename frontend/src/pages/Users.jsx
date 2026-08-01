import { useEffect, useState } from 'react';
import client from '../api/client';

const EMPTY = { username: '', first_name: '', last_name: '', email: '', role: 'USER', is_active: true, password: '' };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  function load() {
    client.get('/users/?page_size=100').then((res) => setUsers(res.data.results));
  }

  useEffect(load, []);

  function startEdit(u) {
    setEditingId(u.id);
    setForm({ ...u, password: '' });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form };
      if (editingId && !payload.password) delete payload.password;
      if (editingId) {
        await client.patch(`/users/${editingId}/`, payload);
      } else {
        await client.post('/users/', payload);
      }
      resetForm();
      load();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || 'Save failed'));
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this user?')) return;
    await client.delete(`/users/${id}/`);
    load();
  }

  return (
    <div>
      <h1>Users</h1>

      <form className="card-form" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit user' : 'New user'}</h2>
        <div className="form-grid">
          <label>Username<input required disabled={!!editingId} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></label>
          <label>First name<input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></label>
          <label>Last name<input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></label>
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <label>
            Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <label>
            Active
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
          </label>
          <label>
            {editingId ? 'New password (optional)' : 'Password'}
            <input type="password" required={!editingId} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="form-actions">
          <button type="submit">{editingId ? 'Save' : 'Create'}</button>
          {editingId && <button type="button" onClick={resetForm}>Cancel</button>}
        </div>
      </form>

      <table className="data-table">
        <thead>
          <tr><th>Username</th><th>Name</th><th>Email</th><th>Role</th><th>Active</th><th></th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{u.first_name} {u.last_name}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.is_active ? 'Yes' : 'No'}</td>
              <td className="row-actions">
                <button onClick={() => startEdit(u)}>Edit</button>
                <button onClick={() => handleDelete(u.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
