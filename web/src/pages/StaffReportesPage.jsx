import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const StaffReportesPage = () => {
  return (
    <>
      <Helmet>
        <title>Reportes - EduManage</title>
        <meta name="description" content="Ver reportes y análisis" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Reportes</h1>
          <p className="page-description">Generación de reportes y análisis de datos</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Reportes</CardTitle>
            <CardDescription>Generar y visualizar reportes</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de reportes próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default StaffReportesPage;