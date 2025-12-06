import React, { useEffect, useState } from 'react';

import api from '../api';
import './CashierPage.css';

export default function CashierPage() {
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { if (tab === 'orders') load(); }, [tab]);

  async function load() {
    setLoading(true); setError(null);
    try {
      const res = await api.get('/orders');
      const orders = res.data?.orders || [];
      // Sort orders so the most recent orders appear first
      orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setOrders(orders);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load orders');
    } finally { setLoading(false); }
  }

  async function updateStatus(id, status) {
    try {
      await api.patch(`/orders/${id}`, { status });
      load();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to update status');
    }
  }

  function logout() {
    localStorage.removeItem('token');
    window.location.href = '/';
    // or: navigate('/');
  }

  const statusLabels = { pending: 'Pending', ready: 'Ready for Pickup', completed: 'Completed', cancelled: 'Cancelled' };

  // resolve relative image paths against API base URL
  function resolveImage(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `${api.defaults.baseURL}${path}`;
  }

  return (
    <div>
      <div className="top-controls">
        <button className={`btn ${tab === 'orders' ? 'tab-active' : ''}`} onClick={() => setTab('orders')}>Orders</button>
        <button className="btn logout" onClick={logout}>Logout</button>
      </div>

      {tab === 'orders' && (
        <div>
          <h2>Cashier - Orders</h2>
          {loading ? <div>Loading...</div> : error ? <div className="error">{error}</div> : (
            <div className="orders-grid">
              {orders.map(o => (
                <div key={o._id} className="order-card">
                  <div className="order-meta">
                    <div><strong>Order:</strong> {o._id}</div>
                    <div><strong>User:</strong> {o.user?.username || '—'}</div>
                    <div><strong>Total:</strong> ₱{Number(o.total || 0).toFixed(2)}</div>
                  </div>
                  <div className="order-items">
                    <strong>Items</strong>
                    <ul>
                      {(o.items || []).map((it, idx) => (
                        <li key={idx}>{it.qty}× {it.product?.name || 'item'} @ ₱{Number(it.price).toFixed(2)}</li>
                      ))}
                    </ul>
                  </div>
                  {o.description && (
                    <div style={{marginTop:8}}>
                      <strong>Customer note:</strong>
                      <div>{o.description}</div>
                    </div>
                  )}
                  {o.customerImage && (
                    <div style={{marginTop:8}}>
                      <strong>Customer photo:</strong>
                      <div>
                        <img src={resolveImage(o.customerImage)} alt="customer" style={{maxWidth:200, marginTop:6}} />
                      </div>
                    </div>
                  )}
                  <div className="status-row">
                    <div><strong>Status:</strong> {statusLabels[o.status] || o.status}</div>
                    <select value={o.status} onChange={e => updateStatus(o._id, e.target.value)} disabled={o.status === 'completed' || o.status === 'cancelled'}>
                      <option value="pending">Pending</option>
                      <option value="ready">Ready</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    {(o.status === 'completed' || o.status === 'cancelled') && <small style={{marginLeft:8, color:'#666'}}>{o.status === 'completed' ? 'Completed — no further changes allowed' : 'Cancelled — no further changes allowed'}</small>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
