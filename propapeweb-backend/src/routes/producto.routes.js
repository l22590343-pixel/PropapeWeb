const router = require('express').Router();
const pool   = require('../config/db');
const auth   = require('../middlewares/auth');
const roles  = require('../middlewares/roles');

// ── GET /api/productos ───────────────────────────────────
// Público: cualquiera puede ver el catálogo
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM vista_productos ORDER BY nombre`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── GET /api/productos/:id ───────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM vista_productos WHERE id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── POST /api/productos ──────────────────────────────────
// Solo admin (1) y empleado (2)
router.post('/', auth, roles(1, 2), async (req, res) => {
  const { nombre, descripcion, precio, stock, stock_min, categoria_id, imagen_url } = req.body;

  if (!nombre || precio === undefined || stock === undefined) {
    return res.status(400).json({ mensaje: 'Nombre, precio y stock son obligatorios' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO productos (nombre, descripcion, precio, stock, stock_min, categoria_id, imagen_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [nombre, descripcion || null, precio, stock, stock_min || 5, categoria_id || null, imagen_url || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── PUT /api/productos/:id ───────────────────────────────
router.put('/:id', auth, roles(1, 2), async (req, res) => {
  const { nombre, descripcion, precio, stock, stock_min, categoria_id, imagen_url, activo } = req.body;

  try {
    const { rows } = await pool.query(
      `UPDATE productos
       SET nombre=$1, descripcion=$2, precio=$3, stock=$4,
           stock_min=$5, categoria_id=$6, imagen_url=$7, activo=$8
       WHERE id=$9
       RETURNING *`,
      [nombre, descripcion, precio, stock, stock_min, categoria_id, imagen_url, activo ?? true, req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── DELETE /api/productos/:id ────────────────────────────
// Solo admin
router.delete('/:id', auth, roles(1), async (req, res) => {
  try {
    // Borrado lógico (activo = false)
    await pool.query(
      'UPDATE productos SET activo = FALSE WHERE id = $1',
      [req.params.id]
    );
    res.json({ mensaje: 'Producto eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

module.exports = router;