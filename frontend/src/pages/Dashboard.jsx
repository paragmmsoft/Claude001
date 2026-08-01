import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../auth/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [counts, setCounts] = useState({ invoices: null, salesReturns: null, clients: null, items: null });

  useEffect(() => {
    Promise.all([
      client.get('/invoices/?page=1'),
      client.get('/sales-returns/?page=1'),
      client.get('/clients/?page=1'),
      client.get('/items/?page=1'),
    ]).then(([inv, sr, cl, it]) => {
      setCounts({
        invoices: inv.data.count,
        salesReturns: sr.data.count,
        clients: cl.data.count,
        items: it.data.count,
      });
    });
  }, []);

  return (
    <div>
      <h1>Welcome, {user?.first_name || user?.username}</h1>
      <div className="stat-grid">
        <Link className="stat-card" to="/invoices">
          <span className="stat-value">{counts.invoices ?? '—'}</span>
          <span className="stat-label">Invoices</span>
        </Link>
        <Link className="stat-card" to="/sales-returns">
          <span className="stat-value">{counts.salesReturns ?? '—'}</span>
          <span className="stat-label">Sales Returns</span>
        </Link>
        <Link className="stat-card" to="/clients">
          <span className="stat-value">{counts.clients ?? '—'}</span>
          <span className="stat-label">Clients</span>
        </Link>
        <Link className="stat-card" to="/items">
          <span className="stat-value">{counts.items ?? '—'}</span>
          <span className="stat-label">Items</span>
        </Link>
      </div>
    </div>
  );
}
