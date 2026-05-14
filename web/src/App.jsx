import React from 'react';
import { Route, Routes, BrowserRouter as Router, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import ScrollToTop from '@/components/ScrollToTop.jsx';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import Sidebar from '@/components/Sidebar.jsx';
import Footer from '@/components/Footer.jsx';
import HomePage from '@/pages/HomePage.jsx';
import LoginPage from '@/pages/LoginPage.jsx';
import SignupPage from '@/pages/SignupPage.jsx';
import AdminDashboard from '@/pages/AdminDashboard.jsx';
import StaffDashboard from '@/pages/StaffDashboard.jsx';
import ParentDashboard from '@/pages/ParentDashboard.jsx';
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
import StaffInscripcionesPage from '@/pages/StaffInscripcionesPage.jsx';
import StaffReportesPage from '@/pages/StaffReportesPage.jsx';
import ParentInscripcionesPage from '@/pages/ParentInscripcionesPage.jsx';
import ParentPagosPage from '@/pages/ParentPagosPage.jsx';
import { Toaster } from '@/components/ui/sonner';

const AppLayout = ({ children }) => {
  const location = useLocation();
  const publicRoutes = ['/', '/login', '/signup', '/enrollment'];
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
        <ScrollToTop />
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/enrollment" element={<EnrollmentForm />} />

            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/centros" element={<ProtectedRoute allowedRoles={['admin']}><CentrosPage /></ProtectedRoute>} />
            <Route path="/admin/periodos" element={<ProtectedRoute allowedRoles={['admin']}><PeriodosPage /></ProtectedRoute>} />
            <Route path="/admin/grados" element={<ProtectedRoute allowedRoles={['admin']}><GradosPage /></ProtectedRoute>} />
            <Route path="/admin/secciones" element={<ProtectedRoute allowedRoles={['admin']}><SeccionesPage /></ProtectedRoute>} />
            <Route path="/admin/estudiantes" element={<ProtectedRoute allowedRoles={['admin']}><EstudiantesPage /></ProtectedRoute>} />
            <Route path="/admin/inscripciones" element={<ProtectedRoute allowedRoles={['admin']}><InscripcionesPage /></ProtectedRoute>} />
            <Route path="/admin/transacciones" element={<ProtectedRoute allowedRoles={['admin']}><TransaccionesPage /></ProtectedRoute>} />
            <Route path="/admin/becas" element={<ProtectedRoute allowedRoles={['admin']}><BecasPage /></ProtectedRoute>} />
            <Route path="/admin/planes" element={<ProtectedRoute allowedRoles={['admin']}><PlanesPage /></ProtectedRoute>} />

            <Route path="/staff/dashboard" element={<ProtectedRoute allowedRoles={['staff']}><StaffDashboard /></ProtectedRoute>} />
            <Route path="/staff/inscripciones" element={<ProtectedRoute allowedRoles={['staff']}><StaffInscripcionesPage /></ProtectedRoute>} />
            <Route path="/staff/reportes" element={<ProtectedRoute allowedRoles={['staff']}><StaffReportesPage /></ProtectedRoute>} />

            <Route path="/padres/dashboard" element={<ProtectedRoute allowedRoles={['padres']}><ParentDashboard /></ProtectedRoute>} />
            <Route path="/padres/mis-inscripciones" element={<ProtectedRoute allowedRoles={['padres']}><ParentInscripcionesPage /></ProtectedRoute>} />
            <Route path="/padres/pagos-pendientes" element={<ProtectedRoute allowedRoles={['padres']}><ParentPagosPage /></ProtectedRoute>} />

            <Route path="*" element={<div className="min-h-screen flex items-center justify-center"><div className="text-center"><h1 className="text-4xl font-bold mb-4">404</h1><p className="text-muted-foreground mb-4">Page not found</p><a href="/" className="text-primary hover:underline">Back to home</a></div></div>} />
          </Routes>
        </AppLayout>
        <Toaster />
      </AuthProvider>
    </Router>
  );
}

export default App;