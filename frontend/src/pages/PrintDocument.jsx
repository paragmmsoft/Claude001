import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import client from '../api/client';
import { amountInWords } from '../utils/numberToWords';

const KIND_CONFIG = {
  invoice: { endpoint: '/invoices/', title: 'TAX INVOICE', ruleNote: '(See rule 7, for a Tax invoice referred in section 3)' },
  'sales-return': { endpoint: '/sales-returns/', title: 'CREDIT NOTE', ruleNote: '' },
};

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

function ClientBlock({ client: c }) {
  return (
    <>
      <div className="print-strong">{c.client_name}</div>
      {c.address1 && <div>{c.address1}</div>}
      {c.address2 && <div>{c.address2}</div>}
      {c.address3 && <div>{c.address3}</div>}
      {(c.city || c.state || c.pincode) && (
        <div>{[c.city, c.state, c.pincode].filter(Boolean).join(', ')}</div>
      )}
      {c.gst && <div>GST No : {c.gst}</div>}
    </>
  );
}

export default function PrintDocument() {
  const { kind, id } = useParams();
  const navigate = useNavigate();
  const config = KIND_CONFIG[kind];
  const [doc, setDoc] = useState(null);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!config) return;
    Promise.all([
      client.get(`${config.endpoint}${id}/`),
      client.get('/company-profile/'),
    ])
      .then(([docRes, profileRes]) => {
        setDoc(docRes.data);
        setProfile(profileRes.data);
      })
      .catch(() => setError('Could not load this document.'));
  }, [config, id]);

  if (!config) return <p className="page-loading">Unknown print type.</p>;
  if (error) return <p className="page-loading">{error}</p>;
  if (!doc || !profile) return <p className="page-loading">Loading...</p>;

  const qtyTotal = doc.lines.reduce((sum, l) => sum + Number(l.qty || 0), 0);

  return (
    <div className="print-page">
      <div className="print-toolbar no-print">
        <button type="button" onClick={() => navigate(-1)}>&larr; Back</button>
        <button type="button" onClick={() => window.print()}>Print</button>
      </div>

      <div className="print-sheet">
        <div className="print-section print-header">
          <div className="print-company-name">{profile.name}</div>
          {profile.address && <div>{profile.address}</div>}
          <div>
            {profile.mobile && `Mobile :${profile.mobile}`}
            {profile.mobile && profile.email && '  '}
            {profile.email && `Email : ${profile.email}`}
          </div>
          {profile.gstin && <div>GSTIN : {profile.gstin}</div>}
        </div>

        <div className="print-section print-title">{config.title}</div>
        {config.ruleNote && <div className="print-section print-subtitle">{config.ruleNote}</div>}

        <div className="print-row print-section">
          <div className="print-col-label">Billing Details</div>
          <div className="print-col-value">
            Bill No. : {doc.print_no} &nbsp;&nbsp;&nbsp; Date. : {formatDate(doc.inv_date)}
          </div>
        </div>
        <div className="print-row print-section">
          <div className="print-col-label"><ClientBlock client={doc.client_detail} /></div>
          <div className="print-col-value">
            Place of Supply : {doc.client_detail.state}
            {kind === 'sales-return' && doc.against_no && (
              <div style={{ marginTop: '0.5rem' }}>Against Invoice : {doc.against_no}</div>
            )}
          </div>
        </div>

        <div className="print-row print-section">
          <div className="print-col-label">Shipping Details</div>
          <div className="print-col-value">Bank Details</div>
        </div>
        <div className="print-row print-section">
          <div className="print-col-label"><ClientBlock client={doc.client_detail} /></div>
          <div className="print-col-value">
            {profile.bank_account_no && <div>Bank Account No: {profile.bank_account_no}</div>}
            {(profile.bank_name || profile.bank_ifsc) && (
              <div>BANK: {profile.bank_name} {profile.bank_ifsc && `IFSC: ${profile.bank_ifsc}`}</div>
            )}
            {profile.cheque_favour_name && (
              <div>Please pay cheque in the favour of {profile.cheque_favour_name}</div>
            )}
          </div>
        </div>

        <table className="print-lines">
          <thead>
            <tr>
              <th>Sr No</th>
              <th>Particulars</th>
              <th>HSN Code</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amt</th>
              <th>Disc</th>
              <th>Assessible Value</th>
              <th>GST</th>
              <th>SGST</th>
              <th>CGST</th>
              <th>IGST</th>
              <th>Final Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((l) => l.line_type === 'R' ? (
              <tr key={l.id}>
                <td>{l.line_no}</td>
                <td colSpan={12} className="print-remark">{l.extra_desc}</td>
              </tr>
            ) : (
              <tr key={l.id}>
                <td>{l.line_no}</td>
                <td className="print-particulars">
                  {l.item_name}
                  {l.extra_desc && <div className="print-desc">{l.extra_desc}</div>}
                </td>
                <td>{l.hsn_code}</td>
                <td>{Number(l.qty)}</td>
                <td>{Number(l.rate).toFixed(2)}</td>
                <td>{Number(l.amount).toFixed(2)}</td>
                <td>0.00</td>
                <td>{Number(l.amount).toFixed(2)}</td>
                <td>{Number(l.gst_rate)}</td>
                <td>{Number(l.sgst_amt).toFixed(2)}</td>
                <td>{Number(l.cgst_amt).toFixed(2)}</td>
                <td>{Number(l.igst_amt).toFixed(2)}</td>
                <td>{Number(l.line_amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td></td>
              <td className="print-strong">TOTAL</td>
              <td></td>
              <td>{qtyTotal}</td>
              <td></td>
              <td>{Number(doc.line_amount).toFixed(2)}</td>
              <td>0.00</td>
              <td>{Number(doc.line_amount).toFixed(2)}</td>
              <td></td>
              <td>{Number(doc.sgst_amt).toFixed(2)}</td>
              <td>{Number(doc.cgst_amt).toFixed(2)}</td>
              <td>{Number(doc.igst_amt).toFixed(2)}</td>
              <td>{Number(doc.net_amt).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="print-row print-section">
          <div className="print-col-label">{amountInWords(doc.net_amt)}</div>
          <div className="print-col-value print-summary">
            <div><span>Total Assessible Value</span><span>{Number(doc.line_amount).toFixed(2)}</span></div>
            <div><span>Total SGST</span><span>{Number(doc.sgst_amt).toFixed(2)}</span></div>
            <div><span>Total CGST</span><span>{Number(doc.cgst_amt).toFixed(2)}</span></div>
            <div><span>Total IGST</span><span>{Number(doc.igst_amt).toFixed(2)}</span></div>
            <div className="print-strong"><span>Total Amount Payable</span><span>{Number(doc.net_amt).toFixed(2)}</span></div>
          </div>
        </div>

        <div className="print-row print-section print-footer-row">
          <div className="print-col-label">
            <div className="print-strong">TERMS &amp; CONDITIONS</div>
            {(profile.terms || '').split('\n').filter(Boolean).map((t, i) => (
              <div key={i}>{i + 1}.) {t}</div>
            ))}
          </div>
          <div className="print-col-value print-signatory">
            <div>Tax payable on rev charge: {profile.reverse_charge_applicable ? 'YES' : 'NO'}</div>
            <div className="print-strong">FOR {profile.name}</div>
            <div className="print-signature-space"></div>
            <div>{profile.signatory_label}</div>
          </div>
        </div>

        {profile.footer_tagline && (
          <div className="print-section print-tagline">{profile.footer_tagline}</div>
        )}
      </div>
    </div>
  );
}
