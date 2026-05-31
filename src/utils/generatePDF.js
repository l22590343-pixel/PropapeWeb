// Instala: npm install jspdf
import jsPDF from 'jspdf';

export const generarTicketPDF = (venta) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('PropapeWeb - Ticket de Venta', 20, 20);

  doc.setFontSize(12);
  doc.text(`Venta #${venta.id}`, 20, 35);
  doc.text(`Cliente: ${venta.cliente_nombre}`, 20, 45);
  doc.text(`Fecha: ${new Date(venta.fecha).toLocaleString('es-MX')}`, 20, 55);

  let y = 70;
  doc.text('Producto', 20, y);
  doc.text('Cant.', 110, y);
  doc.text('Precio', 140, y);
  doc.text('Subtotal', 170, y);
  y += 8;

  venta.detalles.forEach((d) => {
    doc.text(d.nombre.substring(0, 30), 20, y);
    doc.text(String(d.cantidad), 110, y);
    doc.text(`$${d.precio_unitario}`, 140, y);
    doc.text(`$${d.subtotal}`, 170, y);
    y += 8;
  });

  y += 5;
  doc.setFontSize(14);
  doc.text(`TOTAL: $${venta.total}`, 140, y);

  doc.save(`ticket-venta-${venta.id}.pdf`);
};