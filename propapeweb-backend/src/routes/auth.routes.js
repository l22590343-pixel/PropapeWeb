const router = require('express').Router();
const pool   = require('../config/db');
const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const auth   = require('../middlewares/auth');

// ── POST /api/auth/register ──────────────────────────────
router.post('/register', async (req, res) => {
  const { nombre, apellidos, correo, password, telefono } = req.body;

  if (!nombre || !correo || !password) {
    return res.status(400).json({ mensaje: 'Nombre, correo y contraseña son obligatorios' });
  }

  try {
    // Verificar correo duplicado
    const existe = await pool.query(
      'SELECT id FROM usuarios WHERE correo = $1', [correo]
    );
    if (existe.rows.length > 0) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    const hash = await bcrypt.hash(password, 10);

    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, apellidos, correo, password_hash, telefono, rol_id)
       VALUES ($1, $2, $3, $4, $5, 3) RETURNING id, nombre, correo, rol_id`,
      [nombre, apellidos || null, correo, hash, telefono || null]
    );

    res.status(201).json({ mensaje: 'Usuario registrado', user: rows[0] });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── POST /api/auth/login ─────────────────────────────────
router.post('/login', async (req, res) => {
  const { correo, password } = req.body;

  if (!correo || !password) {
    return res.status(400).json({ mensaje: 'Correo y contraseña requeridos' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT u.*, r.nombre AS rol_nombre
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.correo = $1 AND u.activo = TRUE`,
      [correo]
    );

    if (rows.length === 0) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    }

    const usuario = rows[0];
    const coincide = await bcrypt.compare(password, usuario.password_hash);

    if (!coincide) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    }

    const token = jwt.sign(
      { id: usuario.id, rol_id: usuario.rol_id, nombre: usuario.nombre, correo: usuario.correo },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    const { password_hash, ...userSinPassword } = usuario;

    res.json({ token, user: userSinPassword });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

// ── GET /api/auth/me ─────────────────────────────────────
router.get('/me', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.nombre, u.apellidos, u.correo, u.telefono, u.direccion,
              u.rol_id, u.activo, r.nombre AS rol_nombre
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error del servidor', error: err.message });
  }
});

module.exports = router;