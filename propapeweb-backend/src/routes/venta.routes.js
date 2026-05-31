const router = require('express').Router();
const pool   = require('../config/db');
const auth   = require('../middlewares/auth');
const roles  = require('../middlewares/roles');

// ── GET /api/ventas ──────────────────────────────────────
router.get('/', auth, roles(1, 2), async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM vista_ventas ORDER BY fecha DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── GET /api/ventas/:id ──────────────────────────────────
router.get('/:id', auth, async (req, res) => {
  try {
    const venta = await pool.query(
      `SELECT * FROM vista_ventas WHERE id = $1`,
      [req.params.id]
    );
    if (venta.rows.length === 0) {
      return res.status(404).json({ mensaje: 'Venta no encontrada' });
    }

    const detalles = await pool.query(
      `SELECT vd.*, p.nombre FROM venta_detalles vd
       JOIN productos p ON p.id = vd.producto_id
       WHERE vd.venta_id = $1`,
      [req.params.id]
    );

    res.json({ ...venta.rows[0], detalles: detalles.rows });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── POST /api/ventas ─────────────────────────────────────
// Crea una venta con sus detalles (los triggers hacen el resto)
router.post('/', auth, async (req, res) => {
  const { items, notas } = req.body;
  // items = [{ producto_id, cantidad, precio_unitario }]

  if (!items || items.length === 0) {
    return res.status(400).json({ mensaje: 'El carrito está vacío' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Crear cabecera de venta
    const { rows: [venta] } = await client.query(
      `INSERT INTO ventas (cliente_id, empleado_id, notas)
       VALUES ($1, $2, $3) RETURNING id`,
      [
        req.user.rol_id === 3 ? req.user.id : null,
        req.user.rol_id === 2 ? req.user.id : null,
        notas || null,
      ]
    );

    // Insertar detalles (el trigger descuenta stock automáticamente)
    for (const item of items) {
      const subtotal = item.cantidad * item.precio_unitario;
      await client.query(
        `INSERT INTO venta_detalles (venta_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES ($1, $2, $3, $4, $5)`,
        [venta.id, item.producto_id, item.cantidad, item.precio_unitario, subtotal]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ mensaje: 'Venta registrada', venta_id: venta.id });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ mensaje: err.message });
  } finally {
    client.release();
  }
});

// ── PATCH /api/ventas/:id/cancelar ──────────────────────
router.patch('/:id/cancelar', auth, roles(1, 2), async (req, res) => {
  try {
    // El trigger restaura el stock automáticamente
    await pool.query(
      `UPDATE ventas SET estado = 'cancelada' WHERE id = $1`,
      [req.params.id]
    );
    res.json({ mensaje: 'Venta cancelada y stock restaurado' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

module.exports = router;