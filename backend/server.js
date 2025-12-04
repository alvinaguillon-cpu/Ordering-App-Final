require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(cors());

// Ensure uploads directory exists and serve it statically
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ordering';
mongoose.connect(mongoUri)
  .then(()=> console.log('MongoDB connected:', mongoUri))
  .catch(err => {
    console.error('MongoDB connection error:', err && err.stack ? err.stack : err);
    // keep the process alive so the developer can read the error and fix .env
  });

app.get('/', (req, res) => res.send('Ordering API'));

// mount auth routes
const authRouter = require('./routes/auth');
app.use('/auth', authRouter);
const walletRouter = require('./routes/wallet');
app.use('/wallet', walletRouter);
const foodsRouter = require('./routes/foods');
app.use('/foods', foodsRouter);

if (!process.env.JWT_SECRET) {
  console.warn('Warning: JWT_SECRET is not set. Using default insecure secret. Set JWT_SECRET in .env for production.');
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=> console.log(`Server running on ${PORT}`));