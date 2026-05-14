import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-[#001F3F] text-white py-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#0074D9] rounded-xl flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold tracking-tight">EduManage</span>
            </div>
            <p className="text-white/70 max-w-xs">
              Gestión escolar moderna hecha simple. Optimice inscripciones, pagos y operaciones académicas.
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4 text-[#0074D9]">Enlaces Rápidos</h3>
            <ul className="space-y-2">
              <li><Link to="/" className="text-white/70 hover:text-white transition-colors">Inicio</Link></li>
              <li><Link to="/login" className="text-white/70 hover:text-white transition-colors">Iniciar Sesión</Link></li>
              <li><Link to="/enrollment" className="text-white/70 hover:text-white transition-colors">Inscripción</Link></li>
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4 text-[#0074D9]">Contáctanos</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-white/70">
                <Mail className="w-5 h-5 text-[#0074D9]" />
                <span>contacto@edumanage.com</span>
              </li>
              <li className="flex items-center gap-3 text-white/70">
                <Phone className="w-5 h-5 text-[#0074D9]" />
                <span>+1 (555) 123-4567</span>
              </li>
              <li className="flex items-center gap-3 text-white/70">
                <MapPin className="w-5 h-5 text-[#0074D9]" />
                <span>123 Avenida Educación, NY 10001</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-white/50 text-sm">
            © {new Date().getFullYear()} EduManage. Todos los derechos reservados.
          </p>
          <div className="flex gap-6 text-sm text-white/50">
            <span className="hover:text-white cursor-pointer transition-colors">Política de Privacidad</span>
            <span className="hover:text-white cursor-pointer transition-colors">Términos de Servicio</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;