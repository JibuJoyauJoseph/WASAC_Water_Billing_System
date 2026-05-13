// src/controllers/billController.js
const db = require('../config/database');
const logger = require('../utils/logger');
const { BillingEngine } = require('../services/BillingObserver');

const engine = new BillingEngine(db);

exports.list = async (req, res) => {
  try {
    const { search, status, period, page=1, limit=15 } = req.query;
    const offset=(page-1)*limit; let where='WHERE 1=1'; const params=[];
    if (search) { where+=' AND (b.bill_number LIKE ? OR c.full_name LIKE ? OR c.customer_number LIKE ?)'; params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (status) { where+=' AND b.status=?'; params.push(status); }
    if (period) { where+=' AND b.billing_period=?'; params.push(period); }
    const [bills] = await db.query(
      `SELECT b.*,c.full_name,c.customer_number,c.phone FROM bills b JOIN customers c ON c.id=b.customer_id ${where} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      [...params,parseInt(limit),parseInt(offset)]
    );
    const [[{total}]] = await db.query(`SELECT COUNT(*) as total FROM bills b JOIN customers c ON c.id=b.customer_id ${where}`,params);
    res.json({ success:true, bills, total:parseInt(total), pages:Math.ceil(total/limit) });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.generate = async (req, res) => {
  try {
    const { meter_reading_id, previous_balance } = req.body;
    if (!meter_reading_id) return res.status(400).json({ success:false, message:'meter_reading_id required.' });

    // Check already billed
    const [[exists]] = await db.query('SELECT id FROM bills WHERE meter_reading_id=?', [meter_reading_id]);
    if (exists) return res.status(409).json({ success:false, message:'This reading has already been billed.' });

    const [[reading]] = await db.query(
      'SELECT r.*,m.customer_id FROM meter_readings r JOIN meters m ON m.id=r.meter_id WHERE r.id=? AND r.status="pending"',
      [meter_reading_id]
    );
    if (!reading) return res.status(404).json({ success:false, message:'Pending reading not found.' });

    const [[customer]] = await db.query('SELECT * FROM customers WHERE id=?', [reading.customer_id]);

    // Find applicable tariff
    const [[tariff]] = await db.query(
      `SELECT * FROM tariffs WHERE customer_type=? AND is_active=1 AND min_units<=? AND (max_units IS NULL OR max_units>=?) AND effective_from<=CURDATE() ORDER BY effective_from DESC LIMIT 1`,
      [customer.customer_type, reading.consumption, reading.consumption]
    );
    if (!tariff) return res.status(400).json({ success:false, message:'No active tariff found for this customer type.' });

    const bill = await engine.generateBill({ reading, customer, tariff, previousBalance: previous_balance||0, generatedBy: req.user.id });
    res.status(201).json({ success:true, bill });
  } catch(err) {
    logger.error('Bill generation error:', err);
    res.status(500).json({ success:false, message:err.message });
  }
};

exports.get = async (req, res) => {
  try {
    const [[bill]] = await db.query(
      `SELECT b.*,c.full_name,c.customer_number,c.phone,c.address,c.district,c.email,
              m.meter_number,r.previous_reading,r.current_reading,r.reading_date,
              u.name as generated_by_name
       FROM bills b
       JOIN customers c ON c.id=b.customer_id
       JOIN meter_readings r ON r.id=b.meter_reading_id
       JOIN meters m ON m.id=r.meter_id
       JOIN users u ON u.id=b.generated_by
       WHERE b.id=?`, [req.params.id]
    );
    if (!bill) return res.status(404).json({ success:false, message:'Bill not found.' });
    const [payments] = await db.query(
      'SELECT p.*,u.name as received_by_name FROM payments p JOIN users u ON u.id=p.received_by WHERE p.bill_id=? ORDER BY p.created_at',
      [bill.id]
    );
    res.json({ success:true, bill:{ ...bill, payments } });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.recordPayment = async (req, res) => {
  try {
    const { amount, payment_method, transaction_reference, payment_date, notes } = req.body;
    const [[bill]] = await db.query('SELECT * FROM bills WHERE id=?', [req.params.id]);
    if (!bill) return res.status(404).json({ success:false, message:'Bill not found.' });
    if (bill.status==='paid') return res.status(400).json({ success:false, message:'Bill already fully paid.' });
    if (parseFloat(amount) > parseFloat(bill.balance_due))
      return res.status(400).json({ success:false, message:`Amount exceeds balance due (${bill.balance_due}).` });

    const count = (await db.query('SELECT COUNT(*) as c FROM payments'))[0][0].c;
    const receipt_number = `RCP-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(count+1).padStart(5,'0')}`;

    const [result] = await db.query(
      'INSERT INTO payments (receipt_number,bill_id,customer_id,amount,payment_method,transaction_reference,payment_date,received_by,notes) VALUES (?,?,?,?,?,?,?,?,?)',
      [receipt_number, bill.id, bill.customer_id, amount, payment_method, transaction_reference||null, payment_date, req.user.id, notes||null]
    );

    // Update bill status
    const newPaid = parseFloat(bill.amount_paid) + parseFloat(amount);
    const newBal  = Math.max(0, parseFloat(bill.total_amount) - newPaid);
    const newStatus = newBal<=0 ? 'paid' : newPaid>0 ? 'partial' : 'unpaid';
    await db.query('UPDATE bills SET amount_paid=?,balance_due=?,status=?,updated_at=NOW() WHERE id=?', [newPaid,newBal,newStatus,bill.id]);

    const [[payment]] = await db.query('SELECT * FROM payments WHERE id=?', [result.insertId]);
    logger.info(`Payment recorded: ${receipt_number} RWF ${amount} for bill ${bill.bill_number}`);
    res.status(201).json({ success:true, payment, receipt_number, new_status:newStatus, new_balance:newBal });
  } catch(err) {
    logger.error('Payment error:', err);
    res.status(500).json({ success:false, message:err.message });
  }
};

exports.markOverdue = async (req, res) => {
  try {
    const [result] = await db.query(`UPDATE bills SET status='overdue' WHERE status IN ('unpaid','partial') AND due_date < CURDATE()`);
    res.json({ success:true, updated: result.affectedRows });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};
