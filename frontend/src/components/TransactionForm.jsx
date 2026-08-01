import { useEffect, useMemo, useState } from 'react';
import client from '../api/client';
import { computeHeaderTotals, computeLineTax } from '../utils/tax';

const EMPTY_LINE = { line_type: 'N', item: '', qty: '1', rate: '0', extra_desc: '' };
const EMPTY_REMARK_LINE = { line_type: 'R', item: '', qty: '0', rate: '0', extra_desc: '' };

export default function TransactionForm({ endpoint, requireAgainstInvoice, onCreated, onCancel }) {
  const [clients, setClients] = useState([]);
  const [items, setItems] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [clientId, setClientId] = useState('');
  const [invDate, setInvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [gstType, setGstType] = useState('S');
  const [remark, setRemark] = useState('');
  const [againstInvoice, setAgainstInvoice] = useState('');
  const [lines, setLines] = useState([{ ...EMPTY_LINE }]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    client.get('/clients/?page_size=200').then((res) => setClients(res.data.results));
    client.get('/items/?page_size=200').then((res) => setItems(res.data.results));
    if (requireAgainstInvoice) {
      client.get('/invoices/?page_size=200').then((res) => setInvoices(res.data.results));
    }
  }, [requireAgainstInvoice]);

  const itemsById = useMemo(() => Object.fromEntries(items.map((i) => [String(i.id), i])), [items]);

  const computedRows = useMemo(
    () =>
      lines.map((l) => {
        if (l.line_type === 'R') return computeLineTax(0, 0, 0, gstType);
        const item = itemsById[l.item];
        return computeLineTax(l.qty, l.rate, item?.gst_rate || 0, gstType);
      }),
    [lines, itemsById, gstType],
  );
  const totals = useMemo(() => computeHeaderTotals(computedRows), [computedRows]);

  function updateLine(idx, patch) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  function setLineType(idx, lineType) {
    updateLine(idx, lineType === 'R'
      ? { line_type: 'R', item: '', qty: '0', rate: '0' }
      : { line_type: 'N', qty: '1', rate: '0' });
  }

  function addLine() {
    setLines((prev) => [...prev, { ...EMPTY_LINE }]);
  }

  function addRemarkLine() {
    setLines((prev) => [...prev, { ...EMPTY_REMARK_LINE }]);
  }

  function removeLine(idx) {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }

  function selectInvoiceForReturn(id) {
    setAgainstInvoice(id);
    const inv = invoices.find((i) => String(i.id) === String(id));
    if (inv) {
      setClientId(String(inv.client));
      setGstType(inv.gst_type);
      setLines(inv.lines.map((l) => ({
        line_type: l.line_type,
        item: l.item ? String(l.item) : '',
        qty: l.qty,
        rate: l.rate,
        extra_desc: l.extra_desc,
      })));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!clientId) {
      setError('Select a client.');
      return;
    }
    if (requireAgainstInvoice && !againstInvoice) {
      setError('Select the invoice this return is against.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        client: Number(clientId),
        inv_date: invDate,
        gst_type: gstType,
        remark,
        line_items: lines.map((l) => ({
          line_type: l.line_type,
          item: l.line_type === 'R' ? null : Number(l.item),
          qty: l.line_type === 'R' ? 0 : l.qty,
          rate: l.line_type === 'R' ? 0 : l.rate,
          extra_desc: l.extra_desc,
        })),
      };
      if (requireAgainstInvoice) payload.against_invoice = Number(againstInvoice);

      await client.post(endpoint, payload);
      onCreated();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || 'Save failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <h2>New {requireAgainstInvoice ? 'Sales Return' : 'Invoice'}</h2>

      {requireAgainstInvoice && (
        <label>
          Against invoice
          <select required value={againstInvoice} onChange={(e) => selectInvoiceForReturn(e.target.value)}>
            <option value="">Select invoice...</option>
            {invoices.map((inv) => (
              <option key={inv.id} value={inv.id}>{inv.doc_no} — {inv.client_detail.client_name} — {inv.net_amt}</option>
            ))}
          </select>
        </label>
      )}

      <div className="form-grid">
        <label>
          Client
          <select required value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Select client...</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.client_code} — {c.client_name}</option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input type="date" required value={invDate} onChange={(e) => setInvDate(e.target.value)} />
        </label>
        <label>
          GST type
          <select value={gstType} onChange={(e) => setGstType(e.target.value)}>
            <option value="S">Same state (SGST+CGST)</option>
            <option value="I">Interstate (IGST)</option>
            <option value="U">Union territory (CGST+UTGST)</option>
          </select>
        </label>
        <label className="span-2">
          Remark
          <input value={remark} onChange={(e) => setRemark(e.target.value)} />
        </label>
      </div>

      <table className="line-table">
        <thead>
          <tr>
            <th>Type</th><th>Item</th><th>Description</th><th>Qty</th><th>Rate</th>
            <th>Amount</th><th>GST</th><th>Line total</th><th></th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, idx) => {
            const row = computedRows[idx];
            const isRemark = line.line_type === 'R';
            return (
              <tr key={idx}>
                <td>
                  <select value={line.line_type} onChange={(e) => setLineType(idx, e.target.value)}>
                    <option value="N">Normal</option>
                    <option value="R">Remark</option>
                  </select>
                </td>
                <td>
                  {isRemark ? (
                    <span className="muted-cell">—</span>
                  ) : (
                    <select required value={line.item} onChange={(e) => updateLine(idx, { item: e.target.value })}>
                      <option value="">Select item...</option>
                      {items.map((it) => (
                        <option key={it.id} value={it.id}>{it.item_code} — {it.item_name}</option>
                      ))}
                    </select>
                  )}
                </td>
                <td>
                  <input
                    placeholder={isRemark ? 'Remark text...' : ''}
                    value={line.extra_desc}
                    onChange={(e) => updateLine(idx, { extra_desc: e.target.value })}
                  />
                </td>
                <td>
                  {isRemark ? <span className="muted-cell">—</span> : (
                    <input type="number" step="0.001" style={{ width: '5rem' }} value={line.qty} onChange={(e) => updateLine(idx, { qty: e.target.value })} />
                  )}
                </td>
                <td>
                  {isRemark ? <span className="muted-cell">—</span> : (
                    <input type="number" step="0.01" style={{ width: '6rem' }} value={line.rate} onChange={(e) => updateLine(idx, { rate: e.target.value })} />
                  )}
                </td>
                <td>{isRemark ? '—' : row.amount.toFixed(2)}</td>
                <td>{isRemark ? '—' : row.gstAmt.toFixed(2)}</td>
                <td>{isRemark ? '—' : row.lineAmount.toFixed(2)}</td>
                <td>{lines.length > 1 && <button type="button" onClick={() => removeLine(idx)}>✕</button>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="form-actions">
        <button type="button" onClick={addLine}>+ Add line</button>
        <button type="button" onClick={addRemarkLine}>+ Add remark</button>
      </div>

      <div className="totals-box">
        <div>Taxable amount: <strong>{totals.amount.toFixed(2)}</strong></div>
        <div>SGST: {totals.sgst.toFixed(2)} · CGST: {totals.cgst.toFixed(2)} · IGST: {totals.igst.toFixed(2)} · UTGST: {totals.ugst.toFixed(2)}</div>
        <div>Round off: {totals.rndAmt.toFixed(2)}</div>
        <div>Net amount: <strong>{totals.netAmt.toFixed(2)}</strong></div>
      </div>

      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        <button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
