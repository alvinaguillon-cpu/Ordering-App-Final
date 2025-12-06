import React from 'react';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import './CartPage.css';

export default function CartPage() {
  const { cart, updateQty, removeFromCart, total, clearCart } = useCart();
  const navigate = useNavigate();

  return (
    <div className="cart-container">
      <h2>Your Cart</h2>
      {cart.length === 0 ? (
        <div>Your cart is empty.</div>
      ) : (
        <div>
          <table className="cart-table">
            <thead>
              <tr>
                <th className="th-left">Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map(item => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td className="td-center">
                    <input className="cart-qty-input" type="number" value={item.qty} min={1} onChange={e => updateQty(item._id, Math.max(1, Number(e.target.value) || 1))} />
                  </td>
                  <td className="td-right">&#8369; {Number(item.price).toFixed(2)}</td>
                  <td className="td-right">&#8369; {(Number(item.price) * (item.qty || 0)).toFixed(2)}</td>
                  <td className="td-center"><button className="btn" onClick={() => removeFromCart(item._id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="cart-footer">
            <div className="total">Total: &#8369; {Number(total).toFixed(2)}</div>
            <div className="footer-actions">
              <button onClick={() => { if (cart.length) navigate('/checkout'); }}>Checkout</button>
              <button onClick={() => clearCart()} className="ml8">Clear</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
