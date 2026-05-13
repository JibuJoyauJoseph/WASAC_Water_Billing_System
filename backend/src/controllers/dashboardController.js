// src/controllers/dashboardController.js
const db = require('../config/database');

exports.stats = async (req, res) => {
  try {
    const [[customers]]   = await db.query("SELECT COUNT(*) as v FROM customers WHERE status='active' AND deleted_at IS NULL");
    const [[billsMonth]]  = await db.query("SELECT COUNT(*) as v FROM bills WHERE MONTH(issue_date)=MONTH(NOW()) AND YEAR(issue_date)=YEAR(NOW())");
    const [[revenue]]     = await db.query("SELECT COALESCE(SUM(amount),0) as v FROM payments WHERE MONTH(payment_date)=MONTH(NOW()) AND YEAR(payment_date)=YEAR(NOW())");
    const [[outstanding]] = await db.query("SELECT COALESCE(SUM(balance_due),0) as v FROM bills WHERE status IN ('unpaid','partial','overdue')");
    const [[overdue]]     = await db.query("SELECT COUNT(*) as v FROM bills WHERE status='overdue' OR (status IN ('unpaid','partial') AND due_date < CURDATE())");
    const [[readings]]    = await db.query("SELECT COUNT(*) as v FROM meter_readings WHERE MONTH(reading_date)=MONTH(NOW()) AND YEAR(reading_date)=YEAR(NOW())");

    // Monthly revenue last 7 months
    const [monthlyRevenue] = await db.query(`
      SELECT DATE_FORMAT(payment_date,'%Y-%m') as month, SUM(amount) as total
      FROM payments WHERE payment_date >= DATE_SUB(CURDATE(), INTERVAL 7 MONTH)
      GROUP BY month ORDER BY month`);

    // Bill status this month
    const [billStatus] = await db.query(`
      SELECT status, COUNT(*) as count FROM bills
      WHERE MONTH(issue_date)=MONTH(NOW()) AND YEAR(issue_date)=YEAR(NOW())
      GROUP BY status`);

    // Recent bills
    const [recentBills] = await db.query(`
      SELECT b.*,c.full_name,c.customer_number FROM bills b JOIN customers c ON c.id=b.customer_id
      ORDER BY b.created_at DESC LIMIT 8`);

    // Top consumption by district
    const [topDistricts] = await db.query(`
      SELECT c.district, SUM(r.consumption) as total_m3
      FROM meter_readings r JOIN meters m ON m.id=r.meter_id JOIN customers c ON c.id=m.customer_id
      WHERE MONTH(r.reading_date)=MONTH(NOW()) AND YEAR(r.reading_date)=YEAR(NOW())
      GROUP BY c.district ORDER BY total_m3 DESC LIMIT 6`);

    res.json({
      success: true,
      stats: {
        total_customers:    customers.v,
        bills_this_month:   billsMonth.v,
        revenue_this_month: revenue.v,
        outstanding_total:  outstanding.v,
        overdue_bills:      overdue.v,
        readings_this_month:readings.v,
      },
      monthlyRevenue, billStatus, recentBills, topDistricts,
    });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ─── Reports ──────────────────────────────────────────────────────────────────
exports.revenueReport = async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const [monthly] = await db.query(
      `SELECT MONTH(payment_date) as month, SUM(amount) as total, COUNT(*) as transactions
       FROM payments WHERE YEAR(payment_date)=? GROUP BY month ORDER BY month`, [year]);
    const [[annual]] = await db.query(`SELECT COALESCE(SUM(amount),0) as total FROM payments WHERE YEAR(payment_date)=?`, [year]);
    const [byMethod] = await db.query(`SELECT payment_method, SUM(amount) as total, COUNT(*) as count FROM payments WHERE YEAR(payment_date)=? GROUP BY payment_method`, [year]);
    res.json({ success:true, monthly, annual:annual.total, byMethod, year });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.consumptionReport = async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0,7);
    const [year, mon] = month.split('-');
    const [byDistrict] = await db.query(
      `SELECT c.district, SUM(r.consumption) as total_m3, COUNT(DISTINCT c.id) as customers, AVG(r.consumption) as avg_m3
       FROM meter_readings r JOIN meters m ON m.id=r.meter_id JOIN customers c ON c.id=m.customer_id
       WHERE YEAR(r.reading_date)=? AND MONTH(r.reading_date)=?
       GROUP BY c.district ORDER BY total_m3 DESC`, [year, mon]);
    const [[{total}]] = await db.query(
      `SELECT COALESCE(SUM(r.consumption),0) as total FROM meter_readings r WHERE YEAR(r.reading_date)=? AND MONTH(r.reading_date)=?`,[year,mon]);
    res.json({ success:true, byDistrict, total, month });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.outstandingReport = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id,c.full_name,c.customer_number,c.phone,c.district,
              SUM(b.balance_due) as total_due, COUNT(*) as bill_count, MIN(b.due_date) as oldest_due
       FROM bills b JOIN customers c ON c.id=b.customer_id
       WHERE b.status IN ('unpaid','partial','overdue')
       GROUP BY c.id ORDER BY total_due DESC LIMIT 50`);
    const [[{grand}]] = await db.query(`SELECT COALESCE(SUM(balance_due),0) as grand FROM bills WHERE status IN ('unpaid','partial','overdue')`);
    res.json({ success:true, outstanding:rows, grandTotal:grand });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.customerReport = async (req, res) => {
  try {
    const [byType]    = await db.query(`SELECT customer_type, COUNT(*) as count FROM customers WHERE deleted_at IS NULL GROUP BY customer_type`);
    const [byStatus]  = await db.query(`SELECT status, COUNT(*) as count FROM customers WHERE deleted_at IS NULL GROUP BY status`);
    const [byDistrict]= await db.query(`SELECT district, COUNT(*) as count FROM customers WHERE deleted_at IS NULL GROUP BY district ORDER BY count DESC LIMIT 10`);
    const [[{newThisMonth}]] = await db.query(`SELECT COUNT(*) as newThisMonth FROM customers WHERE MONTH(created_at)=MONTH(NOW()) AND YEAR(created_at)=YEAR(NOW()) AND deleted_at IS NULL`);
    res.json({ success:true, byType, byStatus, byDistrict, newThisMonth });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};
