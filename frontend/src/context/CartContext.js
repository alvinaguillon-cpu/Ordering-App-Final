import React, { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext();

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const raw = localStorage.getItem('cart');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (e) { }
  }, [cart]);

  function addToCart(item) {
    setCart(prev => {
      const current = Array.isArray(prev) ? prev : [];
      const idx = current.findIndex(p => p._id === item._id);
      if (idx === -1) return [...current, { ...item, qty: item.qty || 1 }];
      const copy = [...current];
      copy[idx] = { ...copy[idx], qty: (copy[idx].qty || 1) + (item.qty || 1) };
      return copy;
    });
  }

  function removeFromCart(id) {
    setCart(prev => (Array.isArray(prev) ? prev.filter(p => p._id !== id) : []));
  }

  function updateQty(id, qty) {
    setCart(prev => (Array.isArray(prev) ? prev.map(p => p._id === id ? { ...p, qty } : p) : []));
  }

  function clearCart() {
    setCart([]);
  }

  const arr = Array.isArray(cart) ? cart : [];
  const count = arr.reduce((s, it) => s + (it.qty || 0), 0);
  const total = arr.reduce((s, it) => s + (it.price || 0) * (it.qty || 0), 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQty, clearCart, count, total }}>
      {children}
    </CartContext.Provider>
  );
}

export default CartContext;
