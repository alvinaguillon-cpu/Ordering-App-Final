const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Food');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// multer setup for customer images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const name = `${Date.now()}-${Math.round(Math.random()*1e9)}${ext}`;
    cb(null, name);
  }
});
const upload = multer({ storage });

// GET /orders - list orders
// - admins and cashiers see all orders
// - customers see only their orders
router.get('/', protect, async (req, res) => {
  try {
    const user = req.user;
    let query = {};
    if (user.role !== 'admin' && user.role !== 'cashier' && !user.isAdmin) {
      query.user = user._id;
    }
    const orders = await Order.find(query).populate('user', 'username').populate('items.product', 'name price');
    res.json({ orders });
  } catch (err) {
    console.error('Failed to list orders:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to list orders', error: err.message });
  }
});

// POST /orders - create a new order (customer checkout)
// Accepts multipart/form-data with optional `customerImage` file
router.post('/', protect, upload.single('customerImage'), async (req, res) => {
  try {
    const user = req.user;
    // items are sent as JSON string in multipart form
    const itemsPayload = req.body.items;
    if (!itemsPayload) return res.status(400).json({ message: 'items are required' });
    let items;
    try { items = JSON.parse(itemsPayload); } catch (e) { return res.status(400).json({ message: 'items must be JSON' }); }
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'items must be a non-empty array' });

    // fetch product data and compute total
    const productIds = items.map(i => i.product);
    const products = await Product.find({ _id: { $in: productIds } });
    const prodMap = {};
    products.forEach(p => { prodMap[p._id.toString()] = p; });

    let total = 0;
    const orderItems = [];
    for (const it of items) {
      const prod = prodMap[it.product];
      if (!prod) return res.status(400).json({ message: `Product not found: ${it.product}` });
      const qty = Number(it.qty) || 1;
      const price = Number(prod.price || 0);
      total += price * qty;
      orderItems.push({ product: prod._id, qty, price });
    }

    // check e-wallet
    if (Number(user.ewallet || 0) < total) {
      return res.status(400).json({ message: 'Insufficient e-wallet balance' });
    }

    // deduct ewallet and save user
    user.ewallet = Number(user.ewallet || 0) - total;
    await user.save();

    // create order
    const order = new Order({
      user: user._id,
      items: orderItems,
      total,
      description: req.body.description || '',
      customerImage: req.file ? `/uploads/${req.file.filename}` : (req.body.customerImage || '')
    });
    await order.save();

    res.status(201).json({ order });
  } catch (err) {
    console.error('Failed to create order:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to create order', error: err.message });
  }
});

// PATCH /orders/:id - update order (status change)
// Only allow cashiers to update statuses. Admins cannot change order statuses.
router.patch('/:id', protect, async (req, res) => {
  try {
    const user = req.user;
    if (user.role !== 'cashier') {
      return res.status(403).json({ message: 'Cashier access required to change order status' });
    }
    const { status } = req.body;
    if (!status) return res.status(400).json({ message: 'status is required' });
    const valid = ['pending', 'ready', 'completed', 'cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ message: 'invalid status' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Prevent modifying a completed order
    if (order.status === 'completed' && status !== 'completed') {
      return res.status(400).json({ message: 'Completed orders cannot be modified' });
    }

    // Prevent modifying a cancelled order (once cancelled it is immutable)
    if (order.status === 'cancelled' && status !== 'cancelled') {
      return res.status(400).json({ message: 'Cancelled orders cannot be modified' });
    }

    // If transitioning to cancelled from a non-cancelled state, refund 50%
    if (status === 'cancelled' && order.status !== 'cancelled') {
      const orderUser = await User.findById(order.user);
      if (orderUser) {
        const refund = Number(order.total || 0) * 0.5;
        orderUser.ewallet = Number(orderUser.ewallet || 0) + refund;
        await orderUser.save();
      }
    }

    order.status = status;
    await order.save();
    res.json({ order });
  } catch (err) {
    console.error('Failed to update order:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to update order', error: err.message });
  }
});

module.exports = router;
