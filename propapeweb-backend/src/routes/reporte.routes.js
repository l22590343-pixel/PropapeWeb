const router = require('express').Router();
const pool   = require('../config/db');
const auth   = require('../middlewares/auth');
const roles  = require('../middlewares/roles');

// ── GET /api/reportes/dashboard ──────────────────────────
router.get('/dashboard', auth, roles(1, 2), async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT * FROM vista_dashboard`);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── GET /api/reportes/ventas-por-mes ────────────────────
router.get('/ventas-por-mes', auth, roles(1), async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT * FROM vista_ventas_por_mes`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── GET /api/reportes/top-clientes ──────────────────────
router.get('/top-clientes', auth, roles(1), async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT * FROM vista_top_clientes`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

module.exports = router;