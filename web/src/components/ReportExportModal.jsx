import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { FileDown, FileText, FileSpreadsheet } from 'lucide-react';
import { useExportReports } from '@/hooks/useExportReports';

const ReportExportModal = ({ data, reportType = 'inscriptions' }) => {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState({ estado: 'all' });
  const { exportToPDF, exportToExcel } = useExportReports();

  const handleExportPDF = () => {
    exportToPDF(reportType, data, filters);
    setOpen(false);
  };

  const handleExportExcel = () => {
    exportToExcel(reportType, data, filters);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-primary text-primary hover:bg-primary/10">
          <FileDown className="w-4 h-4" />
          Exportar Reporte
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Exportar Reporte</DialogTitle>
          <DialogDescription>
            Seleccione los filtros y el formato de exportación.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Estado</Label>
            <Select value={filters.estado} onValueChange={(v) => setFilters({...filters, estado: v})}>
              <SelectTrigger>
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendiente">Pendiente</SelectItem>
                <SelectItem value="pagado">Pagado / Aprobado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-end">
          <Button onClick={handleExportPDF} className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary hover:opacity-90">
            <FileText className="w-4 h-4" />
            Exportar a PDF
          </Button>
          <Button onClick={handleExportExcel} className="gap-2 bg-primary text-primary-foreground hover:bg-primary hover:opacity-90">
            <FileSpreadsheet className="w-4 h-4" />
            Exportar a Excel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReportExportModal;