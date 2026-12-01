const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const pool = db.pool || db;

let schemaEnsured = false;
async function ensureSchema() {
  if (schemaEnsured) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT DEFAULT ''
      );
    `);
    await pool.query(`
      ALTER TABLE categories
        ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
    `);
    await pool.query(`
      ALTER TABLE products
        ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;
    `);
    schemaEnsured = true;
  } catch (err) {
    console.error('Gagal memastikan skema products & categories:', err.message);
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
      // Lanjut cek sumber token berikutnya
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

// ==========================================
// 1. RUTE KATEGORI (/api/categories & /api/products/categories)
// ==========================================
router.get('/categories', async (req, res) => {
  await ensureSchema();
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    return res.json(result.rows);
  } catch (err) {
    console.error('Error GET categories:', err.message);
    return res.status(500).json({ error: 'Gagal memuat daftar kategori.' });
  }
});

router.post('/categories', resolveAdmin, async (req, res) => {
  await ensureSchema();
  const { name, description = '' } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Nama kategori wajib diisi.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description.trim()]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Nama kategori tersebut sudah ada.' });
    }
    console.error('Error POST categories:', err.message);
    return res.status(500).json({ error: 'Gagal menambah kategori.' });
  }
});

router.put('/categories/:id', resolveAdmin, async (req, res) => {
  await ensureSchema();
  const catId = Number(req.params.id);
  const { name, description = '' } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Nama kategori wajib diisi.' });
  }

  try {
    const result = await pool.query(
      `UPDATE categories
       SET name = $1,
           description = $2
       WHERE id = $3
       RETURNING *`,
      [name.trim(), description.trim(), catId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kategori tidak ditemukan.' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Nama kategori tersebut sudah digunakan.' });
    }
    console.error('Error PUT categories:', err.message);
    return res.status(500).json({ error: 'Gagal memperbarui kategori.' });
  }
});

router.delete('/categories/:id', resolveAdmin, async (req, res) => {
  const catId = Number(req.params.id);
  try {
    await pool.query('UPDATE products SET category_id = NULL WHERE category_id = $1', [catId]);
    await pool.query('DELETE FROM categories WHERE id = $1', [catId]);
    return res.json({ message: 'Kategori berhasil dihapus.' });
  } catch (err) {
    console.error('Error DELETE categories:', err.message);
    return res.status(500).json({ error: 'Gagal menghapus kategori.' });
  }
});

// ==========================================
// 2. RUTE PRODUK (/api/products)
// ==========================================
router.get('/', async (req, res) => {
  await ensureSchema();
  const { category_id, search } = req.query;

  try {
    const conditions = [];
    const values = [];

    if (category_id) {
      values.push(Number(category_id));
      conditions.push(`p.category_id = $${values.length}`);
    }
    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`(p.name ILIKE $${values.length} OR p.description ILIKE $${values.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY p.id DESC`,
      values
    );

    return res.json(result.rows);
  } catch (err) {
    console.error('Error GET /api/products:', err.message);
    return res.status(500).json({ error: 'Gagal memuat daftar produk.' });
  }
});

router.post('/', resolveAdmin, async (req, res) => {
  await ensureSchema();
  const { name, category_id, price, stock, description = '', image_url = '', images = [] } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Nama produk wajib diisi.' });
  }

  const cleanImages = Array.isArray(images)
    ? images.filter(Boolean).slice(0, 4)
    : image_url
    ? [image_url]
    : [];
  const primaryImage = cleanImages[0] || image_url || '';

  try {
    const result = await pool.query(
      `INSERT INTO products (name, category_id, price, stock, description, image_url, images)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       RETURNING *`,
      [
        name.trim(),
        category_id ? Number(category_id) : null,
        Number(price || 0),
        Number(stock || 0),
        description,
        primaryImage,
        JSON.stringify(cleanImages),
      ]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error POST /api/products:', err.message);
    return res.status(500).json({ error: 'Gagal menambahkan produk.' });
  }
});

router.put('/:id', resolveAdmin, async (req, res) => {
  await ensureSchema();
  const productId = Number(req.params.id);
  const { name, category_id, price, stock, description = '', image_url = '', images = [] } = req.body;

  const cleanImages = Array.isArray(images)
    ? images.filter(Boolean).slice(0, 4)
    : image_url
    ? [image_url]
    : [];
  const primaryImage = cleanImages[0] || image_url || '';

  try {
    const result = await pool.query(
      `UPDATE products
       SET name = $1,
           category_id = $2,
           price = $3,
           stock = $4,
           description = $5,
           image_url = $6,
           images = $7::jsonb
       WHERE id = $8
       RETURNING *`,
      [
        name.trim(),
        category_id ? Number(category_id) : null,
        Number(price || 0),
        Number(stock || 0),
        description,
        primaryImage,
        JSON.stringify(cleanImages),
        productId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('Error PUT /api/products/:id:', err.message);
    return res.status(500).json({ error: 'Gagal memperbarui produk.' });
  }
});

router.delete('/:id', resolveAdmin, async (req, res) => {
  const productId = Number(req.params.id);
  try {
    await pool.query('DELETE FROM products WHERE id = $1', [productId]);
    return res.json({ message: 'Produk berhasil dihapus.' });
  } catch (err) {
    console.error('Error DELETE /api/products/:id:', err.message);
    return res.status(500).json({ error: 'Gagal menghapus produk.' });
  }
});

module.exports = router;