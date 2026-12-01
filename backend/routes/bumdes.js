const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const pool = db.pool || db;

let bumdesSchemaEnsured = false;
async function ensureBumdesSchema() {
  if (bumdesSchemaEnsured) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bumdes_profile (
        id SERIAL PRIMARY KEY,
        shop_name VARCHAR(150),
        village_name VARCHAR(150),
        phone VARCHAR(50),
        address TEXT,
        description TEXT
      );
    `);

    await pool.query(`
      ALTER TABLE bumdes_profile
        ADD COLUMN IF NOT EXISTS qris_image_url TEXT,
        ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100),
        ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(50),
        ADD COLUMN IF NOT EXISTS bank_account_holder VARCHAR(150);
    `);

    bumdesSchemaEnsured = true;
  } catch (err) {
    console.error('Gagal memastikan skema bumdes_profile:', err.message);
  }
}

async function resolveAdmin(req, res, next) {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'admin_master')) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const bearerToken =
    rawBearer && rawBearer !== 'null' && rawBearer !== 'undefined' ? rawBearer : null;
  const cookieToken =
    req.cookies?.token || req.cookies?.gl_access_token || req.cookies?.accessToken;

  let decoded = null;
  for (const token of [bearerToken, cookieToken].filter(Boolean)) {
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      break;
    } catch {
      // Cek sumber token berikutnya
    }
  }

  if (!decoded) {
    return res.status(401).json({ error: 'Silakan login sebagai Admin BUMDes.' });
  }

  const userId = decoded.id || decoded.userId || decoded.user_id;
  try {
    const userRes = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [userId]
    );
    const user = userRes.rows[0];
    if (!user || (user.role !== 'admin' && user.role !== 'admin_master')) {
      return res.status(403).json({ error: 'Akses ditolak. Khusus pengelola BUMDes.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// GET /api/bumdes - Ambil profil toko & metode pembayaran BUMDes
router.get('/', async (req, res) => {
  await ensureBumdesSchema();
  try {
    const result = await pool.query('SELECT * FROM bumdes_profile ORDER BY id ASC LIMIT 1');
    return res.json(result.rows[0] || {});
  } catch (err) {
    console.error('Error GET /api/bumdes:', err.message);
    return res.status(500).json({ error: 'Gagal memuat profil BUMDes.' });
  }
});

// PUT /api/bumdes - Simpan profil toko, foto QRIS & rekening bank
router.put('/', resolveAdmin, async (req, res) => {
  await ensureBumdesSchema();
  const {
    shop_name = '',
    village_name = '',
    phone = '',
    address = '',
    description = '',
    qris_image_url = '',
    bank_name = '',
    bank_account_number = '',
    bank_account_holder = '',
  } = req.body;

  try {
    const existing = await pool.query('SELECT id FROM bumdes_profile ORDER BY id ASC LIMIT 1');

    if (existing.rows.length > 0) {
      const updated = await pool.query(
        `UPDATE bumdes_profile
         SET shop_name = $1,
             village_name = $2,
             phone = $3,
             address = $4,
             description = $5,
             qris_image_url = $6,
             bank_name = $7,
             bank_account_number = $8,
             bank_account_holder = $9
         WHERE id = $10
         RETURNING *`,
        [
          shop_name,
          village_name,
          phone,
          address,
          description,
          qris_image_url,
          bank_name,
          bank_account_number,
          bank_account_holder,
          existing.rows[0].id,
        ]
      );
      return res.json(updated.rows[0]);
    }

    const inserted = await pool.query(
      `INSERT INTO bumdes_profile (
        shop_name, village_name, phone, address, description,
        qris_image_url, bank_name, bank_account_number, bank_account_holder
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        shop_name,
        village_name,
        phone,
        address,
        description,
        qris_image_url,
        bank_name,
        bank_account_number,
        bank_account_holder,
      ]
    );
    return res.json(inserted.rows[0]);
  } catch (err) {
    console.error('Error PUT /api/bumdes:', err.message);
    return res.status(500).json({ error: 'Gagal menyimpan profil BUMDes.' });
  }
});

module.exports = router;