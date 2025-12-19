import React, { useState, useEffect } from 'react';
import CustomerHome from './CustomerHome';
import CartPage from './CartPage';
import Dashboard from './Dashboard';
import { useCart } from '../context/CartContext';
import api from '../api';
import './CustomerPage.css';

export default function CustomerPage() {
  const [tab, setTab] = useState('dashboard');
  const { count } = useCart();

  // orders for this customer
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [selectedImages, setSelectedImages] = useState({});

  useEffect(() => {
    let mounted = true;
    async function loadOrders() {
      if (tab !== 'orders') return;
      setOrdersLoading(true); setOrdersError(null);
      try {
        const res = await api.get('/orders');
        const fetched = res.data?.orders || [];
        if (mounted) setOrders(fetched);

        
        try {
          const unseenReady = (fetched || []).filter(o => o.status === 'ready' && o.readyNotified && !o.readySeen);
          for (const ord of unseenReady) {
            
            try {
              window.alert(`Your order ${ord._id} is ready for pickup.`);
              await api.put(`/orders/${ord._id}/acknowledge-ready`);
             
              if (mounted) setOrders(prev => prev.map(p => p._id === ord._id ? { ...p, readySeen: true } : p));
            } catch (e) {
              
              console.warn('Failed to acknowledge ready for order', ord._id, e && e.message);
            }
          }
        } catch (notifyErr) {
          console.warn('Error processing ready notifications', notifyErr && notifyErr.message);
        }
      } catch (err) {
        if (mounted) setOrdersError(err.response?.data?.message || err.message || 'Failed to load orders');
      } finally { if (mounted) setOrdersLoading(false); }
    }
    loadOrders();
    return () => { mounted = false; };
  }, [tab]);

  async function handleCancelOrder(orderId, orderTotal) {
    if (!window.confirm('Request cancellation for this order? A cashier will review. If approved you will receive a 50% refund.')) return;
    setCancellingOrderId(orderId);
    try {
      await api.put(`/orders/${orderId}/request-cancel`);
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: 'cancel_requested' } : o));
      alert('Cancel request submitted. A cashier will review your request.');
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to submit cancel request');
    } finally {
      setCancellingOrderId(null);
    }
  }

  function statusClass(status) {
    if (!status) return 'pending';
    return String(status).toLowerCase().replace(/\s+/g, '_');
  }

  function statusProgress(status) {
    switch ((status || '').toLowerCase()) {
      case 'pending': return 10;
      case 'paid': return 40;
      case 'ready': return 80;
      case 'completed': return 100;
      case 'cancel_requested': return 20;
      case 'cancelled': return 100;
      case 'refunded': return 100;
      default: return 0;
    }
  }

  return (
    <div>
      <div className="tabs">
        <button className={`tab-button ${tab==='dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>Dashboard</button>
        <button className={`tab-button ${tab==='home' ? 'active' : ''}`} onClick={() => setTab('home')}>Menu</button>
        <button className={`tab-button ${tab==='orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>Orders</button>
        <button className={`tab-button ${tab==='cart' ? 'active' : ''}`} onClick={() => setTab('cart')}>Cart {count > 0 ? `(${count})` : ''}</button>
      </div>

      <div>
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'home' && <CustomerHome />}
        {tab === 'orders' && (
          <div>
            <h3>Your Orders</h3>
            {ordersLoading ? <div>Loading orders...</div> : ordersError ? <div className="error">{ordersError}</div> : (
              <div className="orders-grid">
                {orders.length === 0 ? <div>No orders yet.</div> : orders.map(o => {
                 
                  const productImages = (o.items || []).map(it => (it.product && it.product.image) ? it.product.image : null).filter(Boolean).map(img => String(img).startsWith('http') ? String(img) : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${img}`);
                  const customerImgRaw = o.customerImage || null;
                  const customerImageUrl = customerImgRaw ? (String(customerImgRaw).startsWith('http') ? String(customerImgRaw) : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${customerImgRaw}`) : null;
                 
                  const defaultMain = (productImages && productImages.length > 0) ? productImages[0] : customerImageUrl;
                  const mainImage = selectedImages[o._id] || defaultMain;
                  const shortId = o._id ? String(o._id).slice(-6) : '';
                  return (
                    <div key={o._id} className={`order-card ${o.status === 'small' ? 'small' : ''}`}>
                      <div className="order-card-left">
                        {mainImage ? (
                          <img src={mainImage} alt="order" className={`order-main-img ${mainImage === customerImageUrl ? 'customer' : ''}`} />
                        ) : (
                          <div style={{width:140,height:96,display:'flex',alignItems:'center',justifyContent:'center',background:'#f3f4f6',borderRadius:8,color:'#6b7280'}}>No photo</div>
                        )}
                        <div className="thumbnails">
                          {productImages.slice(0,3).map((img, idx) => (
                            <img
                              key={idx}
                              src={img}
                              alt={`item-${idx}`}
                              className={mainImage === img ? 'active' : ''}
                              onClick={() => setSelectedImages(prev => ({ ...prev, [o._id]: img }))}
                            />
                          ))}
                      
                        </div>
                        <div className="order-total">₱{Number(o.total || 0).toFixed(2)}</div>
                        <div className="order-date">{new Date(o.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="order-card-right">
                        <div className="order-card-header">
                          <div>
                            <div className="order-id">Order #{shortId}</div>
                            <div className="order-meta">{o.customerName || o.customerEmail || ''}</div>
                          </div>
                          <div style={{display:'flex',flexDirection:'column',alignItems:'flex-end',gap:8}}>
                            <div className={`status-badge ${statusClass(o.status)}`}>{o.status}</div>
                            <div className="order-meta">{new Date(o.createdAt).toLocaleString()}</div>
                          </div>
                        </div>

                        <div className="order-summary">
                          <div className="order-items">
                            <ul>
                              {(o.items || []).map((it, idx) => (
                                <li key={idx}>{it.qty}× {it.product?.name || 'item'} • ₱{Number(it.price).toFixed(2)}</li>
                              ))}
                            </ul>
                            {o.description && <div className="mt8"><strong>Note:</strong> {o.description}</div>}
                          </div>
                        </div>

                        <div className="order-actions">
                          {o.status === 'pending' && (
                            <button
                              className="btn-cancel"
                              onClick={() => handleCancelOrder(o._id, o.total)}
                              disabled={cancellingOrderId === o._id}
                            >
                              {cancellingOrderId === o._id ? 'Cancelling...' : 'Request Cancel (50% refund)'}
                            </button>
                          )}
                          <button className="view-details" onClick={() => setExpandedOrderId(expandedOrderId === o._id ? null : o._id)}>
                            {expandedOrderId === o._id ? 'Hide Details' : 'View Details'}
                          </button>
                        </div>

                        <div className="order-progress" aria-hidden>
                          <div className="progress-bar" style={{width: `${statusProgress(o.status)}%`}} />
                        </div>

                        {expandedOrderId === o._id && (
                          <div className="mt8">
                            <strong>Full order id:</strong> {o._id}
                           
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {tab === 'cart' && <CartPage />}
      </div>
    </div>
  );
}
