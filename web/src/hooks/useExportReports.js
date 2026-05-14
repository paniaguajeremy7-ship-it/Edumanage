import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

export const useExportReports = () => {
  const exportToPDF = (reportType, data, filters) => {
    const doc = new jsPDF();
    const date = new Date().toLocaleDateString();
    
    doc.setFontSize(20);
    doc.setTextColor(0, 31, 63); // Navy
    doc.text('EduManage School System', 14, 22);
    
    doc.setFontSize(14);
    doc.setTextColor(0, 116, 217); // Sky Blue
    doc.text(`Reporte de ${reportType === 'inscriptions' ? 'Inscripciones' : 'Finanzas'}`, 14, 32);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Fecha de generación: ${date}`, 14, 40);
    
    let yPos = 50;
    
    if (reportType === 'inscriptions') {
      data.forEach((item, index) => {
        const text = `${index + 1}. Estudiante: ${item.expand?.estudiante_id?.nombre || 'N/A'} - Estado: ${item.estado}`;
        doc.text(text, 14, yPos);
        yPos += 10;
        if (yPos > 280) {
          doc.addPage();
          yPos = 20;
        }
      });
    } else {
      data.forEach((item, index) => {
        const text = `${index + 1}. Concepto: ${item.concepto} - Monto: $${item.monto} - Estado: ${item.estado}`;
        doc.text(text, 14, yPos);
        yPos += 10;
        if (yPos > 280) {
          doc.addPage();
          yPos = 20;
        }
      });
    }
    
    doc.save(`edumanage_${reportType}_${date}.pdf`);
  };

  const exportToExcel = (reportType, data, filters) => {
    const date = new Date().toLocaleDateString();
    let formattedData = [];
    
    if (reportType === 'inscriptions') {
      formattedData = data.map(item => ({
        Estudiante: `${item.expand?.estudiante_id?.nombre || ''} ${item.expand?.estudiante_id?.apellido || ''}`,
        Grado: item.expand?.seccion_id?.expand?.grado_id?.nombre || 'N/A',
        Seccion: item.expand?.seccion_id?.nombre || 'N/A',
        Estado: item.estado,
        Fecha: new Date(item.fecha_inscripcion).toLocaleDateString()
      }));
    } else {
      formattedData = data.map(item => ({
        Concepto: item.concepto,
        Monto: item.monto,
        Estado: item.estado,
        Fecha: item.fecha_pago ? new Date(item.fecha_pago).toLocaleDateString() : 'Pendiente'
      }));
    }
    
    const ws = XLSX.utils.json_to_sheet(formattedData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
    XLSX.writeFile(wb, `edumanage_${reportType}_${date}.xlsx`);
  };

  return { exportToPDF, exportToExcel };
};