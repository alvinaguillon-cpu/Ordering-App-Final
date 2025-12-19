import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link, useNavigate } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import CustomerPage from './pages/CustomerPage';
import { CartProvider } from './context/CartContext';
import AdminPage from './pages/AdminPage';
import CashierPage from './pages/CashierPage';
import CheckoutPage from './pages/CheckoutPage';
import api from './api';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
      <HeaderWithRoute />
      <main>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/customer" element={<CustomerPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/cashier" element={<CashierPage />} />
          <Route path="/" element={<Login />} />
        </Routes>
      </main>
      </CartProvider>
    </BrowserRouter>
  );
}

function HeaderWithRoute() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/';
  return !isAuthPage ? <Header /> : null;
}

function Header(){
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let mounted = true;
    function refresh() {
      if (!mounted) return;
      setToken(localStorage.getItem('token'));
    }
    window.addEventListener('authChanged', refresh);
    window.addEventListener('storage', refresh);
    return () => { mounted = false; window.removeEventListener('authChanged', refresh); window.removeEventListener('storage', refresh); };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function fetchUser() {
      if (!token) {
        if (mounted) setUser(null);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get('/auth/me');
        if (mounted) setUser(res.data?.user);
      } catch (err) {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchUser();
    return () => { mounted = false; };
  }, [token]);

  function logout(){
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('authChanged'));
    navigate('/');
  }

  async function handleReload() {
    const amountStr = prompt('Enter amount to reload (PHP):', '100');
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (!amount || amount <= 0) return alert('Invalid amount');
    try {
      const res = await api.post('/wallet/reload', { amount, method: 'paypal' });
      setUser(prev => prev ? { ...prev, ewallet: res.data.balance } : prev);
      alert(`Reloaded: ₱${res.data.amount}. New balance: ₱${res.data.balance}`);
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Reload failed');
    }
  }

  return (
    <header className="header">
      <div className="header-nav">
        {token && user ? (
          <>
            <div className="nav-tabs">
              {(user.isAdmin || user.role === 'admin') && (
                <Link to="/admin" className={`nav-tab ${location.pathname === '/admin' || location.pathname === '/checkout' ? 'active' : ''}`}>Admin Portal</Link>
              )}
              {user.role === 'cashier' && (
                <Link to="/cashier" className={`nav-tab ${location.pathname === '/cashier' ? 'active' : ''}`}>Cashier</Link>
              )}
              {user.role === 'customer' && (
                <Link to="/customer" className={`nav-tab ${location.pathname === '/customer' || location.pathname === '/checkout' ? 'active' : ''}`}>Customer</Link>
              )}
            </div>
            <div className="header-actions">
              <span className="user-info clickable" onClick={() => setShowProfileModal(true)}>👤 {user.username}</span>
              <button className="logout-btn" onClick={logout}>Logout</button>
            </div>
          </>
        ) : (
          <div className="header-actions">
            <button className="logout-btn" onClick={logout}>Logout</button>
          </div>
        )}
      </div>

      {showProfileModal && user && (
        <div className="modal-overlay" onClick={() => setShowProfileModal(false)}>
          <div className="modal-content profile-modal" onClick={(e) => e.stopPropagation()}>
            <h3>My Profile</h3>
            <div className="profile">
              <p><strong>Username:</strong> {user.username}</p>
              {user.name && <p><strong>Name:</strong> {user.name}</p>}
              <p><strong>Role:</strong> {user.role}</p>
              {(user.role === 'customer' || user.role === 'admin' || user.isAdmin) && (
                <p><strong>E-wallet:</strong> &#8369; {Number(user.ewallet || 0).toFixed(2)}</p>
              )}
              <div className="profile-actions">
                {user.role === 'customer' && (
                  <button onClick={handleReload}>Reload E-wallet</button>
                )}
                <button onClick={() => setShowProfileModal(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
