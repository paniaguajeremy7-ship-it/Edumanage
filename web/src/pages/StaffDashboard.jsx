import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import pb from '@/lib/pocketbaseClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Users, DollarSign, FileCheck } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import ReportExportModal from '@/components/ReportExportModal.jsx';

const StaffDashboard = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [stats, setStats] = useState({ totalEnrollments: 0, pendingPayments: 0, paidTransactions: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const enrollmentsList = await pb.collection('inscripciones').getList(1, 10, {
          sort: '-fecha_inscripcion', expand: 'estudiante_id,seccion_id,seccion_id.grado_id', $autoCancel: false
        });
        setEnrollments(enrollmentsList.items);

        const allEnrollments = await pb.collection('inscripciones').getFullList({ $autoCancel: false });
        const transactions = await pb.collection('transacciones').getFullList({ $autoCancel: false });
        
        setStats({
          totalEnrollments: allEnrollments.length,
          pendingPayments: transactions.filter(t => t.estado === 'pendiente').length,
          paidTransactions: transactions.filter(t => t.estado === 'pagado').length
        });
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getStatusBadge = (status) => {
    const variants = { activo: 'bg-success', pendiente: 'bg-warning', inactivo: 'bg-secondary', aprobado: 'bg-success', rechazado: 'bg-destructive' };
    const labels = { activo: 'Activo', pendiente: 'Pendiente', inactivo: 'Inactivo', aprobado: 'Aprobado', rechazado: 'Rechazado' };
    return <Badge className={variants[status] || 'bg-secondary'}>{labels[status] || status}</Badge>;
  };

  return (
    <>
      <Helmet><title>Panel de Personal - EduManage</title></Helmet>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="main-content">
        <div className="page-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="page-title">Panel de Control del Personal</h1>
            <p className="page-description">Gestionar inscripciones y hacer seguimiento de pagos</p>
          </div>
          <ReportExportModal data={enrollments} reportType="inscriptions" />
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {loading ? (
            [1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)
          ) : (
            <>
              <Card className="kpi-card">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Inscripciones Totales</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <FileCheck className="w-5 h-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{stats.totalEnrollments}</div></CardContent>
              </Card>
              <Card className="kpi-card">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Pagos Pendientes</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-warning" />
                  </div>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{stats.pendingPayments}</div></CardContent>
              </Card>
              <Card className="kpi-card">
                <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Transacciones Pagadas</CardTitle>
                  <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-success" />
                  </div>
                </CardHeader>
                <CardContent><div className="text-3xl font-bold">{stats.paidTransactions}</div></CardContent>
              </Card>
            </>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Inscripciones Recientes</CardTitle>
            <CardDescription>Últimas inscripciones de estudiantes</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : enrollments.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Estudiante</TableHead>
                      <TableHead>Grado</TableHead>
                      <TableHead>Sección</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {enrollments.map(e => (
                      <TableRow key={e.id}>
                        <TableCell className="font-medium">{e.expand?.estudiante_id?.nombre} {e.expand?.estudiante_id?.apellido}</TableCell>
                        <TableCell>{e.expand?.seccion_id?.expand?.grado_id?.nombre}</TableCell>
                        <TableCell>{e.expand?.seccion_id?.nombre}</TableCell>
                        <TableCell>{getStatusBadge(e.estado)}</TableCell>
                        <TableCell>{new Date(e.fecha_inscripcion).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No se encontraron inscripciones</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </>
  );
};

export default StaffDashboard;