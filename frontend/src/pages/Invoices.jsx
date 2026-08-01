import TransactionList from '../components/TransactionList';

export default function Invoices() {
  return <TransactionList endpoint="/invoices/" title="Invoices" requireAgainstInvoice={false} printKind="invoice" />;
}
