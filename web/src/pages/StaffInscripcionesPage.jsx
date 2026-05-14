import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const StaffInscripcionesPage = () => {
  return (
    <>
      <Helmet>
        <title>Inscripciones - EduManage</title>
        <meta name="description" content="Gestionar inscripciones" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Inscripciones</h1>
          <p className="page-description">Gestión de inscripciones para el personal</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Inscripciones</CardTitle>
            <CardDescription>Ver y gestionar las inscripciones</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default StaffInscripcionesPage;