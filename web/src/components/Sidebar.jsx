import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
	LayoutDashboard,
	Building2,
	Calendar,
	GraduationCap,
	Users,
	UserPlus,
	CreditCard,
	FileText,
	Award,
	Wallet,
	LogOut,
	Menu,
	X,
	FileCheck,
	DollarSign,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import TenantBranchSwitcher from '@/components/TenantBranchSwitcher.jsx';

const canonicalRole = (role) => {
	if (role === 'admin') return 'director';
	if (['padres', 'padre', 'staff', 'coordinador', 'contable'].includes(role)) return 'encargado';
	return role;
};

const Sidebar = () => {
	const { currentUser, userRole, logout } = useAuth();
	const location = useLocation();
	const navigate = useNavigate();
	const [isMobileOpen, setIsMobileOpen] = useState(false);
	const role = canonicalRole(userRole);

	const handleLogout = async () => {
		await logout();
		navigate('/');
	};

	const directorMenuItems = [
		{ path: '/admin/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
		{ path: '/admin/tenant', label: 'Escuela y Roles', icon: Building2 },
		{ path: '/admin/centros', label: 'Centros', icon: Building2 },
		{ path: '/admin/periodos', label: 'Periodos', icon: Calendar },
		{ path: '/admin/grados', label: 'Grados', icon: GraduationCap },
		{ path: '/admin/secciones', label: 'Secciones', icon: Users },
		{ path: '/admin/profesores-secciones', label: 'Profesores y Secciones', icon: Users },
		{ path: '/admin/estudiantes', label: 'Estudiantes', icon: UserPlus },
		{ path: '/admin/inscripciones', label: 'Inscripciones', icon: FileCheck },
		{ path: '/admin/transacciones', label: 'Pagos', icon: CreditCard },
		{ path: '/admin/becas', label: 'Becas', icon: Award },
		{ path: '/admin/planes', label: 'Planes de Pago', icon: Wallet },
		{ path: '/admin/calificaciones', label: 'Calificaciones', icon: FileText },
	];

	const encargadoMenuItems = [
		{ path: '/encargado/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
		{ path: '/encargado/inscripciones', label: 'Inscripciones', icon: FileCheck },
		{ path: '/encargado/pagos', label: 'Pagos Pendientes', icon: DollarSign },
	];

	const profesorMenuItems = [
		{ path: '/staff/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
		{ path: '/admin/estudiantes', label: 'Estudiantes', icon: UserPlus },
		{ path: '/admin/calificaciones', label: 'Calificaciones', icon: FileText },
		{ path: '/staff/reportes', label: 'Reportes', icon: FileText },
	];

	const estudianteMenuItems = [
		{ path: '/estudiante/dashboard', label: 'Portal Estudiantil', icon: GraduationCap },
	];

	const menuItems =
		role === 'director' ? directorMenuItems :
		role === 'encargado' ? encargadoMenuItems :
		role === 'profesor' ? profesorMenuItems :
		role === 'estudiante' ? estudianteMenuItems : [];

	const isActive = (path) => location.pathname === path;

	const SidebarContent = () => (
		<>
			<div className="border-b border-sidebar-border p-6">
				<Link to="/" className="flex items-center gap-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary">
						<GraduationCap className="h-6 w-6 text-sidebar-primary-foreground" />
					</div>
					<div>
						<h1 className="text-xl font-bold text-sidebar-foreground">EduManage</h1>
						<p className="text-xs text-sidebar-foreground/60">Sistema Escolar</p>
					</div>
				</Link>
			</div>

			<div className="border-b border-sidebar-border p-4">
				<div className="flex items-center gap-3 rounded-lg bg-sidebar-accent p-3">
					<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sidebar-primary font-semibold text-sidebar-primary-foreground">
						{currentUser?.email?.charAt(0).toUpperCase() || 'U'}
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium text-sidebar-foreground">
							{currentUser?.email || 'Usuario'}
						</p>
						<p className="text-xs capitalize text-sidebar-foreground/60">{role || 'sin rol'}</p>
					</div>
				</div>
				<div className="mt-3">
					<TenantBranchSwitcher />
				</div>
			</div>

			<nav className="flex-1 space-y-1 overflow-y-auto p-4">
				{menuItems.map((item) => {
					const Icon = item.icon;
					const active = isActive(item.path);

					return (
						<Link
							key={item.path}
							to={item.path}
							onClick={() => setIsMobileOpen(false)}
							className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-all duration-200 ${
								active
									? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-sm'
									: 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
							}`}
						>
							<Icon className="h-5 w-5" />
							<span>{item.label}</span>
						</Link>
					);
				})}
			</nav>

			<div className="border-t border-sidebar-border p-4">
				<Button
					onClick={handleLogout}
					variant="ghost"
					className="w-full justify-start gap-3 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
				>
					<LogOut className="h-5 w-5" />
					<span>Cerrar Sesion</span>
				</Button>
			</div>
		</>
	);

	return (
		<>
			<div className="fixed left-0 right-0 top-0 z-40 flex h-16 items-center border-b border-sidebar-border bg-sidebar-background px-4 md:hidden">
				<Button
					variant="ghost"
					size="icon"
					onClick={() => setIsMobileOpen(!isMobileOpen)}
					className="text-sidebar-foreground"
				>
					{isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
				</Button>
				<div className="ml-4 flex items-center gap-2">
					<GraduationCap className="h-6 w-6 text-sidebar-primary" />
					<span className="font-bold text-sidebar-foreground">EduManage</span>
				</div>
			</div>

			{isMobileOpen && (
				<div
					className="fixed inset-0 z-40 bg-black/50 md:hidden"
					onClick={() => setIsMobileOpen(false)}
				/>
			)}

			<aside
				className={`fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r border-sidebar-border bg-sidebar-background transition-transform duration-300 ${
					isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
				}`}
			>
				<SidebarContent />
			</aside>

			<div className="h-16 md:hidden" />
		</>
	);
};

export default Sidebar;
