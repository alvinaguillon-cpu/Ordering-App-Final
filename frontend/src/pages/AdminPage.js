import React, { useEffect, useState } from 'react';
import api from '../api';
import './AdminPage.css';

function FoodForm({ onSave, initial }) {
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
      <div>
        <button type="submit">Save</button>
      </div>
    </form>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState('foods');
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

  async function updateOrderStatus(id, status) {
    if (!window.confirm(`Change order status to '${status}'?`)) return;
    try {
      await api.patch(`/orders/${id}`, { status });
      loadOrders();
    } catch (err) { alert(err.response?.data?.message || err.message || 'Failed to update order'); }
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
      await api.patch(`/auth/users/${id}`, { status: newStatus });
      loadAccounts();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to update account');
    }
  }

  return (
    <div className="page">
      <h2>Admin Portal</h2>
      <div className="header-buttons">
        <button className={`tab-button ${tab==='foods' ? 'active' : ''}`} onClick={() => setTab('foods')}>Food Menu</button>
        <button className={`tab-button ${tab==='orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>Orders</button>
        <button className={`tab-button ${tab==='accounts' ? 'active' : ''}`} onClick={() => setTab('accounts')}>Accounts</button>
        <button className="logout-btn" onClick={() => { localStorage.removeItem('token'); window.location.href = '/'; }}>Logout</button>
      </div>

      {tab === 'foods' && (
        <div>
          <h3>Foods</h3>
          {loading ? <div>Loading...</div> : error ? <div className="error">{error}</div> : (
            <div>
              <div style={{marginBottom:12}}>
                <button onClick={() => setEditing({})}>Add Food</button>
              </div>
              {editing && (
                <div className="form-panel">
                  <h4>{editing._id ? 'Edit Food' : 'Add Food'}</h4>
                  <FoodForm initial={editing._id ? editing : {}} onSave={(data) => editing._id ? handleUpdate(editing._id, data) : handleAdd(data)} />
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
                        <button onClick={() => setEditing(f)}>Edit</button>
                        <button onClick={() => handleDelete(f._id)}>Delete</button>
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
            <div style={{display:'grid', gap:12}}>
              {orders.length === 0 ? <div>No orders found.</div> : orders.map(o => (
                <div key={o._id} style={{border:'1px solid #ddd', padding:12}}>
                  <div style={{display:'flex', justifyContent:'space-between'}}>
                    <div><strong>Order:</strong> {o._id}</div>
                    <div><strong>User:</strong> {o.user?.username || '—'}</div>
                    <div><strong>Date:</strong> {new Date(o.createdAt).toLocaleString()}</div>
                    <div><strong>Total:</strong> ₱{Number(o.total || 0).toFixed(2)}</div>
                  </div>
                  <div style={{marginTop:8}}>
                    <strong>Items</strong>
                    <ul>
                      {(o.items || []).map((it, idx) => (
                        <li key={idx}>{it.qty}× {it.product?.name || 'item'} @ ₱{Number(it.price).toFixed(2)}</li>
                      ))}
                    </ul>
                  </div>
                  <div style={{marginTop:8}}><strong>Status:</strong> {o.status}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'accounts' && (
        <div>
          <h3>Accounts</h3>
          {loading ? <div>Loading...</div> : error ? <div style={{color:'red'}}>{error}</div> : (
            <div style={{display:'grid', gap:8}}>
              {accounts.map(u => (
                <div key={u._id} style={{border:'1px solid #ddd', padding:8, display:'flex', alignItems:'center', justifyContent:'space-between'}}>
                  <div>
                    <div style={{fontWeight:700}}>{u.username} {u.isAdmin ? '(admin)' : ''}</div>
                    <div>Role: {u.role} • Ewallet: ₱{Number(u.ewallet || 0).toFixed(2)}</div>
                    <div>Status: {u.status}</div>
                  </div>
                  <div style={{display:'flex', gap:8}}>
                    {u.status !== 'suspended' ? (
                      <button onClick={() => changeAccountStatus(u._id, 'suspended')}>Suspend</button>
                    ) : (
                      <button onClick={() => changeAccountStatus(u._id, 'active')}>Activate</button>
                    )}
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
