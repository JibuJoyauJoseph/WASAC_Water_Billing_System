// src/controllers/meterController.js
const db = require('../config/database');
const logger = require('../utils/logger');

exports.list = async (req, res) => {
  try {
    const { search, status, page=1, limit=15 } = req.query;
    const offset = (page-1)*limit;
    let where = 'WHERE 1=1'; const params = [];
    if (search) { where += ' AND (m.meter_number LIKE ? OR c.full_name LIKE ?)'; params.push(`%${search}%`,`%${search}%`); }
    if (status) { where += ' AND m.status=?'; params.push(status); }
    const [meters] = await db.query(
      `SELECT m.*, c.full_name, c.customer_number, c.customer_type FROM meters m JOIN customers c ON c.id=m.customer_id ${where} ORDER BY m.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    const [[{total}]] = await db.query(`SELECT COUNT(*) as total FROM meters m JOIN customers c ON c.id=m.customer_id ${where}`, params);
    res.json({ success:true, meters, total:parseInt(total) });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { meter_number, customer_id, location, meter_type, installation_date, initial_reading } = req.body;
    const [result] = await db.query(
      'INSERT INTO meters (meter_number,customer_id,location,meter_type,installation_date,initial_reading) VALUES (?,?,?,?,?,?)',
      [meter_number, customer_id, location, meter_type, installation_date, initial_reading||0]
    );
    const [[meter]] = await db.query('SELECT m.*,c.full_name,c.customer_number FROM meters m JOIN customers c ON c.id=m.customer_id WHERE m.id=?', [result.insertId]);
    res.status(201).json({ success:true, meter });
  } catch(err) {
    if (err.code==='ER_DUP_ENTRY') return res.status(409).json({ success:false, message:'Meter number already exists.' });
    res.status(500).json({ success:false, message:err.message });
  }
};

exports.get = async (req, res) => {
  try {
    const [[meter]] = await db.query('SELECT m.*,c.full_name,c.customer_number,c.customer_type,c.phone FROM meters m JOIN customers c ON c.id=m.customer_id WHERE m.id=?', [req.params.id]);
    if (!meter) return res.status(404).json({ success:false, message:'Meter not found.' });
    const [readings] = await db.query('SELECT r.*,u.name as reader_name FROM meter_readings r JOIN users u ON u.id=r.read_by WHERE r.meter_id=? ORDER BY r.reading_date DESC LIMIT 24', [meter.id]);
    res.json({ success:true, meter:{ ...meter, readings } });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.update = async (req, res) => {
  try {
    const { location, meter_type, status } = req.body;
    await db.query('UPDATE meters SET location=?,meter_type=?,status=?,updated_at=NOW() WHERE id=?', [location,meter_type,status,req.params.id]);
    const [[meter]] = await db.query('SELECT m.*,c.full_name FROM meters m JOIN customers c ON c.id=m.customer_id WHERE m.id=?', [req.params.id]);
    res.json({ success:true, meter });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ─── Readings ─────────────────────────────────────────────────────────────────
exports.listReadings = async (req, res) => {
  try {
    const { month, status, page=1, limit=15 } = req.query;
    const offset=(page-1)*limit; let where='WHERE 1=1'; const params=[];
    if (month) { where+=' AND DATE_FORMAT(r.reading_date,"%Y-%m")=?'; params.push(month); }
    if (status){ where+=' AND r.status=?'; params.push(status); }
    const [readings] = await db.query(
      `SELECT r.*,m.meter_number,c.full_name,c.customer_number,u.name as reader_name
       FROM meter_readings r JOIN meters m ON m.id=r.meter_id JOIN customers c ON c.id=m.customer_id JOIN users u ON u.id=r.read_by
       ${where} ORDER BY r.reading_date DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );
    const [[{total}]] = await db.query(
      `SELECT COUNT(*) as total FROM meter_readings r JOIN meters m ON m.id=r.meter_id JOIN customers c ON c.id=m.customer_id ${where}`,params);
    res.json({ success:true, readings, total:parseInt(total) });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

exports.createReading = async (req, res) => {
  try {
    const { meter_id, current_reading, reading_date, notes } = req.body;
    const [[meter]] = await db.query('SELECT * FROM meters WHERE id=? AND status="active"', [meter_id]);
    if (!meter) return res.status(404).json({ success:false, message:'Active meter not found.' });

    // Get last reading
    const [[last]] = await db.query('SELECT current_reading FROM meter_readings WHERE meter_id=? ORDER BY reading_date DESC LIMIT 1', [meter_id]);
    const previousReading = last ? parseFloat(last.current_reading) : parseFloat(meter.initial_reading);

    if (parseFloat(current_reading) < previousReading)
      return res.status(400).json({ success:false, message:`Current reading (${current_reading}) cannot be less than previous reading (${previousReading}).` });

    const [result] = await db.query(
      'INSERT INTO meter_readings (meter_id,read_by,previous_reading,current_reading,reading_date,notes) VALUES (?,?,?,?,?,?)',
      [meter_id, req.user.id, previousReading, current_reading, reading_date, notes||null]
    );
    const [[reading]] = await db.query(
      'SELECT r.*,m.meter_number,c.full_name FROM meter_readings r JOIN meters m ON m.id=r.meter_id JOIN customers c ON c.id=m.customer_id WHERE r.id=?',
      [result.insertId]
    );
    logger.info(`Reading recorded: meter ${meter_id}, consumption ${reading.consumption} m³`);
    res.status(201).json({ success:true, reading });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};
