// Vercel serverless entry point
require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');

const { applySecurity } = require('../src/middlewares/security');
const { globalErrorHandler, notFoundHandler } = require('../src/middlewares/errorHandler');
const { sanitizeInput } = require('../src/middlewares/validation');

const authRoutes = require('../src/routes/authRoutes');
const transactionRoutes = require('../src/routes/transactionRoutes');
const groupRoutes = require('../src/routes/groupRoutes');
const walletRoutes = require('../src/routes/walletRoutes');
const identityRoutes = require('../src/routes/identityRoutes');
const faceVerificationRoutes = require('../src/routes/faceVerificationRoutes');
const languageRoutes = require('../src/routes/languageRoutes');
const notificationRoutes = require('../src/routes/notificationRoutes');
const chatRoutes = require('../src/routes/chatRoutes');
const { ensureOptionalIdentityIndexes } = require('../src/services/ensureIndexes');
const { ensureDatabaseRules, outdatedDatabaseRules } = require('../src/services/ensureDatabaseRules');
const { paystackKeyKind } = require('../src/services/paystack');

let isConnected = false;
let connectionError = null;

const app = express();

applySecurity(app);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(sanitizeInput);

// Health check
app.get(['/', '/api/health'], (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AjoSave API',
    database: isConnected ? 'connected' : 'disconnected',
    connectionError: connectionError || null,
    mongoUriSet: !!process.env.MONGO_URI,
    paystackKey: paystackKeyKind(),
    outdatedDatabaseRules: outdatedDatabaseRules(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/identity', identityRoutes);
app.use('/api/face', faceVerificationRoutes);
app.use('/api/language', languageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chats', chatRoutes);
app.use(notFoundHandler);
app.use(globalErrorHandler);

// Connect to DB — lazy, cached across warm invocations
const connectOnce = async () => {
  if (isConnected) return;
  try {
    connectionError = null;
    const mongoose = require('mongoose');
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) throw new Error('MONGO_URI environment variable is not set');

    await mongoose.connect(mongoUri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 30000,
    });
    isConnected = true;
    console.log('✅ MongoDB connected');
    await ensureOptionalIdentityIndexes();
    await ensureDatabaseRules();
  } catch (err) {
    connectionError = err.message;
    console.error('❌ MongoDB connection failed:', err.message);
  }
};

module.exports = async (req, res) => {
  await connectOnce();

  if (!isConnected && req.url !== '/' && req.url !== '/api/health') {
    return res.status(503).json({
      success: false,
      message: 'Database unavailable. Please try again.',
      error: connectionError,
    });
  }

  return app(req, res);
};
