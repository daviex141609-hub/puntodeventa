import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Venta, DetalleVenta, POSConfig } from '../types';
import { save, message } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
import { openPath } from '@tauri-apps/plugin-opener';

export const generarBoletaPDF = async (venta: Venta, detalles: DetalleVenta[], config: POSConfig) => {
  try {
    const doc = new jsPDF({
      unit: 'mm',
      format: [80, 150] 
    });

    const margin = 5;
    let y = 8;

    // Header
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(config.nombreNegocio?.toUpperCase() || 'ANTIGRAVITY POS', 40, y, { align: 'center' });
    
    y += 5;
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(`Fecha: ${new Date(venta.fecha).toLocaleString()}`, margin, y);
    
    y += 3;
    doc.text(`Ticket: ${venta.id.substring(0, 8)}`, margin, y);
    
    y += 4;
    doc.line(margin, y, 75, y);
    
    y += 3;
    const tableData = detalles.map(d => [
      d.nombre || 'Producto',
      d.cantidad.toString(),
      `${config.simbolo}${Number(d.precio_unitario).toFixed(2)}`,
      `${config.simbolo}${(d.cantidad * d.precio_unitario).toFixed(2)}`
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'plain',
      styles: { fontSize: 6, cellPadding: 0.5 },
      headStyles: { fontStyle: 'bold' },
      head: [['Item', 'Cant', 'Prec', 'Total']],
      body: tableData,
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 8, halign: 'center' },
        2: { cellWidth: 12, halign: 'right' },
        3: { cellWidth: 15, halign: 'right' },
      }
    });

    y = (doc as any).lastAutoTable.finalY + 4;

    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    const taxAmount = Number(venta.total) - (Number(venta.total) / (1 + config.impuestoValor / 100));
    
    doc.text(`Subtotal:`, 45, y);
    doc.text(`${config.simbolo}${(Number(venta.total) - taxAmount).toFixed(2)}`, 75, y, { align: 'right' });
    
    y += 3;
    doc.text(`${config.impuestoNombre} (${config.impuestoValor}%):`, 45, y);
    doc.text(`${config.simbolo}${taxAmount.toFixed(2)}`, 75, y, { align: 'right' });
    
    y += 5;
    doc.setFontSize(10);
    doc.text(`TOTAL:`, 45, y);
    doc.text(`${config.simbolo}${Number(venta.total).toFixed(2)}`, 75, y, { align: 'right' });

    y += 8;
    doc.setFontSize(7);
    doc.setFont('helvetica', 'italic');
    doc.text('¡Gracias por su preferencia!', 40, y, { align: 'center' });

    const isTauri = '__TAURI_INTERNALS__' in window;

    if (isTauri) {
      // 1. Obtener datos como Blob para asegurar compatibilidad
      const blob = doc.output('blob');
      const arrayBuffer = await blob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // 2. Preguntar donde guardar
      const filePath = await save({
        filters: [{
          name: 'PDF',
          extensions: ['pdf']
        }],
        defaultPath: `boleta_${venta.id.substring(0, 8)}.pdf`
      });

      if (filePath) {
        try {
          // 3. Escribir el archivo usando la API nativa
          await writeFile(filePath, uint8Array);
          
          // 4. Abrir automáticamente
          await openPath(filePath);
          return true;
        } catch (writeErr: any) {
          console.error("Error al escribir el archivo:", writeErr);
          await message(`Error al guardar PDF: ${writeErr.message || writeErr}`, { title: 'Error', kind: 'error' });
        }
      }
      return false;
    } else {
      // Uso web/GitHub Pages
      doc.save(`boleta_${venta.id.substring(0, 8)}.pdf`);
      return true;
    }
  } catch (error: any) {
    console.error("Error general PDF:", error);
    const isTauri = '__TAURI_INTERNALS__' in window;
    if (isTauri) {
      await message(`Error crítico: ${error.message || error}`, { title: 'Error', kind: 'error' });
    } else {
      alert(`Error crítico: ${error.message || error}`);
    }
    return false;
  }
};
