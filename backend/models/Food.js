const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  status: { type: String, enum: ['available', 'unavailable'], default: 'available' },
  image: String
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);