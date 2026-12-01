const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const pool = db.pool || db;

let columnsEnsured = false;
async function ensureProfileColumns() {
  if (columnsEnsured) return;
  try {
    await pool.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS phone VARCHAR(30),
        ADD COLUMN IF NOT EXISTS province VARCHAR(100),
        ADD COLUMN IF NOT EXISTS city VARCHAR(100),
        ADD COLUMN IF NOT EXISTS district VARCHAR(100),
        ADD COLUMN IF NOT EXISTS village VARCHAR(100),
        ADD COLUMN IF NOT EXISTS postal_code VARCHAR(15),
        ADD COLUMN IF NOT EXISTS address TEXT;
    `);
    await pool.query(`
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS shipping_courier VARCHAR(100),
        ADD COLUMN IF NOT EXISTS recipient_phone VARCHAR(30);
    `);
    columnsEnsured = true;
  } catch (err) {
    console.error('Gagal memastikan kolom profil:', err.message);
  }
}

function authenticateUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const cookieToken = req.cookies?.token || req.cookies?.gl_access_token || req.cookies?.accessToken;
    const token = bearerToken || cookieToken;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Silakan masuk terlebih dahulu.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id || decoded.userId || decoded.user_id;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Sesi tidak valid atau telah berakhir.' });
  }
}

// GET /api/profile
router.get('/', authenticateUser, async (req, res) => {
  await ensureProfileColumns();
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, phone, province, city, district, village, postal_code, address
       FROM users
       WHERE id = $1`,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    return res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Error GET /api/profile:', err);
    return res.status(500).json({ success: false, message: 'Gagal memuat data profil.' });
  }
});

// PUT /api/profile
router.put('/', authenticateUser, async (req, res) => {
  await ensureProfileColumns();
  const { name, phone, province, city, district, village, postal_code, address } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nama lengkap wajib diisi.' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET name = $1,
           phone = $2,
           province = $3,
           city = $4,
           district = $5,
           village = $6,
           postal_code = $7,
           address = $8
       WHERE id = $9
       RETURNING id, name, email, role, phone, province, city, district, village, postal_code, address`,
      [
        name.trim(),
        (phone || '').trim(),
        (province || '').trim(),
        (city || '').trim(),
        (district || '').trim(),
        (village || '').trim(),
        (postal_code || '').trim(),
        (address || '').trim(),
        req.userId,
      ]
    );

    return res.json({
      success: true,
      message: 'Profil dan alamat pengiriman berhasil disimpan.',
      data: result.rows[0],
    });
  } catch (err) {
    console.error('Error PUT /api/profile:', err);
    return res.status(500).json({ success: false, message: 'Gagal menyimpan profil.' });
  }
});

module.exports = router;