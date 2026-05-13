// src/controllers/customerController.js
const db     = require('../config/database');
const logger = require('../utils/logger');

const genCustomerNumber = async () => {
  const year = new Date().getFullYear();
  const [[{ count }]] = await db.query('SELECT COUNT(*) as count FROM customers WHERE YEAR(created_at)=?', [year]);
  return `WASAC-${year}-${String(count + 1).padStart(5, '0')}`;
};

exports.list = async (req, res) => {
  try {
    const { search, status, type, district, page = 1, limit = 15 } = req.query;
    const offset = (page - 1) * limit;
    const params = [];
    let where = 'WHERE c.deleted_at IS NULL';

    if (search) {
      where += ' AND (c.full_name LIKE ? OR c.customer_number LIKE ? OR c.phone LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status)   { where += ' AND c.status=?';        params.push(status); }
    if (type)     { where += ' AND c.customer_type=?'; params.push(type); }
    if (district) { where += ' AND c.district=?';      params.push(district); }

    const [customers] = await db.query(
      `SELECT c.*, m.meter_number, m.status as meter_status,
              COALESCE(SUM(CASE WHEN b.status IN ('unpaid','partial','overdue') THEN b.balance_due ELSE 0 END),0) as outstanding
       FROM customers c
       LEFT JOIN meters m ON m.customer_id = c.id AND m.status='active'
       LEFT JOIN bills b  ON b.customer_id = c.id
       ${where} GROUP BY c.id ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [[{ total }]] = await db.query(`SELECT COUNT(*) as total FROM customers c ${where}`, params);
    const [districts] = await db.query('SELECT DISTINCT district FROM customers WHERE deleted_at IS NULL ORDER BY district');

    res.json({ success: true, customers, total: parseInt(total), page: parseInt(page), pages: Math.ceil(total/limit), districts: districts.map(d=>d.district) });
  } catch (err) {
    logger.error('Customer list error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { full_name, national_id, phone, email, address, district, sector, customer_type } = req.body;
    if (!full_name || !phone || !address || !district || !sector || !customer_type)
      return res.status(400).json({ success: false, message: 'Required fields missing.' });

    const customer_number = await genCustomerNumber();
    const [result] = await db.query(
      'INSERT INTO customers (customer_number,full_name,national_id,phone,email,address,district,sector,customer_type) VALUES (?,?,?,?,?,?,?,?,?)',
      [customer_number, full_name, national_id||null, phone, email||null, address, district, sector, customer_type]
    );
    const [[customer]] = await db.query('SELECT * FROM customers WHERE id=?', [result.insertId]);
    logger.info(`Customer created: ${customer_number}`);
    res.status(201).json({ success: true, customer });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'National ID already exists.' });
    logger.error('Customer create error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.get = async (req, res) => {
  try {
    const [[customer]] = await db.query('SELECT * FROM customers WHERE id=? AND deleted_at IS NULL', [req.params.id]);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

    const [meters]   = await db.query('SELECT * FROM meters WHERE customer_id=?', [customer.id]);
    const [bills]    = await db.query('SELECT * FROM bills WHERE customer_id=? ORDER BY created_at DESC LIMIT 10', [customer.id]);
    const [payments] = await db.query('SELECT p.*, b.bill_number FROM payments p JOIN bills b ON b.id=p.bill_id WHERE p.customer_id=? ORDER BY p.created_at DESC LIMIT 10', [customer.id]);

    res.json({ success: true, customer: { ...customer, meters, bills, payments } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { full_name, phone, email, address, district, sector, customer_type, status } = req.body;
    await db.query(
      'UPDATE customers SET full_name=?,phone=?,email=?,address=?,district=?,sector=?,customer_type=?,status=?,updated_at=NOW() WHERE id=?',
      [full_name, phone, email||null, address, district, sector, customer_type, status, req.params.id]
    );
    const [[customer]] = await db.query('SELECT * FROM customers WHERE id=?', [req.params.id]);
    res.json({ success: true, customer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const [[{ count }]] = await db.query(
      "SELECT COUNT(*) as count FROM bills WHERE customer_id=? AND status IN ('unpaid','partial','overdue')",
      [req.params.id]
    );
    if (count > 0) return res.status(400).json({ success: false, message: 'Cannot delete customer with outstanding bills.' });
    await db.query('UPDATE customers SET deleted_at=NOW() WHERE id=?', [req.params.id]);
    res.json({ success: true, message: 'Customer removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
