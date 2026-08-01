import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { ProtectedRoute } from './auth/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Items from './pages/Items';
import Invoices from './pages/Invoices';
import SalesReturns from './pages/SalesReturns';
import Users from './pages/Users';
import PrintDocument from './pages/PrintDocument';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/sales-returns" element={<SalesReturns />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/items" element={<Items />} />
        </Route>
        <Route path="/print/:kind/:id" element={<PrintDocument />} />
      </Route>

      <Route element={<ProtectedRoute adminOnly />}>
        <Route element={<Layout />}>
          <Route path="/users" element={<Users />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
