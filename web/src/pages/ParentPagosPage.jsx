import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const ParentPagosPage = () => {
  return (
    <>
      <Helmet>
        <title>Pagos Pendientes - EduManage</title>
        <meta name="description" content="Ver pagos pendientes" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Pagos Pendientes</h1>
          <p className="page-description">Gestione sus pagos pendientes</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Pagos Pendientes</CardTitle>
            <CardDescription>Obligaciones de pago pendientes</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Gestión de pagos próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default ParentPagosPage;