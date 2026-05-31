const router = require('express').Router();
const pool   = require('../config/db');
const auth   = require('../middlewares/auth');
const roles  = require('../middlewares/roles');

// ── GET /api/categorias ──────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM categorias WHERE activo = TRUE ORDER BY nombre`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── POST /api/categorias ─────────────────────────────────
router.post('/', auth, roles(1), async (req, res) => {
  const { nombre, descripcion, icono } = req.body;
  if (!nombre) {
    return res.status(400).json({ mensaje: 'El nombre es obligatorio' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO categorias (nombre, descripcion, icono)
       VALUES ($1, $2, $3) RETURNING *`,
      [nombre, descripcion || null, icono || '📦']
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── PUT /api/categorias/:id ──────────────────────────────
router.put('/:id', auth, roles(1), async (req, res) => {
  const { nombre, descripcion, icono } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE categorias SET nombre=$1, descripcion=$2, icono=$3
       WHERE id=$4 RETURNING *`,
      [nombre, descripcion, icono, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── DELETE /api/categorias/:id ───────────────────────────
router.delete('/:id', auth, roles(1), async (req, res) => {
  try {
    await pool.query(
      'UPDATE categorias SET activo = FALSE WHERE id = $1',
      [req.params.id]
    );
    res.json({ mensaje: 'Categoría eliminada' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

module.exports = router;