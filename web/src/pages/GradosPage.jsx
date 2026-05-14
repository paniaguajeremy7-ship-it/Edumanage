import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const GradosPage = () => {
  return (
    <>
      <Helmet>
        <title>Grados - EduManage</title>
        <meta name="description" content="Gestionar grados y niveles académicos" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Grados</h1>
          <p className="page-description">Gestionar grados y niveles académicos</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Grados</CardTitle>
            <CardDescription>Interfaz de administración para los grados</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default GradosPage;