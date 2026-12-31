// server.js - UPDATED

require('dotenv').config();

const express = require('express');
const cookieParser = require('cookie-parser');

const config = require('./src/config/config');
const { connectDB } = require('./src/config/db');
const { applySecurity } = require('./src/middlewares/security');
const { globalErrorHandler, notFoundHandler } = require('./src/middlewares/errorHandler');
const { sanitizeInput } = require('./src/middlewares/validation');

// Import routes
const authRoutes = require('./src/routes/authRoutes');
const transactionRoutes = require('./src/routes/transactionRoutes');
const groupRoutes = require('./src/routes/groupRoutes');
const walletRoutes = require('./src/routes/walletRoutes');
const identityRoutes = require('./src/routes/identityRoutes');
const faceVerificationRoutes = require('./src/routes/faceVerificationRoutes');
const languageRoutes = require('./src/routes/languageRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const chatRoutes = require('./src/routes/chatRoutes');

// Import admin routes
const adminAuthRoutes = require('./src/routes/adminAuthRoutes');
const adminDashboardRoutes = require('./src/routes/adminDashboardRoutes');
const adminUserRoutes = require('./src/routes/adminUserRoutes');
const adminGroupRoutes = require('./src/routes/adminGroupRoutes');
const adminTransactionRoutes = require('./src/routes/adminTransactionRoutes');
const adminAuditRoutes = require('./src/routes/adminAuditRoutes');
const adminAnalyticsRoutes = require('./src/routes/adminAnalyticsRoutes');
const adminSupportRoutes = require('./src/routes/adminSupportRoutes');
const adminSettingsRoutes = require('./src/routes/adminSettingsRoutes');
const adminBulkRoutes = require('./src/routes/adminBulkRoutes');
const adminExportRoutes = require('./src/routes/adminExportRoutes');

// Import cron jobs and services
const { startLockReleaseCron } = require('./src/services/lockReleaseCron');
const { startReminderCron } = require('./src/services/reminderService');
const { ensureOptionalIdentityIndexes } = require('./src/services/ensureIndexes');
const { ensureDatabaseRules } = require('./src/services/ensureDatabaseRules');
const { initializeSettings } = require('./src/services/settingsInit');
const initializeDatabase = async () => {
  try {
    await connectDB();
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1); 
  }
};

const createApp = () => {
  const app = express();
  
  applySecurity(app);
  
  app.use(express.json({ 
    limit: '10mb',
    verify: (req, res, buf) => {
      try {
        JSON.parse(buf);
      } catch (e) {
        res.status(400).json({
          success: false,
          message: 'Invalid JSON format',
          error: 'INVALID_JSON'
        });
        throw new Error('Invalid JSON');
      }
    }
  }));
  
  app.use(express.urlencoded({ 
    extended: true, 
    limit: '10mb' 
  }));
  
  app.use(cookieParser());
  app.use(sanitizeInput);
  
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'API is running!',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      environment: config.server.nodeEnv
    });
  });
  
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'API is healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });
  
  // API Routes
  app.use('/api/auth', authRoutes);  // rate limiting applied per-route in authRoutes.js
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/groups', groupRoutes); // NEW
  app.use('/api/wallets', walletRoutes);
  app.use('/api/identity', identityRoutes); // Identity verification routes
  app.use('/api/face', faceVerificationRoutes); // Face verification routes
  app.use('/api/language', languageRoutes); // Language preference routes
  app.use('/api/notifications', notificationRoutes); // Inbox, push devices, settings
  app.use('/api/chats', chatRoutes); // Group chats

  // Admin API Routes
  app.use('/api/admin/auth', adminAuthRoutes);
  app.use('/api/admin/dashboard', adminDashboardRoutes);
  app.use('/api/admin/users', adminUserRoutes);
  app.use('/api/admin/groups', adminGroupRoutes);
  app.use('/api/admin/transactions', adminTransactionRoutes);
  app.use('/api/admin/audit-logs', adminAuditRoutes);
  app.use('/api/admin/analytics', adminAnalyticsRoutes);
  app.use('/api/admin/support-tickets', adminSupportRoutes);
  app.use('/api/admin/settings', adminSettingsRoutes);
  app.use('/api/admin/bulk', adminBulkRoutes);
  app.use('/api/admin/export', adminExportRoutes);
  app.use(notFoundHandler);
  app.use(globalErrorHandler);
  
  return app;
};

const startServer = async () => {
  try {
    await initializeDatabase();
    await ensureOptionalIdentityIndexes();
    await ensureDatabaseRules();
    await initializeSettings();
    const app = createApp();
    
    const server = app.listen(config.server.port, () => {
      console.log(`🚀 Server running on port ${config.server.port} [${config.server.nodeEnv}]`);
      startLockReleaseCron();
      startReminderCron();
    });
    
    const gracefulShutdown = (signal) => {
      console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
      
      server.close((err) => {
        if (err) {
          console.error('❌ Error during server shutdown:', err);
          process.exit(1);
        }
        
        console.log('✅ Server closed successfully');
        console.log('👋 Goodbye!');
        process.exit(0);
      });
    };
    
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      process.exit(1);
    });
    
    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();