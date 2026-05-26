import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Building2, RefreshCw, Save, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTenant } from '@/contexts/TenantContext.jsx';
import AdminService from '@/services/security/adminService.js';
import RoleService from '@/services/security/roleService.js';
import TenantService from '@/services/security/tenantService.js';

const roleOptions = [
	{ value: 'director', label: 'Director' },
	{ value: 'encargado', label: 'Encargado / Padre' },
	{ value: 'estudiante', label: 'Estudiante' },
	{ value: 'profesor', label: 'Profesor' },
];

const defaultBranch = { nombre: '', codigo: '', direccion: '', estado: 'activa' };
const defaultInvite = { email: '', nombre: '', role_id: 'encargado', sucursal_id: '', password: '' };

const AdminTenantPage = () => {
	const { organization, branch, branches, refreshTenant, setActiveBranch } = useTenant();
	const [createdOrganization, setCreatedOrganization] = useState(null);
	const [orgForm, setOrgForm] = useState({ nombre: '', slug: '' });
	const [branchForm, setBranchForm] = useState(defaultBranch);
	const [inviteForm, setInviteForm] = useState(defaultInvite);
	const [users, setUsers] = useState([]);
	const [invitations, setInvitations] = useState([]);
	const [roles, setRoles] = useState([]);
	const [loadingUsers, setLoadingUsers] = useState(false);
	const [saving, setSaving] = useState(false);
	const [temporaryPassword, setTemporaryPassword] = useState('');

	const currentOrganization = organization || createdOrganization;
	const activeBranchOptions = useMemo(() => branches.filter((item) => item.estado === 'activa'), [branches]);

	useEffect(() => {
		setOrgForm({
			nombre: organization?.nombre || '',
			slug: organization?.slug || '',
		});
	}, [organization]);

	const loadAdminData = async () => {
		setLoadingUsers(true);
		try {
			const [roleList, tenantUsers] = await Promise.all([
				RoleService.listRoles(),
				AdminService.listTenantUsers(),
			]);
			setRoles(roleList);
			setUsers(tenantUsers.users || []);
			setInvitations(tenantUsers.invitations || []);
		} catch (error) {
			toast.error(error.message || 'No se pudo cargar la administracion');
		} finally {
			setLoadingUsers(false);
		}
	};

	useEffect(() => {
		if (organization?.id) loadAdminData();
	}, [organization?.id]);

	const handleOrgSubmit = async (event) => {
		event.preventDefault();
		setSaving(true);
		try {
			if (currentOrganization?.id) {
				await TenantService.updateOrganization(currentOrganization.id, orgForm);
				toast.success('Organizacion actualizada');
			} else {
				const created = await TenantService.createOrganization(orgForm);
				setCreatedOrganization(created);
				toast.success('Organizacion creada');
			}
			await refreshTenant();
		} catch (error) {
			toast.error(error.message || 'No se pudo guardar la organizacion');
		} finally {
			setSaving(false);
		}
	};

	const handleBranchSubmit = async (event) => {
		event.preventDefault();
		if (!currentOrganization?.id) return toast.error('Primero crea o asigna una organizacion.');
		setSaving(true);
		try {
			const created = await TenantService.createBranch({
				...branchForm,
				organizacion_id: currentOrganization.id,
			});
			setBranchForm(defaultBranch);
			if (!branch?.id) await setActiveBranch(created.id);
			await refreshTenant();
			toast.success('Sucursal creada');
		} catch (error) {
			toast.error(error.message || 'No se pudo crear la sucursal');
		} finally {
			setSaving(false);
		}
	};

	const handleInviteSubmit = async (event) => {
		event.preventDefault();
		setSaving(true);
		setTemporaryPassword('');
		try {
			const result = await AdminService.inviteUser({
				...inviteForm,
				sucursal_id: inviteForm.sucursal_id || branch?.id,
			});
			setTemporaryPassword(result.temporaryPassword || '');
			setInviteForm(defaultInvite);
			await loadAdminData();
			toast.success('Usuario creado e invitado');
		} catch (error) {
			toast.error(error.message || 'No se pudo invitar el usuario');
		} finally {
			setSaving(false);
		}
	};

	const handleRoleChange = async (user, roleId) => {
		try {
			await AdminService.updateUserRole(user.id, {
				email: user.email,
				nombre: user.nombre,
				role_id: roleId,
				sucursal_id: user.sucursal_id || branch?.id,
				estado: user.estado,
			});
			await loadAdminData();
			toast.success('Rol actualizado');
		} catch (error) {
			toast.error(error.message || 'No se pudo actualizar el rol');
		}
	};

	return (
		<>
			<Helmet>
				<title>SaaS y Roles - EduManage</title>
			</Helmet>
			<div className="main-content">
				<div className="page-header flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h1 className="page-title">SaaS y Roles</h1>
						<p className="page-description">Administra organizacion, sucursales, usuarios y permisos por tenant.</p>
					</div>
					<Button variant="outline" onClick={loadAdminData} disabled={loadingUsers} className="gap-2">
						<RefreshCw className="h-4 w-4" />
						Actualizar
					</Button>
				</div>

				<Tabs defaultValue="tenant" className="space-y-6">
					<TabsList>
						<TabsTrigger value="tenant">Tenant</TabsTrigger>
						<TabsTrigger value="users">Usuarios</TabsTrigger>
						<TabsTrigger value="audit">Auditoria</TabsTrigger>
					</TabsList>

					<TabsContent value="tenant" className="space-y-6">
						<div className="grid gap-6 lg:grid-cols-[360px_1fr]">
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" /> Organizacion</CardTitle>
									<CardDescription>Datos del colegio o empresa SaaS.</CardDescription>
								</CardHeader>
								<CardContent>
									<form onSubmit={handleOrgSubmit} className="space-y-4">
										<div className="space-y-2">
											<Label>Nombre</Label>
											<Input value={orgForm.nombre} onChange={(event) => setOrgForm({ ...orgForm, nombre: event.target.value })} required />
										</div>
										<div className="space-y-2">
											<Label>Slug</Label>
											<Input value={orgForm.slug} onChange={(event) => setOrgForm({ ...orgForm, slug: event.target.value })} required />
										</div>
										<Button type="submit" disabled={saving} className="gap-2">
											<Save className="h-4 w-4" />
											Guardar
										</Button>
									</form>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Sucursales</CardTitle>
									<CardDescription>El codigo se usa para registro de padres y formulario publico.</CardDescription>
								</CardHeader>
								<CardContent className="space-y-6">
									<form onSubmit={handleBranchSubmit} className="grid gap-3 md:grid-cols-4">
										<Input placeholder="Nombre" value={branchForm.nombre} onChange={(event) => setBranchForm({ ...branchForm, nombre: event.target.value })} required />
										<Input placeholder="Codigo" value={branchForm.codigo} onChange={(event) => setBranchForm({ ...branchForm, codigo: event.target.value })} required />
										<Input placeholder="Direccion" value={branchForm.direccion} onChange={(event) => setBranchForm({ ...branchForm, direccion: event.target.value })} />
										<Button type="submit" disabled={saving}>Crear sucursal</Button>
									</form>
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Nombre</TableHead>
												<TableHead>Codigo</TableHead>
												<TableHead>Estado</TableHead>
												<TableHead>Direccion</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{branches.map((item) => (
												<TableRow key={item.id}>
													<TableCell>{item.nombre}</TableCell>
													<TableCell>{item.codigo}</TableCell>
													<TableCell><Badge>{item.estado}</Badge></TableCell>
													<TableCell>{item.direccion || '-'}</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</CardContent>
							</Card>
						</div>
					</TabsContent>

					<TabsContent value="users" className="space-y-6">
						<div className="grid gap-6 lg:grid-cols-[360px_1fr]">
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" /> Crear usuario</CardTitle>
									<CardDescription>Crea usuarios con los 4 roles oficiales y su sucursal.</CardDescription>
								</CardHeader>
								<CardContent>
									<form onSubmit={handleInviteSubmit} className="space-y-4">
										<div className="space-y-2">
											<Label>Correo</Label>
											<Input type="email" value={inviteForm.email} onChange={(event) => setInviteForm({ ...inviteForm, email: event.target.value })} required />
										</div>
										<div className="space-y-2">
											<Label>Nombre</Label>
											<Input value={inviteForm.nombre} onChange={(event) => setInviteForm({ ...inviteForm, nombre: event.target.value })} />
										</div>
										<div className="space-y-2">
											<Label>Rol</Label>
											<Select value={inviteForm.role_id} onValueChange={(value) => setInviteForm({ ...inviteForm, role_id: value })}>
												<SelectTrigger><SelectValue /></SelectTrigger>
												<SelectContent>
													{roleOptions.map((role) => <SelectItem key={role.value} value={role.value}>{role.label}</SelectItem>)}
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-2">
											<Label>Sucursal</Label>
											<Select value={inviteForm.sucursal_id || branch?.id || ''} onValueChange={(value) => setInviteForm({ ...inviteForm, sucursal_id: value })}>
												<SelectTrigger><SelectValue placeholder="Sucursal" /></SelectTrigger>
												<SelectContent>
													{activeBranchOptions.map((item) => <SelectItem key={item.id} value={item.id}>{item.nombre}</SelectItem>)}
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-2">
											<Label>Contrasena temporal</Label>
											<Input value={inviteForm.password} onChange={(event) => setInviteForm({ ...inviteForm, password: event.target.value })} placeholder="Opcional, minimo 8" />
										</div>
										<Button type="submit" disabled={saving} className="w-full">Crear e invitar</Button>
									</form>
									{temporaryPassword && (
										<div className="mt-4 rounded-md border bg-muted p-3 text-sm">
											<p className="font-medium">Contrasena temporal:</p>
											<p className="font-mono">{temporaryPassword}</p>
										</div>
									)}
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle>Usuarios del tenant</CardTitle>
									<CardDescription>{loadingUsers ? 'Cargando...' : `${users.length} usuarios`}</CardDescription>
								</CardHeader>
								<CardContent>
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Usuario</TableHead>
												<TableHead>Rol</TableHead>
												<TableHead>Sucursal</TableHead>
												<TableHead>Estado</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{users.map((user) => (
												<TableRow key={user.id}>
													<TableCell>
														<p className="font-medium">{user.nombre || user.email}</p>
														<p className="text-xs text-muted-foreground">{user.email}</p>
													</TableCell>
													<TableCell>
														<Select value={user.role_id} onValueChange={(value) => handleRoleChange(user, value)}>
															<SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
															<SelectContent>
																{(roles.length ? roles : roleOptions).map((role) => (
																	<SelectItem key={role.role_id || role.value} value={role.role_id || role.value}>{role.nombre || role.label}</SelectItem>
																))}
															</SelectContent>
														</Select>
													</TableCell>
													<TableCell>{user.sucursales?.nombre || '-'}</TableCell>
													<TableCell><Badge>{user.estado}</Badge></TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								</CardContent>
							</Card>
						</div>
					</TabsContent>

					<TabsContent value="audit">
						<Card>
							<CardHeader>
								<CardTitle>Invitaciones recientes</CardTitle>
								<CardDescription>Historial visible de usuarios creados por tenant.</CardDescription>
							</CardHeader>
							<CardContent>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Email</TableHead>
											<TableHead>Rol</TableHead>
											<TableHead>Sucursal</TableHead>
											<TableHead>Estado</TableHead>
											<TableHead>Fecha</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{invitations.map((item) => (
											<TableRow key={item.id}>
												<TableCell>{item.email}</TableCell>
												<TableCell>{item.role_id}</TableCell>
												<TableCell>{item.sucursales?.nombre || '-'}</TableCell>
												<TableCell><Badge>{item.estado}</Badge></TableCell>
												<TableCell>{new Date(item.fecha_creacion).toLocaleDateString()}</TableCell>
											</TableRow>
										))}
									</TableBody>
								</Table>
							</CardContent>
						</Card>
					</TabsContent>
				</Tabs>
			</div>
		</>
	);
};

export default AdminTenantPage;
