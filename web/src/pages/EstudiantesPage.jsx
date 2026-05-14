import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const EstudiantesPage = () => {
  return (
    <>
      <Helmet>
        <title>Estudiantes - EduManage</title>
        <meta name="description" content="Gestionar el directorio de estudiantes" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Estudiantes</h1>
          <p className="page-description">Directorio y gestión de estudiantes</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Estudiantes</CardTitle>
            <CardDescription>Interfaz de administración para los estudiantes</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default EstudiantesPage;