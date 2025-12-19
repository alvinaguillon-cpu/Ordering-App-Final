import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import api from '../api';
import './Login.css';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.message || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { username, password });
      if (res.data && res.data.token) {
        localStorage.setItem('token', res.data.token);
        window.dispatchEvent(new Event('authChanged'));
      }
     
      const role = res.data?.user?.role;
      const isAdmin = res.data?.user?.isAdmin;
      if (isAdmin || role === 'admin') navigate('/admin');
      else if (role === 'cashier') navigate('/cashier');
      else if (role === 'customer') navigate('/customer');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="welcome-message">Welcome to the Order for Pick-Up App</h1>
      <div className="auth-box">
        <h2 className="auth-title">Login</h2>
        <form className="form" onSubmit={handleSubmit}>
          <div>
            <label>Username</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} required />
          </div>
          <div>
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          {successMessage && <div className="success">{successMessage}</div>}
          {error && <div className="error">{error}</div>}
          <button className="btn primary" type="submit" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
        </form>
        <div className="auth-link">
          <p>Don't have an account? <Link to="/register">Register here</Link></p>
        </div>
      </div>
    </div>
  );
}
