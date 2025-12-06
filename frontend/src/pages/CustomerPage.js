import React, { useState, useEffect } from 'react';
import CustomerHome from './CustomerHome';
import CartPage from './CartPage';
import { useCart } from '../context/CartContext';
import api from '../api';
import './CustomerPage.css';
import { useNavigate } from 'react-router-dom';

export default function CustomerPage() {
  const [tab, setTab] = useState('home');
  const { count, clearCart } = useCart();
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [userError, setUserError] = useState(null);
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem('token');
    clearCart();
    navigate('/');
  }

  useEffect(() => {
    let mounted = true;
    async function loadUser() {
      setLoadingUser(true);
      setUserError(null);
      try {
        const res = await api.get('/auth/me');
        if (mounted) setUser(res.data?.user || null);
      } catch (err) {
        if (mounted) setUserError(err.response?.data?.message || err.message || 'Failed to load user');
      } finally {
        if (mounted) setLoadingUser(false);
      }
    }
    loadUser();
    return () => { mounted = false; };
  }, []);

  // orders for this customer
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadOrders() {
      if (tab !== 'orders') return;
      setOrdersLoading(true); setOrdersError(null);
      try {
        const res = await api.get('/orders');
        if (mounted) setOrders(res.data?.orders || []);
      } catch (err) {
        if (mounted) setOrdersError(err.response?.data?.message || err.message || 'Failed to load orders');
      } finally { if (mounted) setOrdersLoading(false); }
    }
    loadOrders();
    return () => { mounted = false; };
  }, [tab]);

  async function handleReload() {
    const amountStr = prompt('Enter amount to reload (PHP):', '100');
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (!amount || amount <= 0) return alert('Invalid amount');
    try {
      const res = await api.post('/wallet/reload', { amount, method: 'paypal' });
      // update local user ewallet
      setUser(prev => prev ? { ...prev, ewallet: res.data.balance } : prev);
      alert(`Reloaded: ₱${res.data.amount}. New balance: ₱${res.data.balance}`);
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Reload failed');
    }
  }

  return (
    <div>
      <h1>Customer Portal</h1>
      <div className="tabs">
        <button className={`tab-button ${tab==='home' ? 'active' : ''}`} onClick={() => setTab('home')}>Home</button>
        <button className={`tab-button ${tab==='profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>Profile</button>
        <button className={`tab-button ${tab==='orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>Orders</button>
        <button className={`tab-button ${tab==='cart' ? 'active' : ''}`} onClick={() => setTab('cart')}>Cart {count > 0 ? `(${count})` : ''}</button>
        <button className="tab-button" onClick={handleLogout}>Logout</button>
      </div>

      <div>
        {tab === 'home' && <CustomerHome />}
        {tab === 'profile' && (
          <div>
            <h3>Profile</h3>
            {loadingUser ? <div>Loading profile...</div> : userError ? <div className="error">{userError}</div> : (
              user ? (
                <div className="profile">
                  <p><strong>Username:</strong> {user.username}</p>
                  {user.name && <p><strong>Name:</strong> {user.name}</p>}
                  <p><strong>Role:</strong> {user.role}</p>
                  <p><strong>E-wallet:</strong> &#8369; {Number(user.ewallet || 0).toFixed(2)}</p>
                  <div className="profile-actions">
                    <button onClick={handleReload}>Reload E-wallet (mock PayPal)</button>
                  </div>
                </div>
              ) : (
                <div>No user data. Try logging in.</div>
              )
            )}
          </div>
        )}
        {tab === 'orders' && (
          <div>
            <h3>Your Orders</h3>
            {ordersLoading ? <div>Loading orders...</div> : ordersError ? <div className="error">{ordersError}</div> : (
              <div className="orders-grid">
                {orders.length === 0 ? <div>No orders yet.</div> : orders.map(o => (
                  <div key={o._id} className="order-card">
                    <div className="order-card-row">
                      <div><strong>Order:</strong> {o._id}</div>
                      <div><strong>Date:</strong> {new Date(o.createdAt).toLocaleString()}</div>
                      <div><strong>Total:</strong> ₱{Number(o.total || 0).toFixed(2)}</div>
                    </div>
                    <div className="mt8">
                      <strong>Items</strong>
                      <ul>
                        {(o.items || []).map((it, idx) => (
                          <li key={idx}>{it.qty}× {it.product?.name || 'item'} @ ₱{Number(it.price).toFixed(2)}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt8"><strong>Status:</strong> {o.status}</div>
                    {o.description && <div className="mt8"><strong>Note:</strong> {o.description}</div>}
                    {o.customerImage && <div className="mt8"><img src={(o.customerImage.startsWith('http') ? o.customerImage : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${o.customerImage}`)} alt="customer" className="order-image" /></div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'cart' && <CartPage />}
      </div>
    </div>
  );
}
