import React, { useState, useEffect } from 'react';
import CustomerHome from './CustomerHome';
import Login from './Login';
import CartPage from './CartPage';
import { useCart } from '../context/CartContext';
import api from '../api';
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
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        <button onClick={() => setTab('home')} style={{fontWeight: tab==='home' ? 'bold' : 'normal'}}>Home</button>
        <button onClick={() => setTab('profile')} style={{fontWeight: tab==='profile' ? 'bold' : 'normal'}}>Profile</button>
        <button onClick={() => setTab('orders')} style={{fontWeight: tab==='orders' ? 'bold' : 'normal'}}>Orders</button>
        <button onClick={() => setTab('cart')} style={{fontWeight: tab==='cart' ? 'bold' : 'normal'}}>Cart {count > 0 ? `(${count})` : ''}</button>
        <button onClick={handleLogout}>Logout</button>
      </div>

      <div>
        {tab === 'home' && <CustomerHome />}
        {tab === 'profile' && (
          <div>
            <h3>Profile</h3>
            {loadingUser ? <div>Loading profile...</div> : userError ? <div style={{color:'red'}}>{userError}</div> : (
              user ? (
                <div style={{maxWidth:480}}>
                  <p><strong>Username:</strong> {user.username}</p>
                  {user.name && <p><strong>Name:</strong> {user.name}</p>}
                  <p><strong>Role:</strong> {user.role}</p>
                  <p><strong>E-wallet:</strong> &#8369; {Number(user.ewallet || 0).toFixed(2)}</p>
                  <div style={{marginTop:8}}>
                    <button onClick={handleReload}>Reload E-wallet (mock PayPal)</button>
                  </div>
                </div>
              ) : (
                <div>No user data. Try logging in.</div>
              )
            )}
          </div>
        )}
        {tab === 'orders' && <div><h3>Orders</h3><p>Order history (not implemented)</p></div>}
        {tab === 'cart' && <CartPage />}
      </div>
    </div>
  );
}
