import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import PlanList from './components/PlanList';
import Storefront from './components/Storefront';
import BoxDetails from './components/BoxDetails';
import LoginPage from './components/LoginPage';
import MyOrders from './components/MyOrders';
import CustomerAccount, { AccountOverview } from './components/CustomerAccount';
import AccountChat from './components/AccountChat';
import AdminOrders from './components/AdminOrders';
import NotFound from './components/NotFound';

function LoginRoute({ user }) {
  const { state } = useLocation();
  return user ? <Navigate to={state?.returnTo || "/"} state={state} replace /> : <LoginPage />;
}

function App() {
  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        <Route path="/" element={user?.role === 'admin' ? <PlanList /> : <Storefront />} />
        <Route path="/boxes/:id" element={<BoxDetails />} />
        <Route path="/login" element={<LoginRoute user={user} />} />
        <Route path="/account" element={<CustomerAccount />}>
          <Route index element={<AccountOverview />} />
          <Route path="subscriptions" element={<MyOrders />} />
          <Route path="chat/:orderId?" element={<AccountChat />} />
        </Route>
        <Route path="/my-orders" element={<Navigate to="/account/subscriptions" replace />} />
        <Route path="/admin-orders" element={user?.role === 'admin' ? <AdminOrders /> : <Navigate to="/" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}

export default App;