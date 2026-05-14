import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const BecasPage = () => {
  return (
    <>
      <Helmet>
        <title>Becas - EduManage</title>
        <meta name="description" content="Gestionar becas" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Becas</h1>
          <p className="page-description">Gestión de becas y descuentos</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Becas</CardTitle>
            <CardDescription>Interfaz de administración para becas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default BecasPage;