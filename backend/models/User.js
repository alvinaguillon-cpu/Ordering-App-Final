const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  name: String,
  password: { type: String, required: true },
  role: { type: String, enum: ['customer', 'cashier', 'admin'], default: 'customer' },
  isAdmin: { type: Boolean, default: false },
  ewallet: { type: Number, default: 0 },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' }
}, { timestamps: true });

// Use async pre-save hook without `next` callback to avoid "next is not a function" errors
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = function(plain){
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);