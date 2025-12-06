import React, { useEffect, useState } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';
import './CustomerHome.css';

export default function CustomerHome() {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const { addToCart } = useCart();

  function resolveImage(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    // prepend API base URL (api.defaults.baseURL is set in src/api.js)
    return `${api.defaults.baseURL}${path}`;
  }

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/foods');
        if (mounted) setFoods(res.data || []);
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to load foods');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  
  if (loading) return <div>Loading foods...</div>;
  if (error) return <div className="error">Error: {error}</div>;


  return (
    <div>
      <h2>Menu</h2>
      <div className="home-grid">
        {foods.map(f => (
          <div key={f._id} className="food-card" onClick={() => {
            if (f.status && f.status !== 'available') return alert('This food is currently unavailable');
            setSelected(f);
          }}>
            <div className="food-thumb-wrap">
              {f.image ? (
                <img src={resolveImage(f.image)} alt={f.name} className="food-image" />
              ) : (
                <div className="no-image">No image</div>
              )}
            </div>
            <div className="food-name">{f.name}</div>
            <div className="food-price">&#8369; {Number(f.price).toFixed(2)}</div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3>{selected.name}</h3>
              <div className="modal-body">
                <div className="modal-thumb">
                  {selected.image ? <img src={resolveImage(selected.image)} alt={selected.name} /> : <div style={{width:'100%', height:140, background:'#f0f0f0'}} />}
                </div>
                <div className="modal-details">
                  <p>{selected.description}</p>
                  <p className="modal-price">&#8369; {Number(selected.price).toFixed(2)}</p>
                  <div className="modal-actions">
                    <button className="btn" onClick={() => {
                      if (selected.status && selected.status !== 'available') return alert('This food is currently unavailable');
                      addToCart(selected); setSelected(null);
                    }}>Add to cart</button>
                    <button className="btn" onClick={() => setSelected(null)}>Close</button>
                  </div>
                </div>
              </div>
            </div>
        </div>
      )}
    </div>
  );
}
