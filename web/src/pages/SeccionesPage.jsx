import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const SeccionesPage = () => {
  return (
    <>
      <Helmet>
        <title>Secciones - EduManage</title>
        <meta name="description" content="Gestionar secciones y aulas" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Secciones</h1>
          <p className="page-description">Gestionar secciones y control de cupos</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Secciones</CardTitle>
            <CardDescription>Interfaz de administración para las secciones</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default SeccionesPage;