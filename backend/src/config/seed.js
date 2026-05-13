// src/config/seed.js
require('dotenv').config();
const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    database: process.env.DB_NAME || 'water_billing',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  console.log('🌱 Seeding database...');

  // Users
  const adminPwd    = await bcrypt.hash('admin123', 10);
  const officerPwd  = await bcrypt.hash('officer123', 10);
  const readerPwd   = await bcrypt.hash('reader123', 10);

  await conn.query(`
    INSERT IGNORE INTO users (name, email, password, role) VALUES
    ('Admin WASAC',       'admin@wasac.rw',   '${adminPwd}',   'admin'),
    ('Jean Billing',      'billing@wasac.rw', '${officerPwd}', 'billing_officer'),
    ('Pierre Reader',     'reader@wasac.rw',  '${readerPwd}',  'meter_reader');
  `);

  // Tariffs
  await conn.query(`
    INSERT IGNORE INTO tariffs (name, customer_type, min_units, max_units, unit_price, fixed_charge, effective_from) VALUES
    ('Domestic Tier 1',      'domestic',   0,    10,   250,  500,  '2024-01-01'),
    ('Domestic Tier 2',      'domestic',   10,   30,   400,  500,  '2024-01-01'),
    ('Domestic Tier 3',      'domestic',   30,   NULL, 600,  500,  '2024-01-01'),
    ('Commercial Standard',  'commercial', 0,    NULL, 800,  2000, '2024-01-01'),
    ('Industrial Standard',  'industrial', 0,    NULL, 1200, 5000, '2024-01-01');
  `);

  // Customers
  await conn.query(`
    INSERT IGNORE INTO customers (customer_number, full_name, national_id, phone, email, address, district, sector, customer_type) VALUES
    ('WASAC-2024-00001','Uwimana Marie',    '1199870123456789','0788100001','marie@gmail.com',   'KG 15 Ave, Kicukiro', 'Kigali',   'Kicukiro',  'domestic'),
    ('WASAC-2024-00002','Nkurunziza Jean',  '1198760234567890','0788100002','jean@gmail.com',    'KN 4 Ave, Nyarugenge','Kigali',   'Nyarugenge','domestic'),
    ('WASAC-2024-00003','Mukamana Rose',    '1200980345678901','0788100003','rose@gmail.com',    'KK 7 Ave, Gasabo',   'Kigali',   'Gasabo',    'domestic'),
    ('WASAC-2024-00004','Hotel Serena Ltd', NULL,              '0788200001','info@serena.rw',    'KN 12 Ave, Kigali',  'Kigali',   'Nyarugenge','commercial'),
    ('WASAC-2024-00005','Bralirwa PLC',     NULL,              '0788200002','bralirwa@bral.rw',  'KK 500 St, Gisenyi', 'Rubavu',   'Rubavu',    'industrial'),
    ('WASAC-2024-00006','Habimana Eric',    '1197650456789012','0788100006','eric@gmail.com',    'NB 5 Ave, Musanze',  'Musanze',  'Musanze',   'domestic'),
    ('WASAC-2024-00007','Cyizere Alice',    '1201090567890123','0788100007','alice@gmail.com',   'HU 3 Ave, Huye',     'Huye',     'Huye',      'domestic'),
    ('WASAC-2024-00008','Ntwari Robert',    '1196540678901234','0788100008','robert@gmail.com',  'RY 8 Ave, Rwamagana','Rwamagana','Rwamagana',  'domestic'),
    ('WASAC-2024-00009','Resto Kilimanjaro',NULL,              '0788200003','resto@kili.rw',     'KG 100 St, Kigali',  'Kigali',   'Kicukiro',  'commercial'),
    ('WASAC-2024-00010','Mugisha Claude',   '1199870789012345','0788100010','claude@gmail.com',  'KN 22 Ave, Kigali',  'Kigali',   'Gasabo',    'domestic');
  `);

  // Meters
  await conn.query(`
    INSERT IGNORE INTO meters (meter_number, customer_id, location, meter_type, installation_date, initial_reading) VALUES
    ('MTR-001001', 1,  'Main entrance gate',      'analog',  '2023-01-15', 1200.00),
    ('MTR-001002', 2,  'Kitchen connection point', 'digital', '2023-02-10', 850.00),
    ('MTR-001003', 3,  'Front yard',              'analog',  '2023-03-05', 300.00),
    ('MTR-001004', 4,  'Hotel main supply',       'smart',   '2022-06-20', 45000.00),
    ('MTR-001005', 5,  'Factory main supply',     'smart',   '2021-11-01', 125000.00),
    ('MTR-001006', 6,  'Outside wall',            'analog',  '2023-04-12', 620.00),
    ('MTR-001007', 7,  'Backyard',                'digital', '2023-05-18', 445.00),
    ('MTR-001008', 8,  'Gate entrance',           'analog',  '2023-06-22', 780.00),
    ('MTR-001009', 9,  'Restaurant main line',    'smart',   '2023-07-30', 8200.00),
    ('MTR-001010', 10, 'Side wall connection',    'digital', '2023-08-14', 550.00);
  `);

  // Meter readings (last 2 months)
  await conn.query(`
    INSERT IGNORE INTO meter_readings (meter_id, read_by, previous_reading, current_reading, reading_date, status) VALUES
    (1,  3, 1200.00, 1225.50, '2024-11-30', 'billed'),
    (2,  3, 850.00,  867.00,  '2024-11-30', 'billed'),
    (3,  3, 300.00,  318.75,  '2024-11-30', 'billed'),
    (4,  3, 45000.00,45285.00,'2024-11-30', 'billed'),
    (5,  3, 125000.00,125620.00,'2024-11-30','billed'),
    (6,  3, 620.00,  633.20,  '2024-11-30', 'billed'),
    (7,  3, 445.00,  459.80,  '2024-11-30', 'billed'),
    (8,  3, 780.00,  795.60,  '2024-11-30', 'billed'),
    (9,  3, 8200.00, 8412.50, '2024-11-30', 'billed'),
    (10, 3, 550.00,  564.40,  '2024-11-30', 'billed'),
    (1,  3, 1225.50, 1248.00, '2024-12-31', 'pending'),
    (2,  3, 867.00,  882.50,  '2024-12-31', 'pending'),
    (3,  3, 318.75,  335.00,  '2024-12-31', 'pending'),
    (4,  3, 45285.00,45580.00,'2024-12-31', 'pending'),
    (5,  3, 125620.00,126180.00,'2024-12-31','pending'),
    (6,  3, 633.20,  648.70,  '2024-12-31', 'pending'),
    (7,  3, 459.80,  474.20,  '2024-12-31', 'pending'),
    (8,  3, 795.60,  811.40,  '2024-12-31', 'pending'),
    (9,  3, 8412.50, 8640.00, '2024-12-31', 'pending'),
    (10, 3, 564.40,  579.90,  '2024-12-31', 'pending');
  `);

  // Bills for Nov readings
  const bills = [
    ['BILL-202411-00001',1,1,'2024-11',25.50,250,6375,500,1255.25,0,8130.25,0,'2024-11-30','2024-12-30','unpaid'],
    ['BILL-202411-00002',2,2,'2024-11',17.00,400,6800,500,1296.00,0,8596.00,0,'2024-11-30','2024-12-30','paid'],
    ['BILL-202411-00003',3,3,'2024-11',18.75,400,7500,500,1440.00,0,9440.00,0,'2024-11-30','2024-12-30','paid'],
    ['BILL-202411-00004',4,4,'2024-11',285.00,800,228000,2000,41400.00,0,271400.00,0,'2024-11-30','2024-12-30','partial'],
    ['BILL-202411-00005',5,5,'2024-11',620.00,1200,744000,5000,134820.00,0,883820.00,0,'2024-11-30','2024-12-30','overdue'],
    ['BILL-202411-00006',6,6,'2024-11',13.20,400,5280,500,1040.40,0,6820.40,0,'2024-11-30','2024-12-30','paid'],
    ['BILL-202411-00007',7,7,'2024-11',14.80,400,5920,500,1154.40,0,7574.40,0,'2024-11-30','2024-12-30','unpaid'],
    ['BILL-202411-00008',8,8,'2024-11',15.60,400,6240,500,1210.20,0,7950.20,0,'2024-11-30','2024-12-30','paid'],
    ['BILL-202411-00009',9,9,'2024-11',212.50,800,170000,2000,30960.00,0,202960.00,0,'2024-11-30','2024-12-30','unpaid'],
    ['BILL-202411-00010',10,10,'2024-11',14.40,400,5760,500,1123.20,0,7383.20,0,'2024-11-30','2024-12-30','paid'],
  ];

  for (const b of bills) {
    await conn.query(`
      INSERT IGNORE INTO bills
        (bill_number,customer_id,meter_reading_id,billing_period,consumption,unit_price,water_charge,
         fixed_charge,tax_amount,previous_balance,total_amount,amount_paid,balance_due,
         issue_date,due_date,status,generated_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'${b[14]}',2)
    `, [b[0],b[1],b[2],b[3],b[4],b[5],b[6],b[7],b[8],b[9],b[10],b[11],b[10],b[12],b[13]]);
  }

  // Payments
  await conn.query(`
    INSERT IGNORE INTO payments (receipt_number, bill_id, customer_id, amount, payment_method, payment_date, received_by) VALUES
    ('RCP-20241201-00001', 2,  2,  8596.00,   'mobile_money',  '2024-12-05', 2),
    ('RCP-20241202-00002', 3,  3,  9440.00,   'cash',          '2024-12-03', 2),
    ('RCP-20241203-00003', 4,  4,  150000.00, 'bank_transfer', '2024-12-10', 2),
    ('RCP-20241204-00004', 6,  6,  6820.40,   'mobile_money',  '2024-12-02', 2),
    ('RCP-20241205-00005', 8,  8,  7950.20,   'cash',          '2024-12-08', 2),
    ('RCP-20241206-00006', 10, 10, 7383.20,   'card',          '2024-12-04', 2);
  `);

  // Update bill 4 partial paid
  await conn.query(`UPDATE bills SET amount_paid=150000.00, balance_due=121400.00, status='partial' WHERE id=4`);

  console.log('✅ Database seeded successfully.');
  console.log('');
  console.log('👤 Demo users:');
  console.log('   admin@wasac.rw      / admin123   (Admin)');
  console.log('   billing@wasac.rw    / officer123 (Billing Officer)');
  console.log('   reader@wasac.rw     / reader123  (Meter Reader)');

  await conn.end();
}

seed().catch(e => { console.error('Seed failed:', e.message); process.exit(1); });
