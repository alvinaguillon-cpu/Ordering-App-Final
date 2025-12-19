const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    qty: Number,
    price: Number
  }],
  total: Number,
  status: { type: String, default: 'pending' },
  readyNotified: { type: Boolean, default: false },
  readySeen: { type: Boolean, default: false },
  description: String,
  customerImage: String
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);