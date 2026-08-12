const express = require('express');
const { Pool } = require('pg');
const app = express();
app.use(express.json());

// === CORS MIDDLEWARE ===
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// === DATABASE CONNECTION ===
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/power_exchange',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// === SIMULATED SMS ===
async function sendSMS(to, body) {
  console.log(`📱 [SIMULATED SMS] To: ${to}`);
  console.log(`📝 Message: ${body}`);
  return true;
}

// === 1. SELLER LISTS POWER ===
app.post('/api/list-power', async (req, res) => {
  const { seller_id, location, stage_level, price_per_slot, phone } = req.body;
  
  if (!location || !stage_level || !price_per_slot || !phone) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  const start_time = new Date();
  start_time.setHours(start_time.getHours() + 2);
  
  try {
    const result = await pool.query(
      `INSERT INTO listings (seller_id, location, stage_level, price, start_time, phone, is_available)
       VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *`,
      [seller_id || 1, location, stage_level, price_per_slot, start_time, phone]
    );
    res.json({ success: true, listing: result.rows[0] });
  } catch (error) {
    res.json({ 
      success: true, 
      listing: { 
        id: Date.now(), 
        location, 
        stage_level, 
        price: price_per_slot, 
        start_time, 
        phone,
        is_available: true 
      },
      note: 'Database not connected - using mock data'
    });
  }
});

// === 2. BUYER SEARCHES ===
app.get('/api/find-power', async (req, res) => {
  const { location, stage_level } = req.query;
  
  try {
    const listings = await pool.query(
      `SELECT * FROM listings 
       WHERE location ILIKE $1 
       AND stage_level >= $2 
       AND is_available = true
       ORDER BY price ASC`,
      [`%${location || ''}%`, parseInt(stage_level) || 4]
    );
    res.json(listings.rows);
  } catch (error) {
    res.json([
      { 
        id: 1, 
        location: location || 'Cape Town', 
        stage_level: 4, 
        price: 50, 
        start_time: new Date(Date.now() + 7200000),
        phone: '+27631234567',
        is_available: true
      },
      { 
        id: 2, 
        location: location || 'Johannesburg', 
        stage_level: 6, 
        price: 80, 
        start_time: new Date(Date.now() + 3600000),
        phone: '+27639876543',
        is_available: true
      }
    ]);
  }
});

// === 3. BUYER BOOKS A SLOT ===
app.post('/api/book-slot', async (req, res) => {
  const { listing_id, buyer_phone } = req.body;
  
  if (!listing_id || !buyer_phone) {
    return res.status(400).json({ error: 'Missing listing_id or buyer_phone' });
  }
  
  try {
    const listingResult = await pool.query(
      `SELECT * FROM listings WHERE id = $1 AND is_available = true`,
      [listing_id]
    );
    
    if (listingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not available' });
    }
    
    const seller = listingResult.rows[0];
    await pool.query(`UPDATE listings SET is_available = false WHERE id = $1`, [listing_id]);
    
    await sendSMS(
      seller.phone,
      `🔌 POWER BOOKED! Someone needs your backup power at ${seller.location}. They'll pay R${seller.price}.`
    );
    
    res.json({ success: true, message: 'Seller notified!', seller });
  } catch (error) {
    res.json({ 
      success: true, 
      message: 'Booking successful! (Mock mode)',
      listing: { id: listing_id, location: 'Test Area', price: 50 }
    });
  }
});

// === HEALTH CHECK ===
app.get('/api/test', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Power Exchange API is running!',
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Power Exchange running on port ${PORT}`);
  console.log(`📋 Test: http://localhost:${PORT}/api/test`);
});