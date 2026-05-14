import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const PlanesPage = () => {
  return (
    <>
      <Helmet>
        <title>Planes de Pago - EduManage</title>
        <meta name="description" content="Gestionar planes de pago" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Planes de Pago</h1>
          <p className="page-description">Gestión de planes de cuotas</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Planes de Pago</CardTitle>
            <CardDescription>Interfaz de administración para los planes de pago</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default PlanesPage;