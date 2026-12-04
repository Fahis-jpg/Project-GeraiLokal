const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const pool = db.pool || db;

let ordersSchemaEnsured = false;
async function ensureOrdersSchema() {
  if (ordersSchemaEnsured) return;
  try {
    await pool.query(`
      ALTER TABLE orders
        ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(12, 2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS shipping_courier VARCHAR(100),
        ADD COLUMN IF NOT EXISTS recipient_phone VARCHAR(30);
    `);

    await pool.query(`
      DO $$
      DECLARE
        r RECORD;
      BEGIN
        FOR r IN
          SELECT conname
          FROM pg_constraint
          WHERE conrelid = 'orders'::regclass
            AND contype = 'c'
            AND pg_get_constraintdef(oid) ILIKE '%status%'
        LOOP
          EXECUTE format('ALTER TABLE orders DROP CONSTRAINT IF EXISTS %I', r.conname);
        END LOOP;
      END $$;
    `);

    await pool.query(`
      ALTER TABLE orders
        ALTER COLUMN status TYPE VARCHAR(50) USING status::text;
    `);

    ordersSchemaEnsured = true;
  } catch (err) {
    console.error('Gagal memastikan skema orders:', err.message);
  }
}

async function resolveUser(req, res, next) {
  if (req.user && req.user.id) return next();

  const authHeader = req.headers.authorization || '';
  const rawBearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const bearerToken =
    rawBearer && rawBearer !== 'null' && rawBearer !== 'undefined' ? rawBearer : null;
  const cookieToken =
    req.cookies?.token || req.cookies?.gl_access_token || req.cookies?.accessToken;

  let decoded = null;
  for (const candidateToken of [bearerToken, cookieToken].filter(Boolean)) {
    try {
      decoded = jwt.verify(candidateToken, process.env.JWT_SECRET);
      break;
    } catch {
      // Lanjut cek sumber token berikutnya
    }
  }

  if (!decoded) {
    return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
  }

  const userId = decoded.id || decoded.userId || decoded.user_id;

  try {
    const userRes = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'Akun pengguna tidak ditemukan.' });
    }

    req.user = userRes.rows[0];
    return next();
  } catch (err) {
    console.error('Error query user di resolveUser:', err.message);
    return res.status(500).json({ error: 'Gagal memverifikasi akun pengguna.' });
  }
}

async function attachOrderItems(orders) {
  if (!orders || orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);

  const itemsRes = await pool.query(
    `SELECT oi.id,
            oi.order_id,
            oi.product_id,
            oi.quantity,
            oi.price,
            COALESCE(p.name, 'Produk UMKM') AS product_name,
            p.image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ANY($1::int[])
     ORDER BY oi.id ASC`,
    [orderIds]
  );

  const itemsByOrder = {};
  for (const item of itemsRes.rows) {
    if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
    itemsByOrder[item.order_id].push(item);
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder[order.id] || [],
  }));
}

// 1. POST /api/orders - Buat tagihan pesanan (status awal: 'unpaid')
router.post('/', resolveUser, async (req, res) => {
  await ensureOrdersSchema();
  const {
    payment_method = 'QRIS',
    shipping_address = '',
    shipping_cost = 0,
    shipping_courier = 'Reguler',
    recipient_phone = '',
    items = [],
  } = req.body;

  const normalizedMethod = String(payment_method || '').trim().toLowerCase();
  let finalPaymentMethod = null;

  if (normalizedMethod === 'qris') {
    finalPaymentMethod = 'QRIS';
  } else if (
    normalizedMethod === 'transfer bank' ||
    normalizedMethod === 'transfer' ||
    normalizedMethod === 'transfer_bank'
  ) {
    finalPaymentMethod = 'Transfer Bank';
  }

  if (!finalPaymentMethod) {
    return res.status(400).json({
      error: 'Metode pembayaran hanya mendukung QRIS atau Transfer Bank.',
    });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Keranjang belanja tidak boleh kosong.' });
  }
  if (!shipping_address.trim()) {
    return res.status(400).json({ error: 'Alamat pengiriman wajib diisi.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const prodRes = await client.query(
        'SELECT id, name, price, stock FROM products WHERE id = $1 FOR UPDATE',
        [item.product_id]
      );
      if (prodRes.rows.length === 0) {
        throw new Error(`Produk ID ${item.product_id} tidak ditemukan.`);
      }

      const product = prodRes.rows[0];
      const qty = Math.max(1, Number(item.quantity || 1));

      if (product.stock < qty) {
        throw new Error(`Stok "${product.name}" tidak mencukupi (sisa ${product.stock}).`);
      }

      subtotal += Number(product.price) * qty;
      validatedItems.push({
        product_id: product.id,
        quantity: qty,
        price: Number(product.price),
      });

      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [
        qty,
        product.id,
      ]);
    }

    const cleanShippingCost = Math.max(0, Number(shipping_cost || 0));
    const totalPrice = subtotal + cleanShippingCost;

    const orderInsert = await client.query(
      `INSERT INTO orders (
        user_id, total_price, status, payment_method,
        shipping_address, shipping_cost, shipping_courier, recipient_phone
      )
      VALUES ($1, $2, 'unpaid', $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        req.user.id,
        totalPrice,
        finalPaymentMethod,
        shipping_address.trim(),
        cleanShippingCost,
        shipping_courier,
        recipient_phone,
      ]
    );

    const newOrder = orderInsert.rows[0];

    for (const vItem of validatedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price)
         VALUES ($1, $2, $3, $4)`,
        [newOrder.id, vItem.product_id, vItem.quantity, vItem.price]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json(newOrder);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error POST /api/orders:', err.message);
    return res.status(400).json({ error: err.message || 'Gagal membuat pesanan.' });
  } finally {
    client.release();
  }
});

