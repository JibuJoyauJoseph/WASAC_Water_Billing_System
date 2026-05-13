// src/config/migrate.js
require('dotenv').config();
const mysql = require('mysql2/promise');

const SQL = `
CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'water_billing'}\`;
USE \`${process.env.DB_NAME || 'water_billing'}\`;

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  role          ENUM('admin','billing_officer','meter_reader') DEFAULT 'billing_officer',
  is_active     BOOLEAN DEFAULT TRUE,
  last_login_at DATETIME,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  customer_number VARCHAR(30) NOT NULL UNIQUE,
  full_name       VARCHAR(255) NOT NULL,
  national_id     VARCHAR(50) UNIQUE,
  phone           VARCHAR(20) NOT NULL,
  email           VARCHAR(255),
  address         TEXT NOT NULL,
  district        VARCHAR(100) NOT NULL,
  sector          VARCHAR(100) NOT NULL,
  customer_type   ENUM('domestic','commercial','industrial') DEFAULT 'domestic',
  status          ENUM('active','suspended','disconnected') DEFAULT 'active',
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at      DATETIME
);

CREATE TABLE IF NOT EXISTS meters (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  meter_number      VARCHAR(50) NOT NULL UNIQUE,
  customer_id       INT NOT NULL,
  location          VARCHAR(255) NOT NULL,
  meter_type        ENUM('analog','digital','smart') DEFAULT 'analog',
  status            ENUM('active','faulty','replaced') DEFAULT 'active',
  installation_date DATE NOT NULL,
  initial_reading   DECIMAL(10,2) DEFAULT 0.00,
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meter_readings (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  meter_id         INT NOT NULL,
  read_by          INT NOT NULL,
  previous_reading DECIMAL(10,2) NOT NULL,
  current_reading  DECIMAL(10,2) NOT NULL,
  consumption      DECIMAL(10,2) GENERATED ALWAYS AS (current_reading - previous_reading) STORED,
  reading_date     DATE NOT NULL,
  status           ENUM('pending','billed','disputed') DEFAULT 'pending',
  notes            TEXT,
  created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (meter_id) REFERENCES meters(id),
  FOREIGN KEY (read_by)  REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS tariffs (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  customer_type ENUM('domestic','commercial','industrial') NOT NULL,
  min_units     DECIMAL(10,2) DEFAULT 0,
  max_units     DECIMAL(10,2),
  unit_price    DECIMAL(10,2) NOT NULL,
  fixed_charge  DECIMAL(10,2) DEFAULT 0,
  is_active     BOOLEAN DEFAULT TRUE,
  effective_from DATE NOT NULL,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bills (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  bill_number      VARCHAR(30) NOT NULL UNIQUE,
  customer_id      INT NOT NULL,
  meter_reading_id INT NOT NULL UNIQUE,
  billing_period   VARCHAR(7) NOT NULL,
  consumption      DECIMAL(10,2) NOT NULL,
  unit_price       DECIMAL(10,2) NOT NULL,
  water_charge     DECIMAL(10,2) NOT NULL,
  fixed_charge     DECIMAL(10,2) DEFAULT 0,
  tax_amount       DECIMAL(10,2) DEFAULT 0,
  previous_balance DECIMAL(10,2) DEFAULT 0,
  total_amount     DECIMAL(10,2) NOT NULL,
  amount_paid      DECIMAL(10,2) DEFAULT 0,
  balance_due      DECIMAL(10,2) NOT NULL,
  issue_date       DATE NOT NULL,
  due_date         DATE NOT NULL,
  status           ENUM('unpaid','partial','paid','overdue','disputed') DEFAULT 'unpaid',
  generated_by     INT NOT NULL,
  created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id)      REFERENCES customers(id),
  FOREIGN KEY (meter_reading_id) REFERENCES meter_readings(id),
  FOREIGN KEY (generated_by)     REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS payments (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  receipt_number        VARCHAR(30) NOT NULL UNIQUE,
  bill_id               INT NOT NULL,
  customer_id           INT NOT NULL,
  amount                DECIMAL(10,2) NOT NULL,
  payment_method        ENUM('cash','mobile_money','bank_transfer','card') DEFAULT 'cash',
  transaction_reference VARCHAR(100),
  payment_date          DATE NOT NULL,
  received_by           INT NOT NULL,
  notes                 TEXT,
  created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bill_id)      REFERENCES bills(id),
  FOREIGN KEY (customer_id)  REFERENCES customers(id),
  FOREIGN KEY (received_by)  REFERENCES users(id)
);
`;

async function migrate() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    port:     parseInt(process.env.DB_PORT) || 3306,
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    console.log('🗄️  Running migrations...');
    await conn.query(SQL);
    console.log('✅ All tables created successfully.');
  } finally {
    await conn.end();
  }
}

migrate().catch(e => { console.error('Migration failed:', e); process.exit(1); });
