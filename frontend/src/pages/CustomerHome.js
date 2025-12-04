import React, { useEffect, useState } from 'react';
import api from '../api';
import { useCart } from '../context/CartContext';

export default function CustomerHome() {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const { addToCart } = useCart();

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
  if (error) return <div style={{color:'red'}}>Error: {error}</div>;


  return (
    <div>
      <h2>Menu</h2>
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:12}}>
        {foods.map(f => (
          <div key={f._id} style={{border:'1px solid #ddd', padding:8, borderRadius:6, cursor:'pointer'}} onClick={() => setSelected(f)}>
            <div style={{height:140, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', marginBottom:8}}>
              {f.image ? (
                <img src={f.image} alt={f.name} style={{maxWidth:'100%', maxHeight:'100%'}} />
              ) : (
                <div style={{width:'100%', height:'100%', background:'#f0f0f0', display:'flex', alignItems:'center', justifyContent:'center'}}>No image</div>
              )}
            </div>
            <div style={{fontWeight:600}}>{f.name}</div>
            <div style={{color:'#333'}}>&#8369; {Number(f.price).toFixed(2)}</div>
          </div>
        ))}
      </div>

      {selected && (
        <div style={{position:'fixed', left:0, top:0, right:0, bottom:0, background:'rgba(0,0,0,0.4)', display:'flex', alignItems:'center', justifyContent:'center'}} onClick={() => setSelected(null)}>
          <div style={{width:560, background:'#fff', padding:16, borderRadius:8}} onClick={(e) => e.stopPropagation()}>
            <h3>{selected.name}</h3>
            <div style={{display:'flex', gap:12}}>
              <div style={{flex:'0 0 220px'}}>
                {selected.image ? <img src={selected.image} style={{width:'100%'}} alt={selected.name} /> : <div style={{width:'100%', height:140, background:'#f0f0f0'}} />}
              </div>
              <div style={{flex:1}}>
                <p>{selected.description}</p>
                <p style={{fontWeight:700}}>&#8369; {Number(selected.price).toFixed(2)}</p>
                <div style={{display:'flex', gap:8}}>
                  <button onClick={() => { addToCart(selected); setSelected(null); }}>Add to cart</button>
                  <button onClick={() => setSelected(null)}>Close</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
