import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import CustomerPage from './pages/CustomerPage';
import { CartProvider } from './context/CartContext';
import AdminPage from './pages/AdminPage';
import CashierPage from './pages/CashierPage';
import CheckoutPage from './pages/CheckoutPage';

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
      <Header />
      <main style={{padding:12}}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/customer" element={<CustomerPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/cashier" element={<CashierPage />} />
          <Route path="/" element={<Login />} />
        </Routes>
      </main>
      </CartProvider>
    </BrowserRouter>
  );
}

function Header(){
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    let mounted = true;
    function refresh() {
      if (!mounted) return;
      setToken(localStorage.getItem('token'));
    }
    window.addEventListener('authChanged', refresh);
    window.addEventListener('storage', refresh);
    return () => { mounted = false; window.removeEventListener('authChanged', refresh); window.removeEventListener('storage', refresh); };
  }, []);

  function logout(){
    localStorage.removeItem('token');
    // notify listeners in this window
    window.dispatchEvent(new Event('authChanged'));
    window.location.href = '/';
  }

  return (
    <header style={{padding:12, borderBottom:'1px solid #ddd'}}>
      {!token ? (
        <>
          <Link to="/register" style={{marginRight:12}}>Register</Link>
          <Link to="/login">Login</Link>
        </>
      ) : (
        <button onClick={logout}>Logout</button>
      )}
    </header>
  );
}
