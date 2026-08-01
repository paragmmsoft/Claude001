// Client-side mirror of backend/transactions/services.py compute_line_tax /
// compute_header_totals, used only for a live preview before submit. The
// server recomputes and persists the authoritative totals on create.

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeLineTax(qty, rate, gstRate, gstType) {
  const amount = round2(Number(qty || 0) * Number(rate || 0));
  const gstAmt = round2((amount * Number(gstRate || 0)) / 100);

  let igst = 0, sgst = 0, cgst = 0, ugst = 0;
  if (gstType === 'I') {
    igst = gstAmt;
  } else if (gstType === 'U') {
    cgst = round2(gstAmt / 2);
    ugst = round2(gstAmt - cgst);
  } else {
    sgst = round2(gstAmt / 2);
    cgst = round2(gstAmt - sgst);
  }

  return { amount, gstAmt, igst, sgst, cgst, ugst, lineAmount: round2(amount + gstAmt) };
}

export function computeHeaderTotals(rows) {
  const sum = (key) => round2(rows.reduce((acc, r) => acc + r[key], 0));
  const lineAmount = sum('lineAmount');
  const netAmt = Math.round(lineAmount);
  return {
    amount: sum('amount'),
    gstAmt: sum('gstAmt'),
    igst: sum('igst'),
    sgst: sum('sgst'),
    cgst: sum('cgst'),
    ugst: sum('ugst'),
    lineAmount,
    rndAmt: round2(netAmt - lineAmount),
    netAmt,
  };
}
