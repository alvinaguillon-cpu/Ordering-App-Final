import React, { useState, useEffect } from 'react';
import api from '../api';
import './Dashboard.css';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadDashboard() {
      setLoading(true);
      setError(null);
      try {
        const userRes = await api.get('/auth/me');
        if (mounted) setUser(userRes.data?.user);

    
        const role = userRes.data?.user?.role;
        const isAdmin = userRes.data?.user?.isAdmin;

        if (role === 'customer') {
          const ordersRes = await api.get('/orders');
          const orders = ordersRes.data?.orders || [];
          if (mounted) {
            setStats({
              totalOrders: orders.length,
              pendingOrders: orders.filter(o => o.status === 'pending').length,
              completedOrders: orders.filter(o => o.status === 'completed').length,
              cancelledOrders: orders.filter(o => o.status === 'cancelled').length
            });
          }
        } else if (role === 'cashier') {
          const ordersRes = await api.get('/orders');
          const orders = ordersRes.data?.orders || [];
          if (mounted) {
            setStats({
              totalOrders: orders.length,
              pendingOrders: orders.filter(o => o.status === 'pending').length,
              readyOrders: orders.filter(o => o.status === 'ready').length,
              completedOrders: orders.filter(o => o.status === 'completed').length
            });
          }
        } else if (isAdmin || role === 'admin') {
          const [foodsRes, ordersRes, usersRes] = await Promise.all([
            api.get('/foods'),
            api.get('/orders'),
            api.get('/auth/users')
          ]);
          const foods = foodsRes.data || [];
          const orders = ordersRes.data?.orders || [];
          const users = usersRes.data?.users || [];
          if (mounted) {
            setStats({
              totalFoods: foods.length,
              availableFoods: foods.filter(f => f.status === 'available').length,
              totalOrders: orders.length,
              totalRevenue: orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + (o.total || 0), 0),
              totalUsers: users.length,
              activeUsers: users.filter(u => u.status === 'active').length
            });
          }
        }
      } catch (err) {
        if (mounted) setError(err.response?.data?.message || err.message || 'Failed to load dashboard');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadDashboard();
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="dashboard-loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!user) return <div>No user data</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Dashboard</h2>
        <p className="welcome-text">Welcome back, <strong>{user.username}</strong>!</p>
      </div>

      {user.role === 'customer' && stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">E-Wallet Balance</div>
            <div className="stat-value">₱{Number(user.ewallet || 0).toFixed(2)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Orders</div>
            <div className="stat-value">{stats.pendingOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed Orders</div>
            <div className="stat-value">{stats.completedOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Cancelled Orders</div>
            <div className="stat-value">{stats.cancelledOrders}</div>
          </div>
        </div>
      )}

      {user.role === 'cashier' && stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Orders</div>
            <div className="stat-value highlight">{stats.pendingOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Ready for Pickup</div>
            <div className="stat-value highlight">{stats.readyOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed Orders</div>
            <div className="stat-value">{stats.completedOrders}</div>
          </div>
        </div>
      )}

      {(user.isAdmin || user.role === 'admin') && stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Foods</div>
            <div className="stat-value">{stats.totalFoods}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Available Foods</div>
            <div className="stat-value">{stats.availableFoods}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value">₱{Number(stats.totalRevenue).toFixed(2)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active Users</div>
            <div className="stat-value">{stats.activeUsers}</div>
          </div>
        </div>
      )}
    </div>
  );
}
