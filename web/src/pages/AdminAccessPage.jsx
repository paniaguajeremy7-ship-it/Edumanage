import React from 'react';
import { Helmet } from 'react-helmet';
import { Link, Navigate } from 'react-router-dom';
import { Building2, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext.jsx';
import RoleService from '@/services/security/roleService.js';

const adminRoles = [
	{ role: 'director', title: 'Director', text: 'Control administrativo completo, configuracion escolar, reportes y auditoria.' },
	{ role: 'encargado', title: 'Encargado / Padre', text: 'Inscripciones, documentos, pagos, recibos, becas e historial del estudiante.' },
	{ role: 'estudiante', title: 'Estudiante', text: 'Portal de solo lectura para calificaciones, pagos, curso y notificaciones.' },
	{ role: 'profesor', title: 'Profesor', text: 'Gestion de calificaciones y asistencia de sus secciones asignadas.' },
];

const AdminAccessPage = () => {
	const { isAuthenticated, userRole } = useAuth();

	if (isAuthenticated) {
		return <Navigate to={RoleService.getHomeForRole(userRole)} replace />;
	}

	return (
		<>
			<Helmet>
				<title>Administracion - EduManage</title>
			</Helmet>
			<div className="min-h-screen bg-muted/30">
				<header className="border-b bg-background">
					<div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
						<Link to="/" className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
								<GraduationCap className="h-6 w-6" />
							</div>
							<div>
								<p className="font-bold">EduManage</p>
								<p className="text-xs text-muted-foreground">Administracion escolar</p>
							</div>
						</Link>
						<div className="flex gap-2">
							<Button variant="outline" asChild><Link to="/">Pagina principal</Link></Button>
							<Button asChild><Link to="/admin/login">Entrar</Link></Button>
						</div>
					</div>
				</header>

				<main className="mx-auto max-w-6xl px-6 py-10">
					<div className="mb-8 max-w-3xl">
						<div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<ShieldCheck className="h-7 w-7" />
						</div>
						<h1 className="text-4xl font-bold tracking-tight">Panel administrativo</h1>
						<p className="mt-3 text-lg text-muted-foreground">
							Entrada para los cuatro roles del sistema: Director, Encargado, Estudiante y Profesor.
							Cada rol ve datos reales filtrados por escuela y sucursal.
						</p>
					</div>

					<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
						{adminRoles.map((item) => (
							<Card key={item.role}>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<Users className="h-5 w-5 text-primary" />
										{item.title}
									</CardTitle>
									<CardDescription>{item.role}</CardDescription>
								</CardHeader>
								<CardContent>
									<p className="text-sm text-muted-foreground">{item.text}</p>
								</CardContent>
							</Card>
						))}
					</div>

					<Card className="mt-8">
						<CardHeader>
							<CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" /> Acceso seguro</CardTitle>
							<CardDescription>Las cuentas internas se crean con codigo administrativo y el portal publico queda para inscripcion.</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-wrap gap-3">
							<Button asChild><Link to="/admin/login">Iniciar sesion administrativa</Link></Button>
							<Button variant="outline" asChild><Link to="/admin/register">Crear cuenta interna</Link></Button>
							<Button variant="secondary" asChild><Link to="/signup">Registro encargado/estudiante</Link></Button>
						</CardContent>
					</Card>
				</main>
			</div>
		</>
	);
};

export default AdminAccessPage;
