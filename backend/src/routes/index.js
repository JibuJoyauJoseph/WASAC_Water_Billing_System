// src/routes/index.js
const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');

const auth      = require('../controllers/authController');
const customers = require('../controllers/customerController');
const meters    = require('../controllers/meterController');
const bills     = require('../controllers/billController');
const dash      = require('../controllers/dashboardController');
const users     = require('../controllers/userController');

// ── Auth ────────────────────────────────────────────────
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, auth.me);

// ── Dashboard ───────────────────────────────────────────
router.get('/dashboard', authenticate, dash.stats);

// ── Reports ─────────────────────────────────────────────
router.get('/reports/revenue',     authenticate, dash.revenueReport);
router.get('/reports/consumption', authenticate, dash.consumptionReport);
router.get('/reports/outstanding', authenticate, dash.outstandingReport);
router.get('/reports/customers',   authenticate, dash.customerReport);

// ── Customers ───────────────────────────────────────────
router.get('/customers',     authenticate, customers.list);
router.post('/customers',    authenticate, authorize('admin','billing_officer'), customers.create);
router.get('/customers/:id', authenticate, customers.get);
router.put('/customers/:id', authenticate, authorize('admin','billing_officer'), customers.update);
router.delete('/customers/:id', authenticate, authorize('admin'), customers.remove);

// ── Meters ──────────────────────────────────────────────
router.get('/meters',     authenticate, meters.list);
router.post('/meters',    authenticate, authorize('admin','billing_officer'), meters.create);
router.get('/meters/:id', authenticate, meters.get);
router.put('/meters/:id', authenticate, authorize('admin','billing_officer'), meters.update);

// ── Readings ────────────────────────────────────────────
router.get('/readings',  authenticate, meters.listReadings);
router.post('/readings', authenticate, authorize('admin','billing_officer','meter_reader'), meters.createReading);

// ── Bills ───────────────────────────────────────────────
router.get('/bills',              authenticate, bills.list);
router.post('/bills/generate',    authenticate, authorize('admin','billing_officer'), bills.generate);
router.post('/bills/mark-overdue',authenticate, authorize('admin','billing_officer'), bills.markOverdue);
router.get('/bills/:id',          authenticate, bills.get);
router.post('/bills/:id/payment', authenticate, authorize('admin','billing_officer'), bills.recordPayment);

// ── Users (admin only) ──────────────────────────────────
router.get('/users',     authenticate, authorize('admin'), users.list);
router.post('/users',    authenticate, authorize('admin'), users.create);
router.put('/users/:id', authenticate, authorize('admin'), users.update);
router.delete('/users/:id', authenticate, authorize('admin'), users.remove);

// ── Tariffs ─────────────────────────────────────────────
router.get('/tariffs',     authenticate, users.listTariffs);
router.post('/tariffs',    authenticate, authorize('admin'), users.createTariff);
router.put('/tariffs/:id', authenticate, authorize('admin'), users.updateTariff);

module.exports = router;
