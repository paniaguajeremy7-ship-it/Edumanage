import React from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const PeriodosPage = () => {
  return (
    <>
      <Helmet>
        <title>Períodos Académicos - EduManage</title>
        <meta name="description" content="Gestionar períodos académicos" />
      </Helmet>
      <div className="main-content">
        <div className="page-header">
          <h1 className="page-title">Períodos Académicos</h1>
          <p className="page-description">Gestionar los períodos y plazos académicos</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Períodos Académicos</CardTitle>
            <CardDescription>Interfaz de administración para los períodos</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Interfaz de administración próximamente</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default PeriodosPage;