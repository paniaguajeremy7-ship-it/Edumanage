import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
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
  DollarSign
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const Sidebar = () => {
  const { currentUser, userRole, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const adminMenuItems = [
    { path: '/admin/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
    { path: '/admin/centros', label: 'Centros', icon: Building2 },
    { path: '/admin/periodos', label: 'Períodos', icon: Calendar },
    { path: '/admin/grados', label: 'Grados', icon: GraduationCap },
    { path: '/admin/secciones', label: 'Secciones', icon: Users },
    { path: '/admin/estudiantes', label: 'Estudiantes', icon: UserPlus },
    { path: '/admin/inscripciones', label: 'Inscripciones', icon: FileCheck },
    { path: '/admin/transacciones', label: 'Transacciones', icon: CreditCard },
    { path: '/admin/becas', label: 'Becas', icon: Award },
    { path: '/admin/planes', label: 'Planes de Pago', icon: Wallet }
  ];

  const staffMenuItems = [
    { path: '/staff/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
    { path: '/staff/inscripciones', label: 'Inscripciones', icon: FileCheck },
    { path: '/staff/reportes', label: 'Reportes', icon: FileText }
  ];

  const padresMenuItems = [
    { path: '/padres/dashboard', label: 'Panel de Control', icon: LayoutDashboard },
    { path: '/padres/mis-inscripciones', label: 'Mis Inscripciones', icon: FileCheck },
    { path: '/padres/pagos-pendientes', label: 'Pagos Pendientes', icon: DollarSign }
  ];

  const menuItems = 
    userRole === 'admin' ? adminMenuItems :
    userRole === 'staff' ? staffMenuItems :
    userRole === 'padres' ? padresMenuItems : [];

  const isActive = (path) => location.pathname === path;

  const SidebarContent = () => (
    <>
      <div className="p-6 border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sidebar-primary rounded-lg flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-sidebar-foreground">EduManage</h1>
            <p className="text-xs text-sidebar-foreground/60">Sistema Escolar</p>
          </div>
        </Link>
      </div>

      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3 p-3 bg-sidebar-accent rounded-lg">
          <div className="w-10 h-10 bg-sidebar-primary rounded-xl flex items-center justify-center text-sidebar-primary-foreground font-semibold">
            {currentUser?.email?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {currentUser?.email || 'Usuario'}
            </p>
            <p className="text-xs text-sidebar-foreground/60 capitalize">{userRole}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                active
                  ? 'bg-sidebar-primary text-sidebar-primary-foreground font-medium shadow-sm'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <Button
          onClick={handleLogout}
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        >
          <LogOut className="w-5 h-5" />
          <span>Cerrar Sesión</span>
        </Button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-sidebar-background border-b border-sidebar-border z-40 flex items-center px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="text-sidebar-foreground"
        >
          {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>
        <div className="ml-4 flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-sidebar-primary" />
          <span className="font-bold text-sidebar-foreground">EduManage</span>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-sidebar-background border-r border-sidebar-border flex flex-col z-50 transition-transform duration-300 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Spacer for mobile header */}
      <div className="md:hidden h-16" />
    </>
  );
};

export default Sidebar;