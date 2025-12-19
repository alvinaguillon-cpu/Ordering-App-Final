const express = require('express');
const router = express.Router();
const Product = require('../models/Food');
const { protect, admin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// multer setup - store uploads in backend/uploads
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

// GET /foods - list all foods
router.get('/', async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(products);
  } catch (err) {
    console.error('Failed to list foods:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to list foods', error: err.message });
  }
});

// POST /foods - create a new food (admin only). Accepts multipart/form-data with optional `image` file.
router.post('/', protect, admin, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, status } = req.body;
    if (!name || typeof price === 'undefined') return res.status(400).json({ message: 'name and price are required' });
    let imagePath = req.body.image;
    if (req.file) {
      imagePath = `/uploads/${req.file.filename}`;
    }
    const prod = new Product({ name, description, price, status: status || 'available', image: imagePath });
    await prod.save();
    res.status(201).json(prod);
  } catch (err) {
    console.error('Failed to create food:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to create food', error: err.message });
  }
});

// PUT /foods/:id - update food (admin only). Accepts multipart/form-data with optional `image` file.
router.put('/:id', protect, admin, upload.single('image'), async (req, res) => {
  try {
    const prod = await Product.findById(req.params.id);
    if (!prod) return res.status(404).json({ message: 'Food not found' });
    const { name, description, price, status } = req.body;
    if (name) prod.name = name;
    if (description) prod.description = description;
    if (typeof price !== 'undefined') prod.price = price;
    if (status) prod.status = status;
    if (req.file) {
      prod.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image) {
      prod.image = req.body.image;
    }
    await prod.save();
    res.json(prod);
  } catch (err) {
    console.error('Failed to update food:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to update food', error: err.message });
  }
});


router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const prod = await Product.findById(req.params.id);
    if (!prod) return res.status(404).json({ message: 'Food not found' });
    await Product.findByIdAndDelete(req.params.id);
    console.log(`Food with id ${req.params.id} deleted`);
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('Failed to delete food:', err && err.stack ? err.stack : err);
    res.status(500).json({ message: 'Failed to delete food', error: err.message });
  }
});

module.exports = router;
