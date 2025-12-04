const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();
const { protect, admin } = require('../middleware/auth');

function genToken(user) {
  return jwt.sign({ id: user._id, username: user.username, role: user.role }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
}

// Register route
router.post('/register', async (req, res) => {
  try {
    // Public registration should always create a customer account.
    const { username, password, name, email } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'username and password are required' });

    // prevent duplicate usernames
    const existing = await User.findOne({ username });
    if (existing) return res.status(400).json({ message: 'username already taken' });

    // Force public registrations to role 'customer' to avoid privilege escalation.
    const user = new User({ username, password, role: 'customer', name, email });
    // Ensure ewallet starts at 0 for customers
    if (user.role === 'customer') user.ewallet = 0;

    await user.save();

    const token = genToken(user);
    res.json({ token, user: { id: user._id, username: user.username, role: user.role, ewallet: user.ewallet, status: user.status } });
  } catch (err) {
    // log full error for debugging
    console.error('Registration error:', err && err.stack ? err.stack : err);
    // handle duplicate key error gracefully
    if (err && err.code === 11000) return res.status(400).json({ message: 'Duplicate field value' });
    // return more detailed error in development to help debug
    if (process.env.NODE_ENV !== 'production') {
      return res.status(500).json({ message: 'Registration failed', error: err.message });
    }
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Return current authenticated user
router.get('/me', protect, async (req, res) => {
  try {
    // req.user is populated by protect and has no password field
    res.json({ user: req.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to get user' });
  }
});

// Admin: update user's role, isAdmin flag, and status
router.patch('/users/:id', protect, admin, async (req, res) => {
  try {
    const { role, isAdmin, status } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // If changing to single-instance roles, ensure none other exists
    if (role === 'admin' || role === 'cashier') {
      const found = await User.findOne({ role });
      if (found && String(found._id) !== String(user._id)) {
        return res.status(400).json({ message: `A user with role '${role}' already exists` });
      }
    }

    if (role) {
      // If assigning admin role, also grant isAdmin flag
      if (role === 'admin') user.isAdmin = true;
      else if (role !== 'admin' && typeof isAdmin === 'undefined') {
        // if role is changed away from admin and isAdmin wasn't explicitly provided, clear isAdmin
        user.isAdmin = false;
      }
      user.role = role;
    }

    if (typeof isAdmin === 'boolean') user.isAdmin = isAdmin;
    if (status && ['active', 'suspended'].includes(status)) user.status = status;

    await user.save();
    res.json({ user: { id: user._id, username: user.username, role: user.role, isAdmin: user.isAdmin, ewallet: user.ewallet, status: user.status } });
  } catch (err) {
    console.error('Update user error:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to update user', error: err.message });
  }
});

// Admin: list all users (without passwords)
router.get('/users', protect, admin, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({ users });
  } catch (err) {
    console.error('List users error:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to list users' });
  }
});

// Login route
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'username and password are required' });

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const ok = await user.matchPassword(password);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

    const token = genToken(user);
    res.json({ token, user: { id: user._id, username: user.username, role: user.role, ewallet: user.ewallet, status: user.status } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Login failed' });
  }
});

module.exports = router;