// 2. POST /api/orders/:id/pay - Pembeli konfirmasi bayar -> masuk ke Admin sebagai 'pending' (Menunggu Konfirmasi)
router.post('/:id/pay', resolveUser, async (req, res) => {
  await ensureOrdersSchema();
  const orderId = Number(req.params.id);

  try {
    const checkRes = await pool.query(
      'SELECT * FROM orders WHERE id = $1 AND user_id = $2',
      [orderId, req.user.id]
    );

    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }

    const currentOrder = checkRes.rows[0];
    if (String(currentOrder.status).toLowerCase() !== 'unpaid') {
      return res.json(currentOrder);
    }

    const updateRes = await pool.query(
      `UPDATE orders
       SET status = 'pending'
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [orderId, req.user.id]
    );

    return res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Error POST /api/orders/:id/pay:', err.message);
    return res.status(500).json({ error: 'Gagal memverifikasi pembayaran.' });
  }
});

// 3. GET /api/orders/my-orders - Riwayat pesanan pembeli (termasuk yang menunggu pembayaran)
router.get('/my-orders', resolveUser, async (req, res) => {
  await ensureOrdersSchema();
  try {
    const ordersRes = await pool.query(
      `SELECT *
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    const enriched = await attachOrderItems(ordersRes.rows);
    return res.json(enriched);
  } catch (err) {
    console.error('Error GET /api/orders/my-orders:', err.message);
    return res.status(500).json({ error: 'Gagal memuat riwayat pesanan.' });
  }
});

// 4. GET /api/orders - Daftar pesanan masuk untuk Panel Admin (hanya yang sudah dibayar)
router.get(['/', '/all', '/admin', '/bumdes'], resolveUser, async (req, res) => {
  await ensureOrdersSchema();
  if (req.user.role !== 'admin' && req.user.role !== 'admin_master') {
    return res.status(403).json({ error: 'Hanya pengelola BUMDes yang dapat mengakses pesanan masuk.' });
  }

  try {
    const ordersRes = await pool.query(
      `SELECT o.*,
              u.name AS customer_name,
              u.email AS customer_email,
              COALESCE(NULLIF(o.recipient_phone, ''), u.phone) AS customer_phone
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       WHERE LOWER(COALESCE(o.status, '')) <> 'unpaid'
       ORDER BY o.created_at DESC`
    );

    const enriched = await attachOrderItems(ordersRes.rows);
    return res.json(enriched);
  } catch (err) {
    console.error('Error GET /api/orders:', err.message);
    return res.status(500).json({ error: 'Gagal memuat daftar pesanan masuk.' });
  }
});

// 5. PUT & PATCH /api/orders/:id/status - Admin memproses & mengubah status pesanan
router.put(['/:id/status', '/:id'], resolveUser, updateOrderStatusHandler);
router.patch(['/:id/status', '/:id'], resolveUser, updateOrderStatusHandler);

async function updateOrderStatusHandler(req, res) {
  await ensureOrdersSchema();
  if (req.user.role !== 'admin' && req.user.role !== 'admin_master') {
    return res.status(403).json({ error: 'Tidak memiliki izin mengubah status pesanan.' });
  }

  const orderId = Number(req.params.id);
  const nextStatus = String(req.body.status || '').trim().toLowerCase();
  const allowedStatuses = ['unpaid', 'pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled'];

  if (!allowedStatuses.includes(nextStatus)) {
    return res.status(400).json({ error: 'Status pesanan tidak valid.' });
  }

  try {
    const updateRes = await pool.query(
      `UPDATE orders
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [nextStatus, orderId]
    );

    if (updateRes.rows.length === 0) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }

    return res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Error update status order:', err.message);
    return res.status(500).json({ error: `Gagal memperbarui status pesanan: ${err.message}` });
  }
}

module.exports = router;