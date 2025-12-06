import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import api from '../api';
import './CheckoutPage.css';

export default function CheckoutPage(){
  const { cart, total, clearCart } = useCart();
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState('form'); // form -> review -> done
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function loadUser() {
      try {
        const res = await api.get('/auth/me');
        if (mounted) setUser(res.data?.user || null);
      } catch (err) {
        if (mounted) setUser(null);
      }
    }
    loadUser();
    return () => { mounted = false; };
  }, []);

  if (!cart || cart.length === 0) {
    return <div>No items in cart. <button onClick={() => navigate('/customer')}>Back to menu</button></div>;
  }

  // kick off review step (show verification) instead of immediately placing order
  function handleProceedToReview(e) {
    e.preventDefault();
    setError(null);
    setStep('review');
  }

  async function createOrder() {
    setError(null);
    setLoading(true);
    try {
      // client-side check for sufficient funds (server also enforces this)
      if (user && Number(user.ewallet || 0) < Number(total || 0)) {
        // show warning but stay on review step so user can reload wallet
        setError('Insufficient e-wallet balance. Please reload your wallet.');
        return;
      }

      const form = new FormData();
      const items = cart.map(i => ({ product: i._id, qty: i.qty }));
      form.append('items', JSON.stringify(items));
      form.append('description', description || '');
      if (file) form.append('customerImage', file);

      const res = await api.post('/orders', form);
      clearCart();
      setStep('done');
      alert('Order placed successfully');
      navigate('/customer');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to place order');
      setStep('form');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="checkout-container">
      <h2>Checkout</h2>
      <div className="checkout-summary">
        <h3>Order Summary</h3>
        <ul>
          {cart.map(it => (
            <li key={it._id}>{it.qty}× {it.name} — ₱{(it.price * it.qty).toFixed(2)}</li>
          ))}
        </ul>
        <div className="total">Total: ₱{Number(total).toFixed(2)}</div>
      </div>

      <form onSubmit={handleProceedToReview} className="checkout-form">
        <div>
          <label>Description (optional)</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
        </div>
        <div>
          <label>Upload image (optional)</label>
          <input type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] || null)} />
        </div>
        {error && <div className="error">{error}</div>}
        <div style={{marginTop:8}}>
          <button type="submit" disabled={loading}>{loading ? 'Processing...' : 'Proceed to Payment'}</button>
          <button type="button" onClick={() => navigate('/customer')} style={{marginLeft:8}}>Cancel</button>
        </div>
      </form>

      {step === 'review' && (
        <div className="checkout-review">
          <h3>Confirm Order</h3>
          <p>Your total order will be deducted from your e-wallet. Proceed?</p>
          <div className="checkout-summary">
            <h4>Order Details</h4>
            <ul>
              {cart.map(it => (
                <li key={it._id}>{it.qty}× {it.name} — ₱{(it.price * it.qty).toFixed(2)}</li>
              ))}
            </ul>
            <div className="total">Total: ₱{Number(total).toFixed(2)}</div>
            <div className="ewallet">Your e-wallet: ₱{Number(user?.ewallet || 0).toFixed(2)}</div>
          </div>
          {error && <div className="error">{error}</div>}
          <div style={{marginTop:8}}>
            <button onClick={createOrder} disabled={loading}>{loading ? 'Processing...' : 'Proceed'}</button>
            <button onClick={() => setStep('form')} style={{marginLeft:8}}>Back</button>
          </div>
        </div>
      )}
    </div>
  );
}
