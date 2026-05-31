const router = require('express').Router();
const pool   = require('../config/db');
const bcrypt = require('bcrypt');
const auth   = require('../middlewares/auth');
const roles  = require('../middlewares/roles');

// ── GET /api/usuarios ────────────────────────────────────
router.get('/', auth, roles(1), async (req, res) => {
  const { rol_id } = req.query;
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.nombre, u.apellidos, u.correo, u.telefono,
              u.activo, u.created_at, r.nombre AS rol_nombre, u.rol_id
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE ($1::int IS NULL OR u.rol_id = $1)
       ORDER BY u.created_at DESC`,
      [rol_id || null]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── POST /api/usuarios ───────────────────────────────────
// Admin crea empleados
router.post('/', auth, roles(1), async (req, res) => {
  const { nombre, apellidos, correo, password, telefono, rol_id } = req.body;

  if (!nombre || !correo || !password || !rol_id) {
    return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
  }

  try {
    const existe = await pool.query(
      'SELECT id FROM usuarios WHERE correo = $1', [correo]
    );
    if (existe.rows.length > 0) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, apellidos, correo, password_hash, telefono, rol_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, nombre, correo, rol_id, activo`,
      [nombre, apellidos || null, correo, hash, telefono || null, rol_id]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── PUT /api/usuarios/:id ────────────────────────────────
router.put('/:id', auth, roles(1), async (req, res) => {
  const { nombre, apellidos, telefono, direccion, rol_id } = req.body;
  try {
    const { rows } = await pool.query(
      `UPDATE usuarios
       SET nombre=$1, apellidos=$2, telefono=$3, direccion=$4, rol_id=$5
       WHERE id=$6
       RETURNING id, nombre, apellidos, correo, telefono, rol_id, activo`,
      [nombre, apellidos, telefono, direccion, rol_id, req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── PATCH /api/usuarios/:id/toggle-activo ────────────────
router.patch('/:id/toggle-activo', auth, roles(1), async (req, res) => {
  try {
    const { rows } = await pool.query(
      `UPDATE usuarios SET activo = NOT activo
       WHERE id = $1
       RETURNING id, nombre, activo`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── GET /api/usuarios/:id/permisos ───────────────────────
router.get('/:id/permisos', auth, roles(1), async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.* FROM permisos p
       JOIN empleado_permisos ep ON ep.permiso_id = p.id
       WHERE ep.empleado_id = $1`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── POST /api/usuarios/:id/permisos ─────────────────────
router.post('/:id/permisos', auth, roles(1), async (req, res) => {
  const { permisos } = req.body; // array de permiso_id
  const empleadoId = req.params.id;

  try {
    // Borrar permisos actuales y reasignar
    await pool.query(
      'DELETE FROM empleado_permisos WHERE empleado_id = $1',
      [empleadoId]
    );

    for (const permisoId of permisos) {
      await pool.query(
        'INSERT INTO empleado_permisos (empleado_id, permiso_id) VALUES ($1, $2)',
        [empleadoId, permisoId]
      );
    }

    res.json({ mensaje: 'Permisos actualizados correctamente' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

module.exports = router;