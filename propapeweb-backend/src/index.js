const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const app = express();

// ── Middlewares globales ─────────────────────────────────
// Permite localhost (PC) y la IP de tu PC en la red local
app.use(cors({ 
  origin: [
    'http://localhost:5173',   // desde tu navegador en PC
    'http://192.168.0.7:5173'  // desde celular u otra PC en la misma red
  ] 
}));
app.use(express.json());

// ── Rutas ────────────────────────────────────────────────
app.use('/api/auth',       require('./routes/auth.routes'));
app.use('/api/usuarios',   require('./routes/usuario.routes'));
app.use('/api/productos',  require('./routes/producto.routes'));
app.use('/api/categorias', require('./routes/categoria.routes'));
app.use('/api/ventas',     require('./routes/venta.routes'));
app.use('/api/reportes',   require('./routes/reporte.routes'));

// ── Ruta de prueba ───────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ mensaje: '✅ PropapeWeb API funcionando' });
});

// ── Iniciar servidor ─────────────────────────────────────
const PORT = process.env.PORT || 4000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}/`);
  console.log(`🔹 Accesible en red: http://192.168.0.7:${PORT}/`);
});