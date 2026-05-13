// src/controllers/userController.js
const db     = require('../config/database');
const bcrypt = require('bcryptjs');

exports.list = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT u.id,u.name,u.email,u.role,u.is_active,u.last_login_at,u.created_at,
              (SELECT COUNT(*) FROM meter_readings WHERE read_by=u.id) as readings_count,
              (SELECT COUNT(*) FROM bills WHERE generated_by=u.id) as bills_count,
              (SELECT COUNT(*) FROM payments WHERE received_by=u.id) as payments_count
       FROM users u ORDER BY u.created_at DESC`
    );
    res.json({ success:true, users });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name||!email||!password||!role) return res.status(400).json({ success:false, message:'All fields required.' });
    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)', [name,email,hashed,role]);
    const [[user]] = await db.query('SELECT id,name,email,role,is_active,created_at FROM users WHERE id=?', [result.insertId]);
    res.status(201).json({ success:true, user });
  } catch(err) {
    if (err.code==='ER_DUP_ENTRY') return res.status(409).json({ success:false, message:'Email already exists.' });
    res.status(500).json({ success:false, message:err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, role, is_active, password } = req.body;
    let sql = 'UPDATE users SET name=?,role=?,is_active=?,updated_at=NOW()';
    const params = [name, role, is_active !== undefined ? is_active : 1];
    if (password) { sql += ',password=?'; params.push(await bcrypt.hash(password, 10)); }
    sql += ' WHERE id=?'; params.push(req.params.id);
    await db.query(sql, params);
    const [[user]] = await db.query('SELECT id,name,email,role,is_active FROM users WHERE id=?', [req.params.id]);
    res.json({ success:true, user });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.remove = async (req, res) => {
  try {
    if (parseInt(req.params.id)===req.user.id) return res.status(400).json({ success:false, message:'Cannot deactivate own account.' });
    await db.query('UPDATE users SET is_active=0 WHERE id=?', [req.params.id]);
    res.json({ success:true, message:'User deactivated.' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ─── Tariff Controller ────────────────────────────────────────────────────────
exports.listTariffs = async (req, res) => {
  try {
    const [tariffs] = await db.query('SELECT * FROM tariffs ORDER BY customer_type, min_units');
    res.json({ success:true, tariffs });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.createTariff = async (req, res) => {
  try {
    const { name, customer_type, min_units, max_units, unit_price, fixed_charge, effective_from } = req.body;
    const [result] = await db.query(
      'INSERT INTO tariffs (name,customer_type,min_units,max_units,unit_price,fixed_charge,effective_from) VALUES (?,?,?,?,?,?,?)',
      [name, customer_type, min_units||0, max_units||null, unit_price, fixed_charge||0, effective_from]
    );
    const [[tariff]] = await db.query('SELECT * FROM tariffs WHERE id=?', [result.insertId]);
    res.status(201).json({ success:true, tariff });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.updateTariff = async (req, res) => {
  try {
    const { name, unit_price, fixed_charge, is_active } = req.body;
    await db.query('UPDATE tariffs SET name=?,unit_price=?,fixed_charge=?,is_active=?,updated_at=NOW() WHERE id=?',
      [name, unit_price, fixed_charge||0, is_active!==undefined?is_active:1, req.params.id]);
    const [[tariff]] = await db.query('SELECT * FROM tariffs WHERE id=?', [req.params.id]);
    res.json({ success:true, tariff });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};
