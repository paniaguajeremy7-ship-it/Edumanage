import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Award, Building2, Users, DollarSign, CreditCard, GraduationCap } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const ParentDashboard = () => {
  const { currentUser } = useAuth();
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const parentRecords = await pb.collection('padres').getFullList({ filter: `auth_user_id="${currentUser.id}"`, $autoCancel: false });
        if (parentRecords.length === 0) return setLoading(false);

        const students = await pb.collection('estudiantes').getFullList({ filter: `padre_id="${parentRecords[0].id}"`, $autoCancel: false });
        setStudents(students);
        if (students.length === 0) return setLoading(false);

        const enrollmentsList = await pb.collection('inscripciones').getFullList({
          filter: students.map(s => `estudiante_id="${s.id}"`).join(' || '),
          expand: 'detail',
          sort: '-fecha_inscripcion',
          $autoCancel: false
        });
        setEnrollments(enrollmentsList);

        if (enrollmentsList.length > 0) {
          const transactionsList = await pb.collection('transacciones').getFullList({
            filter: enrollmentsList.map(e => `inscripcion_id="${e.id}"`).join(' || '),
            sort: '-created_at',
            $autoCancel: false
          });
          setTransactions(transactionsList);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    if (currentUser) fetchData();
  }, [currentUser]);

  const handlePayment = async (transaction) => {
    try {
      const response = await fetch(`${API_BASE_URL}/stripe/create-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inscripcionId: transaction.inscripcion_id,
          monto: transaction.monto,
          concepto: transaction.concepto,
          successUrl: window.location.origin + '/padres/dashboard?payment=success',
          cancelUrl: window.location.origin + '/padres/dashboard?payment=cancelled'
        })
      });
      if (!response.ok) throw new Error('Payment failed');
      const data = await response.json();
      window.open(data.url, '_blank');
    } catch (error) {
      console.error('Payment error:', error);
    }
  };

  const getStatusBadge = (status) => {
    const variants = { pagado: 'bg-success', pendiente: 'bg-warning', fallido: 'bg-destructive', activo: 'bg-primary', aprobado: 'bg-success', rechazado: 'bg-destructive' };
    const labels = { pagado: 'Pagado', pendiente: 'Pendiente', fallido: 'Fallido', activo: 'Activo', aprobado: 'Aprobado', rechazado: 'Rechazado' };
    return <Badge className={variants[status] || 'bg-secondary'}>{labels[status] || status}</Badge>;
  };

  const pendingPayments = transactions.filter(t => t.estado === 'pendiente');

  return (
    <>
      <Helmet><title>Panel de Padres - EduManage</title></Helmet>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="main-content">
        <div className="page-header">
          <h1 className="page-title">Panel de Control para Padres</h1>
          <p className="page-description">Vea las inscripciones de sus hijos y gestione pagos</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="kpi-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Estudiantes Inscritos</CardTitle>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-primary" />
              </div>
            </CardHeader>
            <CardContent><div className="text-3xl font-bold">{students.length}</div></CardContent>
          </Card>
          <Card className="kpi-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pagos Pendientes</CardTitle>
              <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-warning" />
              </div>
            </CardHeader>
            <CardContent><div className="text-3xl font-bold">{pendingPayments.length}</div></CardContent>
          </Card>
          <Card className="kpi-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Inscripciones</CardTitle>
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-secondary" />
              </div>
            </CardHeader>
            <CardContent><div className="text-3xl font-bold">{enrollments.length}</div></CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Pagos Pendientes</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-32" /> : pendingPayments.length > 0 ? (
                <div className="space-y-4">
                  {pendingPayments.map(t => (
                    <div key={t.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
                      <div>
                        <p className="font-medium capitalize">{t.concepto}</p>
                        <p className="text-sm text-muted-foreground">${t.monto.toFixed(2)}</p>
                      </div>
                      <Button size="sm" onClick={() => handlePayment(t)} className="bg-primary hover:bg-primary hover:opacity-90 gap-2">
                        <CreditCard className="w-4 h-4" /> Pagar Ahora
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No hay pagos pendientes</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mis Inscripciones</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-32" /> : enrollments.length > 0 ? (
                <div className="space-y-4">
                  {enrollments.map(e => (
                    <div key={e.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                          <Users className="w-5 h-5 text-secondary" />
                        </div>
                        <div>
                          <p className="font-medium">{e.expand?.estudiante_id?.nombre}</p>
                          <p className="text-sm text-muted-foreground">
                            {e.expand?.seccion_id?.expand?.grado_id?.nombre || 'Curso'} - Seccion {e.expand?.seccion_id?.nombre || '-'}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            {e.expand?.sucursal?.nombre || e.expand?.seccion_id?.sucursales?.nombre || 'Escuela no asignada'}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Award className="h-3 w-3" />
                            {e.expand?.beca_id ? `${e.expand.beca_id.nombre} (${e.expand.beca_id.porcentaje_descuento}%)` : 'Sin beca'}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(e.estado)}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No se encontraron inscripciones</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </>
  );
};

export default ParentDashboard;
