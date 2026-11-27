import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import PlanList from './components/PlanList';
import LoginPage from './components/LoginPage';
import MyOrders from './components/MyOrders';
import AdminOrders from './components/AdminOrders';

function App() {
  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        <Route path="/" element={user ? <PlanList /> : <Navigate to="/login" />} />
        <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/my-orders" element={user ? <MyOrders /> : <Navigate to="/login" />} />
        <Route path="/admin-orders" element={user?.role === 'admin' ? <AdminOrders /> : <Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;