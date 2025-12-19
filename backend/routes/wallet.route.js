const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');


router.post('/reload', protect, async (req, res) => {
  try {
    const { amount, method = 'paypal' } = req.body;
    const value = Number(amount);
    if (!value || value <= 0) return res.status(400).json({ message: 'Invalid amount' });


    const user = req.user;
    user.ewallet = (user.ewallet || 0) + value;
    await user.save();


    const txId = `tx_${Date.now()}`;
    res.json({ txId, method, amount: value, balance: user.ewallet });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Reload failed' });
  }
});

module.exports = router;
