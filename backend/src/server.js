// src/server.js
require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const rateLimit   = require('express-rate-limit');
const logger      = require('./utils/logger');
const routes      = require('./routes/index');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security middleware ────────────────────────────────
app.use(helmet());
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// ── Rate limiting ──────────────────────────────────────
app.use('/api/v1/auth', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
}));

app.use(rateLimit({ windowMs: 60 * 1000, max: 200 }));

// ── Request parsing ────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined', { stream: { write: m => logger.info(m.trim()) } }));

// ── Health check ───────────────────────────────────────
app.get('/health', (_, res) => res.json({
  status:  'healthy',
  service: 'WBMS API',
  version: '1.0.0',
  time:    new Date().toISOString(),
}));

// ── API Routes ─────────────────────────────────────────
app.use('/api/v1', routes);

// ── 404 handler ────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler ───────────────────────────────
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

// ── Start ──────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`🚀 WBMS API running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

module.exports = app;
