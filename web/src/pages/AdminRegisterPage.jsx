import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, GraduationCap, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AdminService from '@/services/security/adminService.js';

const roleOptions = [
	{ value: 'director', label: 'Director' },
	{ value: 'encargado', label: 'Encargado / Padre' },
	{ value: 'estudiante', label: 'Estudiante' },
	{ value: 'profesor', label: 'Profesor' },
];

const AdminRegisterPage = () => {
	const navigate = useNavigate();
	const [formData, setFormData] = useState({
		email: '',
		nombre: '',
		role_id: 'encargado',
		codigoSucursal: '',
		setupCode: '',
		password: '',
		passwordConfirm: '',
	});
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleChange = (event) => {
		setFormData({ ...formData, [event.target.name]: event.target.value });
		setError('');
	};

	const handleSubmit = async (event) => {
		event.preventDefault();
		setError('');

		if (formData.password !== formData.passwordConfirm) {
			setError('Las contrasenas no coinciden');
			return;
		}
		if (!formData.codigoSucursal.trim()) {
			setError('El codigo de sucursal es obligatorio');
			return;
		}

		setLoading(true);
		try {
			await AdminService.registerStaffUser({
				email: formData.email,
				nombre: formData.nombre,
				role_id: formData.role_id,
				codigo_sucursal: formData.codigoSucursal.trim(),
				setup_code: formData.setupCode.trim(),
				password: formData.password,
				password_confirm: formData.passwordConfirm,
			});
			toast.success('Cuenta administrativa creada');
			navigate('/admin/login');
		} catch (err) {
			setError(err.message || 'No se pudo crear la cuenta administrativa');
			toast.error('Falló el registro administrativo');
		} finally {
			setLoading(false);
		}
	};

	return (
		<>
			<Helmet>
				<title>Registro administrativo - EduManage</title>
			</Helmet>
			<div className="min-h-screen bg-background">
				<header className="border-b bg-background">
					<div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
						<Link to="/admin" className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
								<GraduationCap className="h-6 w-6" />
							</div>
							<div>
								<p className="font-bold">EduManage Admin</p>
								<p className="text-xs text-muted-foreground">Registro interno</p>
							</div>
						</Link>
						<Button variant="outline" asChild><Link to="/admin/login">Iniciar sesion</Link></Button>
					</div>
				</header>

				<main className="mx-auto grid max-w-6xl gap-10 px-6 py-10 lg:grid-cols-[420px_1fr]">
					<section className="space-y-5">
						<div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<KeyRound className="h-7 w-7" />
						</div>
						<div className="space-y-3">
							<h1 className="text-4xl font-bold tracking-tight">Crear cuenta interna</h1>
							<p className="text-lg text-muted-foreground">
								Este formulario crea usuarios reales con rol, sucursal y tenant asignados desde el primer inicio.
							</p>
						</div>
						<div className="rounded-lg border bg-muted/40 p-4">
							<div className="flex items-start gap-3">
								<ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
								<p className="text-sm text-muted-foreground">
									El codigo administrativo se valida en el backend. Configuralo como ADMIN_SETUP_CODE para permitir altas internas seguras.
								</p>
							</div>
						</div>
					</section>

					<section className="rounded-lg border bg-card p-6 shadow-sm">
						<form onSubmit={handleSubmit} className="grid gap-5 md:grid-cols-2">
							<div className="md:col-span-2">
								<h2 className="text-2xl font-bold">Datos de la cuenta</h2>
								<p className="mt-1 text-sm text-muted-foreground">Roles disponibles: Director, Encargado, Estudiante y Profesor.</p>
							</div>

							{error && (
								<div className="md:col-span-2 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
									<AlertCircle className="h-5 w-5" />
									<span>{error}</span>
								</div>
							)}

							<div className="space-y-2">
								<Label htmlFor="register-email">Correo electronico</Label>
								<Input id="register-email" name="email" type="email" value={formData.email} onChange={handleChange} required className="h-12" />
							</div>
							<div className="space-y-2">
								<Label htmlFor="register-nombre">Nombre completo</Label>
								<Input id="register-nombre" name="nombre" value={formData.nombre} onChange={handleChange} required className="h-12" />
							</div>
							<div className="space-y-2">
								<Label>Rol</Label>
								<Select value={formData.role_id} onValueChange={(value) => setFormData({ ...formData, role_id: value })}>
									<SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
									<SelectContent>
										{roleOptions.map((role) => <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>)}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="register-branch">Codigo de sucursal</Label>
								<Input id="register-branch" name="codigoSucursal" placeholder="Ej. SEDE-001" value={formData.codigoSucursal} onChange={handleChange} required className="h-12" />
							</div>
							<div className="space-y-2">
								<Label htmlFor="register-password">Contrasena</Label>
								<Input id="register-password" name="password" type="password" value={formData.password} onChange={handleChange} required minLength={8} className="h-12" />
							</div>
							<div className="space-y-2">
								<Label htmlFor="register-confirm">Confirmar contrasena</Label>
								<Input id="register-confirm" name="passwordConfirm" type="password" value={formData.passwordConfirm} onChange={handleChange} required minLength={8} className="h-12" />
							</div>
							<div className="space-y-2 md:col-span-2">
								<Label htmlFor="setup-code">Codigo administrativo</Label>
								<Input id="setup-code" name="setupCode" type="password" value={formData.setupCode} onChange={handleChange} className="h-12" />
							</div>

							<div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center">
								<Button type="submit" className="h-12 sm:min-w-[220px]" disabled={loading}>
									{loading ? 'Creando cuenta...' : 'Crear cuenta interna'}
								</Button>
								<p className="text-sm text-muted-foreground">
									¿Ya existe la cuenta?{' '}
									<Link to="/admin/login" className="font-medium text-primary hover:underline">Entrar al panel</Link>
								</p>
							</div>
						</form>
					</section>
				</main>
			</div>
		</>
	);
};

export default AdminRegisterPage;
