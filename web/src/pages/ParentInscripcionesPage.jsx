import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const ParentInscripcionesPage = () => {
  return (
    <>
      <Helmet>
        <title>Mis Inscripciones - EduManage</title>
        <meta name="description" content="Ver sus inscripciones" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Mis Inscripciones</h1>
          <p className="page-description">Vea las inscripciones de sus hijos</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Mis Inscripciones</CardTitle>
            <CardDescription>Información detallada sobre sus inscripciones</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Vista detallada próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default ParentInscripcionesPage;