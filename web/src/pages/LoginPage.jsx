import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GraduationCap, AlertCircle, BookOpen, Users, Chrome } from 'lucide-react';
import { toast } from 'sonner';
import RoleService from '@/services/security/roleService.js';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(formData.email, formData.password);
      toast.success('Inicio de sesión exitoso');
      navigate(RoleService.getHomeForRole(result.user.role));
    } catch (err) {
      setError(err.message || 'Correo electrónico o contraseña incorrectos');
      toast.error('Falló el inicio de sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err.message || 'No se pudo iniciar con Google');
      toast.error('Falló el inicio con Google');
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Iniciar Sesión - EduManage</title>
      </Helmet>

      <div className="min-h-screen flex flex-col lg:flex-row">
        {/* Left Side - Form */}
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
              <h1 className="text-3xl font-bold tracking-tight text-foreground mb-2">Bienvenido de nuevo</h1>
              <p className="text-muted-foreground">Inicie sesión en su cuenta de EduManage</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Contraseña</Label>
                  <Link to="#" className="text-sm text-primary hover:underline">¿Olvidó su contraseña?</Link>
                </div>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="h-12"
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base bg-primary hover:bg-primary hover:opacity-90 transition-all"
                disabled={loading}
              >
                {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full h-12 text-base"
                disabled={loading}
                onClick={handleGoogleLogin}
              >
                <Chrome className="w-5 h-5 mr-2" />
                Continuar con Google
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                ¿No tiene una cuenta?{' '}
                <Link to="/signup" className="text-primary font-medium hover:underline">
                  Registrarse
                </Link>
              </p>
            </form>
          </motion.div>
        </div>

        {/* Right Side - Visual */}
        <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-[#001F3F] to-[#0074D9] p-12 items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative z-10 text-white max-w-lg text-center space-y-8"
          >
            <div className="flex justify-center gap-6 mb-8">
              <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl">
                <BookOpen className="w-10 h-10 text-white" />
              </div>
              <div className="w-20 h-20 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-2xl translate-y-6">
                <Users className="w-10 h-10 text-white" />
              </div>
            </div>
            <h2 className="text-4xl font-bold leading-tight">Empoderando la Educación con Tecnología</h2>
            <p className="text-lg text-white/80 leading-relaxed">
              Únase a miles de escuelas que utilizan EduManage para agilizar sus operaciones diarias, involucrar a los padres y enfocarse en lo más importante: el éxito estudiantil.
            </p>
          </motion.div>
        </div>
      </div>
    </>
  );
};

export default LoginPage;
