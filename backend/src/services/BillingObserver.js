// src/services/BillingObserver.js
// ─────────────────────────────────────────────────────────────────────────────
// Observer Design Pattern – Notification System
// As per the WBMS design document (Phase 2, Section 2.4)
// The BillingEngine (Subject) notifies all registered Observers when a bill
// is generated, decoupling billing logic from notification logic.
// ─────────────────────────────────────────────────────────────────────────────

const logger = require('../utils/logger');

// ── Subject (base class) ──────────────────────────────────────────────────────
class BillingSubject {
  constructor() {
    this._observers = [];
  }

  /** @param {Object} observer - must implement update(bill) */
  subscribe(observer) {
    this._observers.push(observer);
    logger.debug(`BillingSubject: subscribed ${observer.constructor.name}`);
  }

  /** @param {Object} observer */
  unsubscribe(observer) {
    this._observers = this._observers.filter(o => o !== observer);
  }

  /** @param {Object} bill - the generated bill payload */
  notify(bill) {
    this._observers.forEach(o => {
      try {
        o.update(bill);
      } catch (err) {
        logger.error(`Observer ${o.constructor.name} failed:`, err.message);
      }
    });
  }
}

// ── Concrete Observers ────────────────────────────────────────────────────────

/**
 * EmailNotifier – sends bill notification via email
 * In production: integrate Nodemailer/SMTP
 */
class EmailNotifier {
  update(bill) {
    if (!bill.customer?.email) return;
    logger.info(`[EMAIL] Bill ${bill.bill_number} → ${bill.customer.email} | Amount: RWF ${bill.total_amount}`);
    // TODO: sendEmail(bill.customer.email, buildEmailTemplate(bill));
  }
}

/**
 * SMSNotifier – sends bill via Africa's Talking SMS gateway
 * In production: integrate africa's talking SDK
 */
class SMSNotifier {
  update(bill) {
    if (!bill.customer?.phone) return;
    const msg = `WASAC: Dear ${bill.customer.full_name}, your bill ${bill.bill_number} of RWF ${Number(bill.total_amount).toLocaleString()} is due on ${bill.due_date}. Pay via MTN/Airtel MoMo.`;
    logger.info(`[SMS] → ${bill.customer.phone}: ${msg}`);
    // TODO: africasTalking.SMS.send({ to: bill.customer.phone, message: msg });
  }
}

/**
 * AuditLogger – records all billing events to the audit trail
 */
class AuditLogger {
  update(bill) {
    logger.info(`[AUDIT] Bill generated: ${bill.bill_number} | Customer: ${bill.customer_id} | Amount: ${bill.total_amount} | Period: ${bill.billing_period}`);
  }
}

// ── Concrete Subject (BillingEngine) ─────────────────────────────────────────
class BillingEngine extends BillingSubject {
  constructor(db) {
    super();
    this.db = db;
    // Register default observers
    this.subscribe(new EmailNotifier());
    this.subscribe(new SMSNotifier());
    this.subscribe(new AuditLogger());
  }

  /**
   * Core billing logic: calculate charges, persist bill, fire observers
   * @param {Object} params
   * @returns {Object} generated bill
   */
  async generateBill({ reading, customer, tariff, previousBalance = 0, generatedBy }) {
    const consumption  = parseFloat(reading.consumption);
    const waterCharge  = consumption * parseFloat(tariff.unit_price);
    const fixedCharge  = parseFloat(tariff.fixed_charge);
    const subTotal     = waterCharge + fixedCharge;
    const taxAmount    = subTotal * 0.18; // 18% VAT
    const totalAmount  = subTotal + taxAmount + parseFloat(previousBalance);

    const now        = new Date();
    const billNumber = `BILL-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}-${String(Date.now()).slice(-5)}`;
    const issueDate  = now.toISOString().split('T')[0];
    const dueDate    = new Date(now.getTime() + 30*24*60*60*1000).toISOString().split('T')[0];

    const [result] = await this.db.query(`
      INSERT INTO bills
        (bill_number, customer_id, meter_reading_id, billing_period, consumption,
         unit_price, water_charge, fixed_charge, tax_amount, previous_balance,
         total_amount, amount_paid, balance_due, issue_date, due_date, generated_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,?,?,?,?)
    `, [
      billNumber, customer.id, reading.id,
      reading.reading_date.substring(0,7),
      consumption, tariff.unit_price, waterCharge, fixedCharge,
      taxAmount, previousBalance, totalAmount, totalAmount,
      issueDate, dueDate, generatedBy
    ]);

    await this.db.query(`UPDATE meter_readings SET status='billed' WHERE id=?`, [reading.id]);

    const bill = {
      id: result.insertId, bill_number: billNumber,
      customer_id: customer.id, customer,
      billing_period: reading.reading_date.substring(0,7),
      consumption, unit_price: tariff.unit_price,
      water_charge: waterCharge, fixed_charge: fixedCharge,
      tax_amount: taxAmount, previous_balance: previousBalance,
      total_amount: totalAmount, balance_due: totalAmount,
      issue_date: issueDate, due_date: dueDate, status: 'unpaid',
    };

    // Observer Pattern: notify all registered observers
    this.notify(bill);

    return bill;
  }
}

module.exports = { BillingEngine, EmailNotifier, SMSNotifier, AuditLogger };
