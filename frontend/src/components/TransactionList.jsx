import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import TransactionForm from './TransactionForm';

export default function TransactionList({ endpoint, title, requireAgainstInvoice, printKind }) {
  const [docs, setDocs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  function load() {
    client.get(`${endpoint}?page_size=100`).then((res) => setDocs(res.data.results));
  }

  useEffect(load, [endpoint]);

  function toggleExpand(id) {
    setExpandedId((cur) => (cur === id ? null : id));
  }

  async function handleDelete(id) {
    if (!confirm('Delete this document? This cannot be undone.')) return;
    await client.delete(`${endpoint}${id}/`);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h1>{title}</h1>
        {!showForm && <button onClick={() => setShowForm(true)}>+ New {title.slice(0, -1)}</button>}
      </div>

      {showForm && (
        <TransactionForm
          endpoint={endpoint}
          requireAgainstInvoice={requireAgainstInvoice}
          onCreated={() => { setShowForm(false); load(); }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <table className="data-table">
        <thead>
          <tr>
            <th>Doc No</th><th>Date</th><th>Client</th>
            {requireAgainstInvoice && <th>Against</th>}
            <th>Lines</th><th>Net Amount</th><th></th>
          </tr>
        </thead>
        <tbody>
          {docs.map((d) => (
            <Fragment key={d.id}>
              <tr className="clickable" onClick={() => toggleExpand(d.id)}>
                <td>{d.doc_no}</td>
                <td>{d.inv_date}</td>
                <td>{d.client_detail?.client_name}</td>
                {requireAgainstInvoice && <td>{d.against_no}</td>}
                <td>{d.no_line}</td>
                <td>{d.net_amt}</td>
                <td className="row-actions" onClick={(e) => e.stopPropagation()}>
                  <Link to={`/print/${printKind}/${d.id}`} target="_blank" rel="noopener">Print</Link>
                  <button onClick={() => handleDelete(d.id)}>Delete</button>
                </td>
              </tr>
              {expandedId === d.id && (
                <tr>
                  <td colSpan={requireAgainstInvoice ? 7 : 6}>
                    <table className="line-table nested">
                      <thead>
                        <tr><th>#</th><th>Item</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th><th>GST</th><th>Total</th></tr>
                      </thead>
                      <tbody>
                        {d.lines.map((l) => l.line_type === 'R' ? (
                          <tr key={l.id}>
                            <td>{l.line_no}</td>
                            <td colSpan={7} className="remark-line">Remark: {l.extra_desc}</td>
                          </tr>
                        ) : (
                          <tr key={l.id}>
                            <td>{l.line_no}</td>
                            <td>{l.item_name}</td>
                            <td>{l.extra_desc}</td>
                            <td>{l.qty}</td>
                            <td>{l.rate}</td>
                            <td>{l.amount}</td>
                            <td>{l.gst_amt}</td>
                            <td>{l.line_amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {d.remark && <p className="remark">Remark: {d.remark}</p>}
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
