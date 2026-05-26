import React from 'react';
import { Route, Routes, BrowserRouter as Router, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { TenantProvider } from '@/contexts/TenantContext.jsx';
import ScrollToTop from '@/components/ScrollToTop.jsx';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import Sidebar from '@/components/Sidebar.jsx';
import Footer from '@/components/Footer.jsx';
import HomePage from '@/pages/HomePage.jsx';
import LoginPage from '@/pages/LoginPage.jsx';
import AdminAccessPage from '@/pages/AdminAccessPage.jsx';
import AdminLoginPage from '@/pages/AdminLoginPage.jsx';
import AdminRegisterPage from '@/pages/AdminRegisterPage.jsx';
import SignupPage from '@/pages/SignupPage.jsx';
import AdminDashboard from '@/pages/AdminDashboard.jsx';
import StaffDashboard from '@/pages/StaffDashboard.jsx';
import ParentDashboard from '@/pages/ParentDashboard.jsx';
import StudentDashboard from '@/pages/StudentDashboard.jsx';
import EnrollmentForm from '@/pages/EnrollmentForm.jsx';
import CentrosPage from '@/pages/CentrosPage.jsx';
import PeriodosPage from '@/pages/PeriodosPage.jsx';
import GradosPage from '@/pages/GradosPage.jsx';
import SeccionesPage from '@/pages/SeccionesPage.jsx';
import EstudiantesPage from '@/pages/EstudiantesPage.jsx';
import InscripcionesPage from '@/pages/InscripcionesPage.jsx';
import TransaccionesPage from '@/pages/TransaccionesPage.jsx';
import BecasPage from '@/pages/BecasPage.jsx';
import PlanesPage from '@/pages/PlanesPage.jsx';
import CalificacionesPage from '@/pages/CalificacionesPage.jsx';
import AdminTenantPage from '@/pages/AdminTenantPage.jsx';
import TeacherSectionsPage from '@/pages/TeacherSectionsPage.jsx';
import StaffInscripcionesPage from '@/pages/StaffInscripcionesPage.jsx';
import StaffReportesPage from '@/pages/StaffReportesPage.jsx';
import ParentInscripcionesPage from '@/pages/ParentInscripcionesPage.jsx';
import ParentPagosPage from '@/pages/ParentPagosPage.jsx';
import { Toaster } from '@/components/ui/sonner';

const AppLayout = ({ children }) => {
  const location = useLocation();
  const publicRoutes = ['/', '/admin', '/admin/login', '/admin/register', '/login', '/signup', '/enrollment'];
  const isPublicRoute = publicRoutes.includes(location.pathname);

  return (
    <div className="app-layout">
      {!isPublicRoute && <Sidebar />}
      <div className={isPublicRoute ? 'flex-1 flex flex-col' : 'sidebar-layout'}>
        {children}
        <Footer />
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <TenantProvider>
          <ScrollToTop />
          <AppLayout>
            <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/admin" element={<AdminAccessPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/register" element={<AdminRegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/enrollment" element={<EnrollmentForm />} />

            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['director']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/tenant" element={<ProtectedRoute allowedRoles={['director']} requiredPermission="manage_tenant"><AdminTenantPage /></ProtectedRoute>} />
            <Route path="/admin/centros" element={<ProtectedRoute allowedRoles={['director']}><CentrosPage /></ProtectedRoute>} />
            <Route path="/admin/periodos" element={<ProtectedRoute allowedRoles={['director']}><PeriodosPage /></ProtectedRoute>} />
            <Route path="/admin/grados" element={<ProtectedRoute allowedRoles={['director']}><GradosPage /></ProtectedRoute>} />
            <Route path="/admin/secciones" element={<ProtectedRoute allowedRoles={['director']}><SeccionesPage /></ProtectedRoute>} />
            <Route path="/admin/profesores-secciones" element={<ProtectedRoute allowedRoles={['director']}><TeacherSectionsPage /></ProtectedRoute>} />
            <Route path="/admin/estudiantes" element={<ProtectedRoute allowedRoles={['director', 'profesor']}><EstudiantesPage /></ProtectedRoute>} />
            <Route path="/admin/inscripciones" element={<ProtectedRoute allowedRoles={['director', 'encargado']}><InscripcionesPage /></ProtectedRoute>} />
            <Route path="/admin/transacciones" element={<ProtectedRoute allowedRoles={['director', 'encargado']}><TransaccionesPage /></ProtectedRoute>} />
            <Route path="/admin/becas" element={<ProtectedRoute allowedRoles={['director', 'encargado']}><BecasPage /></ProtectedRoute>} />
            <Route path="/admin/planes" element={<ProtectedRoute allowedRoles={['director', 'encargado']}><PlanesPage /></ProtectedRoute>} />
            <Route path="/admin/calificaciones" element={<ProtectedRoute allowedRoles={['director', 'profesor']} requiredPermission="enter_grades"><CalificacionesPage /></ProtectedRoute>} />

            <Route path="/staff/dashboard" element={<ProtectedRoute allowedRoles={['profesor']}><StaffDashboard /></ProtectedRoute>} />
            <Route path="/staff/inscripciones" element={<ProtectedRoute allowedRoles={['encargado']}><StaffInscripcionesPage /></ProtectedRoute>} />
            <Route path="/staff/reportes" element={<ProtectedRoute allowedRoles={['director', 'profesor']}><StaffReportesPage /></ProtectedRoute>} />

            <Route path="/encargado/dashboard" element={<ProtectedRoute allowedRoles={['encargado']}><ParentDashboard /></ProtectedRoute>} />
            <Route path="/encargado/inscripciones" element={<ProtectedRoute allowedRoles={['encargado']}><ParentInscripcionesPage /></ProtectedRoute>} />
            <Route path="/encargado/pagos" element={<ProtectedRoute allowedRoles={['encargado']}><ParentPagosPage /></ProtectedRoute>} />
            <Route path="/padres/dashboard" element={<ProtectedRoute allowedRoles={['encargado']}><ParentDashboard /></ProtectedRoute>} />
            <Route path="/padres/mis-inscripciones" element={<ProtectedRoute allowedRoles={['encargado']}><ParentInscripcionesPage /></ProtectedRoute>} />
            <Route path="/padres/pagos-pendientes" element={<ProtectedRoute allowedRoles={['encargado']}><ParentPagosPage /></ProtectedRoute>} />

            <Route path="/estudiante/dashboard" element={<ProtectedRoute allowedRoles={['estudiante']}><StudentDashboard /></ProtectedRoute>} />

            <Route path="*" element={<div className="min-h-screen flex items-center justify-center"><div className="text-center"><h1 className="text-4xl font-bold mb-4">404</h1><p className="text-muted-foreground mb-4">Page not found</p><a href="/" className="text-primary hover:underline">Back to home</a></div></div>} />
            </Routes>
          </AppLayout>
          <Toaster />
        </TenantProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
