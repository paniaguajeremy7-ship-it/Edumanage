import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import pb from '@/lib/pocketbaseClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DollarSign, TrendingDown, Users, GraduationCap, Building2, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import ReportExportModal from '@/components/ReportExportModal.jsx';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ totalRevenue: 0, delinquencyRate: 0, enrolledStudents: 0, availableSlots: 0 });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const trans = await pb.collection('transacciones').getFullList({ $autoCancel: false });
        const totalRevenue = trans.filter(t => t.estado === 'pagado').reduce((sum, t) => sum + (t.monto || 0), 0);
        const pendingCount = trans.filter(t => t.estado === 'pendiente').length;
        const delinquencyRate = trans.length > 0 ? (pendingCount / trans.length) * 100 : 0;

        const inscripciones = await pb.collection('inscripciones').getFullList({ filter: 'estado="activo"', $autoCancel: false });
        const secciones = await pb.collection('secciones').getFullList({ $autoCancel: false });
        const availableSlots = secciones.reduce((sum, s) => sum + Math.max(0, (s.cupo_maximo || 0) - (s.cupo_actual || 0)), 0);

        setStats({ totalRevenue, delinquencyRate: delinquencyRate.toFixed(1), enrolledStudents: inscripciones.length, availableSlots });
        setTransactions(trans.slice(0, 5)); // Just recent 5 for display
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const kpis = [
    { title: 'Ingresos Totales', value: `$${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, desc: 'Transacciones pagadas', color: 'text-success', bg: 'bg-success/10' },
    { title: 'Morosidad', value: `${stats.delinquencyRate}%`, icon: TrendingDown, desc: 'Pagos pendientes', color: 'text-destructive', bg: 'bg-destructive/10' },
    { title: 'Estudiantes', value: stats.enrolledStudents, icon: Users, desc: 'Inscripciones activas', color: 'text-primary', bg: 'bg-primary/10' },
    { title: 'Cupos Disponibles', value: stats.availableSlots, icon: GraduationCap, desc: 'En todas las secciones', color: 'text-secondary', bg: 'bg-secondary/10' }
  ];

  const getStatusBadge = (status) => {
    const variants = { pagado: 'bg-success hover:bg-success/80', pendiente: 'bg-warning hover:bg-warning/80', fallido: 'bg-destructive hover:bg-destructive/80' };
    const labels = { pagado: 'Pagado', pendiente: 'Pendiente', fallido: 'Fallido' };
    return <Badge className={variants[status] || 'bg-secondary'}>{labels[status] || status}</Badge>;
  };

  return (
    <>
      <Helmet><title>Panel de Control - EduManage</title></Helmet>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="main-content">
        <div className="page-header flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="page-title">Panel de Control</h1>
            <p className="page-description">Resumen de operaciones escolares y métricas clave</p>
          </div>
          <ReportExportModal data={transactions} reportType="finanzas" />
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {loading ? (
            [1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)
          ) : (
            kpis.map((kpi, i) => {
              const Icon = kpi.icon;
              return (
                <Card key={i} className="kpi-card">
                  <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.title}</CardTitle>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${kpi.bg}`}>
                      <Icon className={`w-5 h-5 ${kpi.color}`} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-foreground">{kpi.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{kpi.desc}</p>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Transacciones Recientes</CardTitle>
              <CardDescription>Últimas actividades de pago</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transactions.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium capitalize">{t.concepto}</p>
                        <p className="text-sm text-muted-foreground">${t.monto}</p>
                      </div>
                    </div>
                    {getStatusBadge(t.estado)}
                  </div>
                ))}
                {transactions.length === 0 && !loading && (
                  <p className="text-center text-muted-foreground py-4">No hay transacciones recientes</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Acciones Rápidas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to="/admin/centros" className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors border border-transparent hover:border-border">
                <Building2 className="w-5 h-5 text-primary" />
                <span className="font-medium">Gestionar Centros</span>
              </Link>
              <Link to="/admin/periodos" className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors border border-transparent hover:border-border">
                <Calendar className="w-5 h-5 text-secondary" />
                <span className="font-medium">Períodos Académicos</span>
              </Link>
              <Link to="/admin/grados" className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors border border-transparent hover:border-border">
                <GraduationCap className="w-5 h-5 text-success" />
                <span className="font-medium">Grados y Secciones</span>
              </Link>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </>
  );
};

export default AdminDashboard;