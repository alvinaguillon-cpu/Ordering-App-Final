import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './Register.css';

export default function Register() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // public registration no longer allows choosing role; always creates a customer
  // role state removed to avoid sending privileged roles from client
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { username, password });
      // expect token in res.data.token
      if (res.data && res.data.token) {
        localStorage.setItem('token', res.data.token);
        // notify header and other listeners in this window
        window.dispatchEvent(new Event('authChanged'));
      }
      const role = res.data?.user?.role;
      const isAdmin = res.data?.user?.isAdmin;
      if (isAdmin || role === 'admin') navigate('/admin');
      else if (role === 'customer') navigate('/customer');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="page-container">
      <h2>Register</h2>
      <form onSubmit={handleSubmit}>
          <div className="form-group">
          <label>Username</label>
            <input className="form-input" value={username} onChange={e => setUsername(e.target.value)} required />
        </div>
          <div className="form-group">
          <label>Password</label>
            <input className="form-input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
        </div>
          <div className="form-group">
          <label>Confirm Password</label>
            <input className="form-input" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
        </div>
        {/* role selection removed: registration always creates a customer */}
          {error && <div className="error">{error}</div>}
          <button className="btn" type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
      </form>
    </div>
  );
}
