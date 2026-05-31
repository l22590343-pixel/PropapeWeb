export default function Footer() {
  return (
    <footer style={{ textAlign: 'center', padding: '1rem', color: '#aaa', fontSize: '0.85rem', borderTop: '1px solid #eee' }}>
      © {new Date().getFullYear()} PropapeWeb — Todos los derechos reservados
    </footer>
  );
}