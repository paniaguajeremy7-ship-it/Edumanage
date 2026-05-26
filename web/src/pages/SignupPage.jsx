import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GraduationCap, AlertCircle, Sparkles, Shield } from 'lucide-react';
import { toast } from 'sonner';
import TenantService from '@/services/security/tenantService.js';
import RoleService from '@/services/security/roleService.js';

const SignupPage = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    nombre: '',
    codigoSucursal: '',
    password: '',
    passwordConfirm: '',
    role: 'encargado'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleRoleChange = (value) => {
    setFormData({ ...formData, role: value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.passwordConfirm) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (!formData.codigoSucursal.trim()) {
      setError('El codigo de sucursal es obligatorio para registrar la cuenta.');
      return;
    }

    setLoading(true);

    try {
      const validation = await TenantService.validateBranch({ codigo: formData.codigoSucursal.trim() });
      if (!validation.valid) {
        throw new Error('La sucursal indicada no existe o no está activa');
      }
      const branchData = {
        organizacion_id: validation.branch.organizacion_id,
        sucursal_id: validation.branch.id,
      };

      const result = await signup(formData.email, formData.password, formData.passwordConfirm, formData.role, {
        nombre: formData.nombre,
        ...branchData,
      });
      toast.success(result.needsEmailConfirmation ? 'Cuenta creada. Revisa tu correo para validar el acceso.' : 'Cuenta creada exitosamente');
      navigate(RoleService.getHomeForRole(result.user.role));
    } catch (err) {
      setError(err.message || 'Falló el registro');
      toast.error('Falló el registro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Registrarse - EduManage</title>
      </Helmet>

      <div className="min-h-screen flex flex-col lg:flex-row-reverse">
        {/* Right Side - Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md space-y-8"
          >
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-6">
                <GraduationCap className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Crear una cuenta</h1>
              <p className="text-muted-foreground">Únase a EduManage para empezar</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-center gap-2 p-4 bg-destructive/10 rounded-xl text-sm text-destructive">
                  <AlertCircle className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Correo Electrónico</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="nombre@ejemplo.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nombre">Nombre completo</Label>
                <Input
                  id="nombre"
                  name="nombre"
                  type="text"
                  placeholder="Nombre y apellido"
                  value={formData.nombre}
                  onChange={handleChange}
                  required
                  className="h-12"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Tipo de cuenta</Label>
                <Select value={formData.role} onValueChange={handleRoleChange}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Seleccionar tipo de cuenta" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="encargado">Encargado / Padre</SelectItem>
                    <SelectItem value="estudiante">Estudiante</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Encargados y estudiantes pueden registrarse. Directores y profesores se crean desde el panel administrativo.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="codigoSucursal">Código de sucursal</Label>
                <Input
                  id="codigoSucursal"
                  name="codigoSucursal"
                  type="text"
                  placeholder="Ej. SEDE-001"
                  value={formData.codigoSucursal}
                  onChange={handleChange}
                  required
                  className="h-12"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={8}
                    className="h-12"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="passwordConfirm">Confirmar</Label>
                  <Input
                    id="passwordConfirm"
                    name="passwordConfirm"
                    type="password"
                    placeholder="••••••••"
                    value={formData.passwordConfirm}
                    onChange={handleChange}
                    required
                    minLength={8}
                    className="h-12"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base bg-primary hover:bg-primary hover:opacity-90 transition-all mt-4"
                disabled={loading}
              >
                {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                ¿Ya tiene una cuenta?{' '}
                <Link to="/login" className="text-primary font-medium hover:underline">
                  Iniciar Sesión
                </Link>
              </p>
            </form>
          </motion.div>
        </div>

        {/* Left Side - Visual */}
        <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-[#0074D9] to-[#001F3F] p-12 items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative z-10 text-white max-w-lg text-center space-y-8"
          >
            <div className="flex justify-center gap-6 mb-8">
              <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl">
                <Sparkles className="w-10 h-10 text-white" />
              </div>
              <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl translate-y-6">
                <Shield className="w-10 h-10 text-white" />
              </div>
            </div>
            <h2 className="text-4xl font-bold leading-tight">Plataforma Segura y Confiable</h2>
            <p className="text-lg text-white/80 leading-relaxed">
              Tus datos están protegidos con seguridad a nivel empresarial. Administra inscripciones, pagos y registros con total tranquilidad.
            </p>
          </motion.div>
        </div>
      </div>
    </>
  );
};

export default SignupPage;
