import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import CustomerPage from './pages/CustomerPage';
import { CartProvider } from './context/CartContext';
import AdminPage from './pages/AdminPage';

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
      <header style={{padding:12, borderBottom:'1px solid #ddd'}}>
        <Link to="/" style={{marginRight:12}}>Home</Link>
        <Link to="/register" style={{marginRight:12}}>Register</Link>
        <Link to="/login">Login</Link>
      </header>
      <main style={{padding:12}}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/customer" element={<CustomerPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/" element={<div>Welcome to the Ordering App</div>} />
        </Routes>
      </main>
      </CartProvider>
    </BrowserRouter>
  );
}
