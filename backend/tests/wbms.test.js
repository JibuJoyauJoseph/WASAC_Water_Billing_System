// tests/wbms.test.js
// ─────────────────────────────────────────────────────────────────────────────
// WBMS Test Suite – covers TC-01 to TC-10 from Phase 4 Test Plan
// Run: npm test
// ─────────────────────────────────────────────────────────────────────────────
const request = require('supertest');
const app     = require('../src/server');

let adminToken, officerToken, readerToken;
let createdCustomerId, createdMeterId, createdReadingId, createdBillId;

// ── Helpers ────────────────────────────────────────────────────────────────
const loginAs = async (email, password) => {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body.token;
};

beforeAll(async () => {
  adminToken   = await loginAs('admin@wasac.rw',   'admin123');
  officerToken = await loginAs('billing@wasac.rw', 'officer123');
  readerToken  = await loginAs('reader@wasac.rw',  'reader123');
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-01: Customer Registration
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-01: Customer Registration', () => {
  it('should register a new customer and return generated customer number', async () => {
    const res = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({
        full_name:     'Test Customer WBMS',
        phone:         '0788999001',
        address:       'KG 99 Test Street',
        district:      'Kigali',
        sector:        'Kicukiro',
        customer_type: 'domestic',
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.customer.customer_number).toMatch(/^WASAC-\d{4}-\d{5}$/);
    createdCustomerId = res.body.customer.id;
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-02: Duplicate Meter Number
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-02: Duplicate Meter Number', () => {
  it('should reject registration with an existing meter number', async () => {
    // First: create a meter
    const first = await request(app)
      .post('/api/v1/meters')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ meter_number:'TEST-MTR-DUP-001', customer_id: createdCustomerId, location:'Test loc', meter_type:'analog', installation_date:'2024-01-01', initial_reading:0 });
    expect(first.status).toBe(201);
    createdMeterId = first.body.meter.id;

    // Second: attempt duplicate
    const res = await request(app)
      .post('/api/v1/meters')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ meter_number:'TEST-MTR-DUP-001', customer_id: createdCustomerId, location:'Other loc', meter_type:'digital', installation_date:'2024-01-01', initial_reading:0 });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-03: Meter Reading Entry – valid
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-03: Meter Reading Entry', () => {
  it('should record reading and compute consumption correctly', async () => {
    const res = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${readerToken}`)
      .send({ meter_id: createdMeterId, current_reading: 25.00, reading_date: '2024-12-31', notes: 'Test reading' });
    expect(res.status).toBe(201);
    expect(parseFloat(res.body.reading.consumption)).toBe(25.00); // 25 - 0 initial
    createdReadingId = res.body.reading.id;
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-04: Negative Reading (current < previous)
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-04: Negative Reading Validation', () => {
  it('should reject a reading lower than the previous reading', async () => {
    const res = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${readerToken}`)
      .send({ meter_id: createdMeterId, current_reading: 10.00, reading_date: '2025-01-31' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot be less than/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-05: Bill Generation
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-05: Bill Generation', () => {
  it('should generate a bill with correct amount for the reading', async () => {
    const res = await request(app)
      .post('/api/v1/bills/generate')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ meter_reading_id: createdReadingId });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.bill.bill_number).toMatch(/^BILL-/);
    expect(parseFloat(res.body.bill.consumption)).toBe(25.00);
    expect(parseFloat(res.body.bill.total_amount)).toBeGreaterThan(0);
    createdBillId = res.body.bill.id;
  });

  it('should reject generating a bill for an already-billed reading', async () => {
    const res = await request(app)
      .post('/api/v1/bills/generate')
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ meter_reading_id: createdReadingId });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already been billed/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-06: Payment Processing
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-06: Payment Processing', () => {
  it('should record payment and mark bill as paid', async () => {
    // Get bill total first
    const billRes = await request(app)
      .get(`/api/v1/bills/${createdBillId}`)
      .set('Authorization', `Bearer ${officerToken}`);
    const total = billRes.body.bill.total_amount;

    const res = await request(app)
      .post(`/api/v1/bills/${createdBillId}/payment`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ amount: total, payment_method: 'cash', payment_date: '2025-01-05' });
    expect(res.status).toBe(201);
    expect(res.body.new_status).toBe('paid');
    expect(parseFloat(res.body.new_balance)).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-07: Tariff Update
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-07: Tariff Update', () => {
  it('admin should update tariff unit price', async () => {
    const [listRes] = [(await request(app).get('/api/v1/tariffs').set('Authorization', `Bearer ${adminToken}`))];
    const tariffId = listRes.body.tariffs[0].id;

    const res = await request(app)
      .put(`/api/v1/tariffs/${tariffId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: listRes.body.tariffs[0].name, unit_price: 275, fixed_charge: 500, is_active: 1 });
    expect(res.status).toBe(200);
    expect(parseFloat(res.body.tariff.unit_price)).toBe(275);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-08: Report Export (data returned correctly)
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-08: Report Data', () => {
  it('should return revenue report with correct structure', async () => {
    const res = await request(app)
      .get('/api/v1/reports/revenue')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('annual');
    expect(res.body).toHaveProperty('monthly');
    expect(res.body).toHaveProperty('byMethod');
  });

  it('should return outstanding balances report', async () => {
    const res = await request(app)
      .get('/api/v1/reports/outstanding')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('grandTotal');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-09: Login – Invalid Credentials
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-09: Login Validation', () => {
  it('should deny access with wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@wasac.rw', password: 'wrongpassword' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should deny access with non-existent email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@wasac.rw', password: 'any' });
    expect(res.status).toBe(401);
  });

  it('should deny protected routes without token', async () => {
    const res = await request(app).get('/api/v1/customers');
    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-10: Role-Based Access Control
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-10: Role-Based Access Control', () => {
  it('meter reader should NOT access user management', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${readerToken}`);
    expect(res.status).toBe(403);
  });

  it('billing officer should NOT delete customers', async () => {
    const res = await request(app)
      .delete(`/api/v1/customers/${createdCustomerId}`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(res.status).toBe(403);
  });

  it('admin should access all user management routes', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});
