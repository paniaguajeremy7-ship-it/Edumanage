import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const TransaccionesPage = () => {
  return (
    <>
      <Helmet>
        <title>Transacciones - EduManage</title>
        <meta name="description" content="Gestionar transacciones y pagos" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Transacciones</h1>
          <p className="page-description">Historial de transacciones con integración de Stripe</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Transacciones</CardTitle>
            <CardDescription>Gestión de las transacciones de pago</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default TransaccionesPage;