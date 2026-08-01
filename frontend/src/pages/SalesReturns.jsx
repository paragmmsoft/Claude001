import TransactionList from '../components/TransactionList';

export default function SalesReturns() {
  return <TransactionList endpoint="/sales-returns/" title="Sales Returns" requireAgainstInvoice={true} printKind="sales-return" />;
}
