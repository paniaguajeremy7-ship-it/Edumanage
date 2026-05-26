import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Chrome, GraduationCap, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext.jsx';
import RoleService from '@/services/security/roleService.js';

const adminRoles = ['director', 'encargado', 'profesor'];

const AdminLoginPage = () => {
	const navigate = useNavigate();
	const { isAuthenticated, userRole, login, loginWithGoogle, logout } = useAuth();
	const [formData, setFormData] = useState({ email: '', password: '' });
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		if (!isAuthenticated) return;
		const role = RoleService.normalizeRole(userRole);
		if (adminRoles.includes(role)) {
			navigate(RoleService.getHomeForRole(userRole), { replace: true });
			return;
		}
		setError('Esta entrada es solo para administracion y personal interno.');
	}, [isAuthenticated, navigate, userRole]);

	const handleChange = (event) => {
		setFormData({ ...formData, [event.target.name]: event.target.value });
		setError('');
	};

	const handleSubmit = async (event) => {
		event.preventDefault();
		setError('');
		setLoading(true);

		try {
			const result = await login(formData.email, formData.password);
			const role = RoleService.normalizeRole(result.user.role);
			if (!adminRoles.includes(role)) {
				await logout();
				throw new Error('Tu cuenta pertenece al portal estudiantil, no al panel administrativo.');
			}
			toast.success('Acceso administrativo iniciado');
			navigate(RoleService.getHomeForRole(role));
		} catch (err) {
			setError(err.message || 'No se pudo iniciar sesion administrativa');
			toast.error('Falló el inicio administrativo');
		} finally {
			setLoading(false);
		}
	};

	const handleGoogleLogin = async () => {
		setError('');
		setLoading(true);
		try {
			await loginWithGoogle('/admin/login');
		} catch (err) {
			setError(err.message || 'No se pudo iniciar con Google');
			toast.error('Falló el inicio con Google');
			setLoading(false);
		}
	};

	return (
		<>
			<Helmet>
				<title>Login administrativo - EduManage</title>
			</Helmet>
			<div className="min-h-screen bg-muted/30">
				<header className="border-b bg-background">
					<div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
						<Link to="/admin" className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
								<GraduationCap className="h-6 w-6" />
							</div>
							<div>
								<p className="font-bold">EduManage Admin</p>
								<p className="text-xs text-muted-foreground">Acceso interno</p>
							</div>
						</Link>
						<Button variant="outline" asChild><Link to="/">Pagina principal</Link></Button>
					</div>
				</header>

				<main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-6xl items-center gap-10 px-6 py-10 lg:grid-cols-[1fr_420px]">
					<section className="space-y-5">
						<div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<ShieldCheck className="h-7 w-7" />
						</div>
						<div className="max-w-2xl space-y-3">
							<h1 className="text-4xl font-bold tracking-tight">Entrada administrativa</h1>
							<p className="text-lg text-muted-foreground">
								Usa esta entrada para Director, Encargado y Profesor.
								Los estudiantes entran por el portal principal.
							</p>
						</div>
						<div className="grid max-w-2xl gap-3 sm:grid-cols-3">
							<div className="rounded-lg border bg-background p-4">
								<p className="text-sm font-medium">Roles internos</p>
								<p className="mt-1 text-xs text-muted-foreground">Acceso separado por permisos.</p>
							</div>
							<div className="rounded-lg border bg-background p-4">
								<p className="text-sm font-medium">Multi-tenant</p>
								<p className="mt-1 text-xs text-muted-foreground">Datos filtrados por escuela y sucursal.</p>
							</div>
							<div className="rounded-lg border bg-background p-4">
								<p className="text-sm font-medium">Tiempo real</p>
								<p className="mt-1 text-xs text-muted-foreground">Conectado a Supabase.</p>
							</div>
						</div>
					</section>

					<section className="rounded-lg border bg-background p-6 shadow-sm">
						<form onSubmit={handleSubmit} className="space-y-5">
							<div>
								<h2 className="text-2xl font-bold">Iniciar sesion</h2>
								<p className="mt-1 text-sm text-muted-foreground">Solo cuentas administrativas o de personal.</p>
							</div>

							{error && (
								<div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
									<AlertCircle className="h-5 w-5" />
									<span>{error}</span>
								</div>
							)}

							<div className="space-y-2">
								<Label htmlFor="admin-email">Correo electronico</Label>
								<Input id="admin-email" name="email" type="email" value={formData.email} onChange={handleChange} required className="h-12" />
							</div>
							<div className="space-y-2">
								<Label htmlFor="admin-password">Contrasena</Label>
								<Input id="admin-password" name="password" type="password" value={formData.password} onChange={handleChange} required className="h-12" />
							</div>

							<Button type="submit" className="h-12 w-full" disabled={loading}>
								{loading ? 'Entrando...' : 'Entrar al panel'}
							</Button>
							<Button type="button" variant="outline" className="h-12 w-full" disabled={loading} onClick={handleGoogleLogin}>
								<Chrome className="mr-2 h-5 w-5" />
								Continuar con Google
							</Button>
							<p className="text-center text-sm text-muted-foreground">
								¿Necesitas crear una cuenta interna?{' '}
								<Link to="/admin/register" className="font-medium text-primary hover:underline">Registro administrativo</Link>
							</p>
						</form>
					</section>
				</main>
			</div>
		</>
	);
};

export default AdminLoginPage;
