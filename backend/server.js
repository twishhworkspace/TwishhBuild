const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const { loadDB } = require('../database/connection');

// Import modular route handlers
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const workOrderRoutes = require('./routes/workOrders');
const measurementRoutes = require('./routes/measurements');
const approvalRoutes = require('./routes/approvals');
const runningBillRoutes = require('./routes/runningBills');
const paymentRoutes = require('./routes/payments');
const auditRoutes = require('./routes/audit');
const workStageRoutes = require('./routes/workStages');
const firmRoutes = require('./routes/firms');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Reload DB state
loadDB();

// Mount modular API routes
app.use('/api/auth', authRoutes);
app.use('/api', authRoutes); // for /api/users, /api/roles
app.use('/api/firms', firmRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/work-stages', workStageRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/running-bills', runningBillRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/audit-logs', auditRoutes);

// System Reset API
app.post('/api/system/reset', (req, res) => {
  try {
    const { seedDatabase } = require('../database/seed');
    seedDatabase();
    loadDB();
    res.json({ success: true, message: 'System database successfully reset to clean demo seed state' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to reset database: ' + err.message });
  }
});

// 1. Public Marketing Landing Page (Root & /landing)
app.get(['/', '/landing', '/landing.html'], (req, res) => {
  res.sendFile(path.join(config.FRONTEND_DIR, 'landing.html'));
});

// 2. ERP Application Portal (/app)
app.get(['/app', '/app/*'], (req, res) => {
  res.sendFile(path.join(config.FRONTEND_DIR, 'index.html'));
});

// 3. Serve frontend static assets (with index: false to prevent auto-serving index.html at root)
app.use(express.static(config.FRONTEND_DIR, { index: false }));

// 4. Single Page Application Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(config.FRONTEND_DIR, 'landing.html'));
});

// Start Server
app.listen(config.PORT, config.HOST, () => {
  console.log(`=======================================================`);
  console.log(`🏗️ TwishhBuild - Construction Contractor Management System`);
  console.log(`🚀 Server:  http://127.0.0.1:${config.PORT}`);
  console.log(`📂 Frontend: ${config.FRONTEND_DIR}`);
  console.log(`📂 Database: ${config.DATABASE_DIR}`);
  console.log(`=======================================================`);
});

module.exports = app;
