import React from 'react';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { cart, updateQty, removeFromCart, total, clearCart } = useCart();

  return (
    <div>
      <h2>Your Cart</h2>
      {cart.length === 0 ? (
        <div>Your cart is empty.</div>
      ) : (
        <div>
          <table style={{width:'100%', borderCollapse:'collapse'}}>
            <thead>
              <tr>
                <th style={{textAlign:'left'}}>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map(item => (
                <tr key={item._id} style={{borderTop:'1px solid #eee'}}>
                  <td style={{padding:8}}>{item.name}</td>
                  <td style={{textAlign:'center'}}>
                    <input type="number" value={item.qty} min={1} style={{width:64}} onChange={e => updateQty(item._id, Math.max(1, Number(e.target.value) || 1))} />
                  </td>
                  <td style={{textAlign:'right'}}>&#8369; {Number(item.price).toFixed(2)}</td>
                  <td style={{textAlign:'right'}}>&#8369; {(Number(item.price) * (item.qty || 0)).toFixed(2)}</td>
                  <td style={{textAlign:'center'}}><button onClick={() => removeFromCart(item._id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{marginTop:12, textAlign:'right'}}>
            <div style={{fontWeight:700}}>Total: &#8369; {Number(total).toFixed(2)}</div>
            <div style={{marginTop:8}}>
              <button onClick={() => { alert('Checkout not implemented'); }}>Checkout</button>
              <button onClick={() => clearCart()} style={{marginLeft:8}}>Clear</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
