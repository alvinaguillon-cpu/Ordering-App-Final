import React, { useEffect, useState } from 'react';
import api from '../api';
import Dashboard from './Dashboard';
import './CashierPage.css';

export default function CashierPage() {
  const [tab, setTab] = useState('dashboard');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { if (tab === 'orders') load(); }, [tab]);

  async function load() {
    setLoading(true); setError(null);
    try {
      const res = await api.get('/orders');
      const orders = res.data?.orders || [];
      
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


  const statusLabels = { pending: 'Pending', ready: 'Ready for Pickup', completed: 'Completed', cancelled: 'Cancelled' };


  // image resolution is handled inline when needed

  return (
    <div>
      <div className="top-controls">
        <button className={`btn ${tab === 'dashboard' ? 'tab-active' : ''}`} onClick={() => setTab('dashboard')}>Dashboard</button>
        <button className={`btn ${tab === 'orders' ? 'tab-active' : ''}`} onClick={() => setTab('orders')}>Orders</button>
      </div>

      {tab === 'dashboard' && <Dashboard />}

      {tab === 'orders' && (
        <div>
          <h2>Cashier - Orders</h2>
          {loading ? <div>Loading...</div> : error ? <div className="error">{error}</div> : (
            <div className="orders-grid">
              {orders.map(o => {
                const productImages = (o.items || []).map(it => (it.product && it.product.image) ? it.product.image : null).filter(Boolean).map(img => String(img).startsWith('http') ? String(img) : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${img}`);
                const customerImgRaw = o.customerImage || null;
                const customerImageUrl = customerImgRaw ? (String(customerImgRaw).startsWith('http') ? String(customerImgRaw) : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${customerImgRaw}`) : null;
                const mainImage = productImages[0] || customerImageUrl;
                return (
                  <div key={o._id} className="order-card">
                    <div className="order-card-left">
                      {mainImage ? <img src={mainImage} alt="main" className={`order-main-img ${mainImage === customerImageUrl ? 'customer' : ''}`} /> : <div style={{width:140,height:96,background:'#f3f4f6',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',color:'#6b7280'}}>No photo</div>}
                      <div className="thumbnails">
                        {productImages.slice(0,3).map((img, idx) => <img key={idx} src={img} alt={`thumb-${idx}`} />)}
                        {/* customer thumbnail removed - large customer image shows as main only */}
                      </div>
                    </div>
                    <div className="order-card-right">
                      <div className="order-card-header">
                        <div>
                          <div style={{fontWeight:700}}>Order #{String(o._id).slice(-6)}</div>
                          <div style={{fontSize:13,color:'#6b7280'}}>{o.user?.username || o.user?.email || ''}</div>
                        </div>
                        <div style={{textAlign:'right'}}>
                          <div className={`status-badge ${String(o.status || '').toLowerCase().replace(/\s+/g,'_')}`}>{statusLabels[o.status] || o.status}</div>
                          <div style={{fontSize:12,color:'#6b7280',marginTop:6}}>{new Date(o.createdAt).toLocaleString()}</div>
                        </div>
                      </div>
                      <div style={{marginTop:8}}>
                        <strong>Items</strong>
                        <ul style={{marginTop:6}}>
                          {(o.items || []).map((it, idx) => <li key={idx}>{it.qty}× {it.product?.name || 'item'} • ₱{Number(it.price).toFixed(2)}</li>)}
                        </ul>
                      </div>
                      {o.description && <div style={{marginTop:8}}><strong>Customer note:</strong><div>{o.description}</div></div>}
                      <div className="order-actions">
                        <select value={o.status} onChange={e => updateStatus(o._id, e.target.value)} disabled={o.status === 'completed' || o.status === 'cancelled'}>
                          <option value="pending">Pending</option>
                          <option value="ready">Ready</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        {(o.status === 'completed' || o.status === 'cancelled') && <small style={{marginLeft:8, color:'#666'}}>{o.status === 'completed' ? 'Completed — no further changes allowed' : 'Cancelled — no further changes allowed'}</small>}
                        <div style={{marginLeft:'auto', fontWeight:700}}>₱{Number(o.total || 0).toFixed(2)}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
