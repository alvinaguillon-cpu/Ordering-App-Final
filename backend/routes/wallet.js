const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');

// Mock reload endpoint: instantly credits user's ewallet and returns transaction info
router.post('/reload', protect, async (req, res) => {
  try {
    const { amount, method = 'paypal' } = req.body;
    const value = Number(amount);
    if (!value || value <= 0) return res.status(400).json({ message: 'Invalid amount' });

    // In a real system we'd contact the payment provider and await confirmation.
    // Here we simulate an immediate successful payment and credit the ewallet.
    const user = req.user;
    user.ewallet = (user.ewallet || 0) + value;
    await user.save();

    // create a simple transaction id
    const txId = `tx_${Date.now()}`;
    res.json({ txId, method, amount: value, balance: user.ewallet });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Reload failed' });
  }
});

module.exports = router;
