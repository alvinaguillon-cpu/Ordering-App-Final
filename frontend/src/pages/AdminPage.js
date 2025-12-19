import React, { useEffect, useState } from 'react';
import api from '../api';
import Dashboard from './Dashboard';
import './AdminPage.css';

function FoodForm({ onSave, initial, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [price, setPrice] = useState(initial?.price || 0);
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState(initial?.status || 'available');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ name, description, price: Number(price), file, status });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} required />
      <div>
        <label style={{display:'block', marginBottom:6}}>Image (choose file)</label>
        <input type="file" accept="image/*" onChange={e=>{ setFile(e.target.files[0] || null); }} />
      </div>
      <textarea placeholder="Description" value={description} onChange={e=>setDescription(e.target.value)} />
      <input type="number" placeholder="Price" value={price} onChange={e=>setPrice(e.target.value)} required />
      <select value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="available">Available</option>
        <option value="unavailable">Unavailable</option>
      </select>
      <div style={{display:'flex', gap:8}}>
        <button type="submit" className="btn btn-add">Save</button>
        {onCancel && (
          <button type="button" className="btn btn-cancel" onClick={() => {
            // clear local state and notify parent
            setName(initial?.name || '');
            setDescription(initial?.description || '');
            setPrice(initial?.price || 0);
            setFile(null);
            setStatus(initial?.status || 'available');
            onCancel();
          }}>Cancel</button>
        )}
      </div>
    </form>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState('dashboard');
  const [foods, setFoods] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (tab === 'accounts') loadAccounts();
    if (tab === 'orders') loadOrders();
  }, [tab]);

  async function loadOrders() {
    setOrdersLoading(true); setOrdersError(null);
    try {
      const res = await api.get('/orders');
      setOrders(res.data?.orders || []);
    } catch (err) {
      setOrdersError(err.response?.data?.message || err.message || 'Failed to load orders');
    } finally { setOrdersLoading(false); }
  }

  

  async function load() {
    setLoading(true); setError(null);
    try { const res = await api.get('/foods'); setFoods(res.data || []); } catch (err) { setError(err.message || 'Failed'); }
    setLoading(false);
  }

  async function handleAdd(data) {
    try {
      if (data.file) {
        const form = new FormData();
        form.append('name', data.name);
        form.append('description', data.description || '');
        form.append('price', data.price);
        form.append('status', data.status || 'available');
        form.append('image', data.file);
        await api.post('/foods', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.post('/foods', { name: data.name, description: data.description, price: data.price, status: data.status });
      }
      load();
      setEditing(null);
    } catch (err) { alert(err.response?.data?.message || err.message || 'Failed to add'); }
  }

  async function handleUpdate(id, data) {
    try {
      if (data.file) {
        const form = new FormData();
        form.append('name', data.name);
        form.append('description', data.description || '');
        form.append('price', data.price);
        form.append('status', data.status || 'available');
        form.append('image', data.file);
        await api.put(`/foods/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else {
        await api.put(`/foods/${id}`, { name: data.name, description: data.description, price: data.price, status: data.status });
      }
      load();
      setEditing(null);
    } catch (err) { alert(err.response?.data?.message || err.message || 'Failed to update'); }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this food?')) return;
    try { await api.delete(`/foods/${id}`); load(); } catch (err) { alert(err.response?.data?.message || err.message || 'Failed to delete'); }
  }

  async function loadAccounts() {
    try {
      setLoading(true); setError(null);
      const res = await api.get('/auth/users');
      setAccounts(res.data?.users || []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load accounts');
    } finally {
      setLoading(false);
    }
  }

  async function changeAccountStatus(id, newStatus) {
    if (!window.confirm(`Change account status to '${newStatus}'?`)) return;
    try {
      const res = await api.patch(`/auth/users/${id}`, { status: newStatus });
    
      const msg = res.data?.message || 'User updated successfully';
      alert(msg);
      loadAccounts();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to update account');
    }
  }

  return (
    <div className="page">
      <div className="header-buttons">
        <button className={`tab-button ${tab==='dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>Dashboard</button>
        <button className={`tab-button ${tab==='foods' ? 'active' : ''}`} onClick={() => setTab('foods')}>Food Menu</button>
        <button className={`tab-button ${tab==='orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>Orders</button>
        <button className={`tab-button ${tab==='accounts' ? 'active' : ''}`} onClick={() => setTab('accounts')}>Accounts</button>
      </div>

      {tab === 'dashboard' && <Dashboard />}

      {tab === 'foods' && (
        <div>
          <h3>Foods</h3>
          {loading ? <div>Loading...</div> : error ? <div className="error">{error}</div> : (
            <div>
              <div style={{marginBottom:12}}>
                <button className="btn btn-add" onClick={() => setEditing({})}>Add Food</button>
              </div>
              {editing && (
                <div className="form-panel">
                  <h4>{editing._id ? 'Edit Food' : 'Add Food'}</h4>
                  <FoodForm
                    initial={editing._id ? editing : {}}
                    onSave={(data) => editing._id ? handleUpdate(editing._id, data) : handleAdd(data)}
                    onCancel={() => setEditing(null)}
                  />
                </div>
              )}
              <div className="food-list">
                {foods.map((f) => {
                  const src = f.image
                    ? (f.image.startsWith('http') ? f.image : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${f.image}`)
                    : null;

                  return (
                    <div key={f._id} className="food-card">
                      <div className="food-card-inner">
                        {src && <img src={src} alt={f.name} className="food-thumb" />}
                        <div className="food-meta">
                            <div className="food-name">{f.name}</div>
                            <div className="food-price">&#8369; {Number(f.price).toFixed(2)}</div>
                            <div className={`food-status ${f.status === 'available' ? 'available' : 'unavailable'}`}><strong>Status:</strong> {f.status}</div>
                        </div>
                      </div>
                      <div className="food-actions">
                        <button className="btn btn-edit" onClick={() => setEditing(f)}>Edit</button>
                        <button className="btn btn-delete" onClick={() => handleDelete(f._id)}>Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div>
          <h3>Orders</h3>
          {ordersLoading ? <div>Loading orders...</div> : ordersError ? <div className="error">{ordersError}</div> : (
            <div className="orders-grid">
              {orders.length === 0 ? <div>No orders found.</div> : orders.map(o => {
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
                        {/* customer thumbnail removed - only show as the large main image when present */}
                      </div>
                    </div>
                    <div className="order-card-right">
                      <div className="order-card-header">
                        <div>
                          <div style={{fontWeight:700}}>Order #{String(o._id).slice(-6)}</div>
                          <div style={{fontSize:13,color:'#6b7280'}}>{o.user?.username || o.user?.email || ''}</div>
                        </div>
                        <div style={{textAlign:'right'}}>
                          <div className={`status-badge ${String(o.status || '').toLowerCase().replace(/\s+/g,'_')}`}>{o.status}</div>
                          <div style={{fontSize:12,color:'#6b7280',marginTop:6}}>{new Date(o.createdAt).toLocaleString()}</div>
                        </div>
                      </div>
                      <div style={{marginTop:8}}>
                        <strong>Items</strong>
                        <ul style={{marginTop:6}}>
                          {(o.items || []).map((it, idx) => <li key={idx}>{it.qty}× {it.product?.name || 'item'} • ₱{Number(it.price).toFixed(2)}</li>)}
                        </ul>
                      </div>
                      <div className="order-actions">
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

      {tab === 'accounts' && (
        <div>
          <h3>Accounts</h3>
          {loading ? <div>Loading...</div> : error ? <div style={{color:'red'}}>{error}</div> : (
            <div className="accounts-grid">
              {accounts.map(u => {
                const avatar = u.avatar || null; // if your user model has avatar/image
                const avatarUrl = avatar ? (String(avatar).startsWith('http') ? String(avatar) : `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${avatar}`) : null;
                const initials = (u.username || u.email || 'U').split(' ').map(p => p[0]).slice(0,2).join('').toUpperCase();
                return (
                  <div key={u._id} className="account-card">
                    {avatarUrl ? <img src={avatarUrl} alt="avatar" className="account-avatar" /> : <div className="account-avatar" style={{display:'flex',alignItems:'center',justifyContent:'center',background:'#f3f4f6',fontWeight:700}}>{initials}</div>}
                    <div className="account-meta">
                      <div style={{fontWeight:700}}>{u.username} {u.isAdmin ? '(admin)' : ''}</div>
                      <div style={{color:'#6b7280'}}>Role: {u.role || 'user'}</div>
                      <div style={{color:'#374151'}}>Ewallet: ₱{Number(u.ewallet || 0).toFixed(2)} • Status: {u.status}</div>
                    </div>
                    <div className="account-actions">
                      {u.status !== 'suspended' ? (
                        <button onClick={() => changeAccountStatus(u._id, 'suspended')}>Suspend</button>
                      ) : (
                        <button onClick={() => changeAccountStatus(u._id, 'active')}>Activate</button>
                      )}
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
