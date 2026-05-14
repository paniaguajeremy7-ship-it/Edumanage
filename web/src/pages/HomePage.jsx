import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  GraduationCap, 
  Users, 
  CreditCard, 
  FileText, 
  Shield, 
  Zap,
  ArrowRight,
  Check
} from 'lucide-react';

const HomePage = () => {
  const features = [
    {
      icon: Users,
      title: 'Gestión Multi-rol',
      description: 'Paneles y permisos separados para administradores, personal y padres con control de acceso basado en roles.'
    },
    {
      icon: CreditCard,
      title: 'Integración de Pagos',
      description: 'Integración fluida con Stripe para el pago de colegiaturas, becas y planes de pago flexibles.'
    },
    {
      icon: FileText,
      title: 'Seguimiento de Documentos',
      description: 'Almacenamiento seguro y gestión de documentos de inscripción, registros estudiantiles y archivos académicos.'
    },
    {
      icon: Shield,
      title: 'Autenticación Segura',
      description: 'Seguridad a nivel empresarial con almacenamiento de datos encriptado y permisos de acceso basados en roles.'
    },
    {
      icon: Zap,
      title: 'Actualizaciones en Tiempo Real',
      description: 'Notificaciones instantáneas del estado de inscripción, confirmaciones de pago y anuncios importantes.'
    },
    {
      icon: GraduationCap,
      title: 'Gestión Académica',
      description: 'Control total sobre períodos académicos, calificaciones, secciones y flujos de inscripción de estudiantes.'
    }
  ];

  const plans = [
    {
      name: 'Básico',
      price: '49',
      description: 'Perfecto para escuelas pequeñas',
      features: [
        'Hasta 100 estudiantes',
        'Reportes básicos',
        'Soporte por correo',
        'Procesamiento de pagos',
        'Almacenamiento (5GB)'
      ]
    },
    {
      name: 'Profesional',
      price: '149',
      description: 'Para instituciones en crecimiento',
      features: [
        'Hasta 500 estudiantes',
        'Análisis avanzado',
        'Soporte prioritario',
        'Planes de pago personalizados',
        'Almacenamiento (50GB)',
        'Soporte multi-centro'
      ],
      highlighted: true
    },
    {
      name: 'Empresarial',
      price: 'Personalizado',
      description: 'Para organizaciones grandes',
      features: [
        'Estudiantes ilimitados',
        'Integraciones personalizadas',
        'Soporte dedicado',
        'Opciones de marca blanca',
        'Almacenamiento ilimitado',
        'Características avanzadas de seguridad'
      ]
    }
  ];

  return (
    <>
      <Helmet>
        <title>EduManage - Sistema de Gestión Escolar</title>
        <meta name="description" content="Solución completa de gestión escolar con acceso multi-rol, integración de pagos y seguimiento de documentos." />
      </Helmet>

      <div className="min-h-screen">
        {/* Header */}
        <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">EduManage</span>
              </div>
              <div className="flex items-center gap-4">
                <Link to="/login">
                  <Button variant="ghost">Iniciar Sesión</Button>
                </Link>
                <Link to="/signup">
                  <Button>Comenzar</Button>
                </Link>
              </div>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative py-20 lg:py-32 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-accent/5" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6" style={{letterSpacing: '-0.02em'}}>
                  Gestión escolar moderna y sencilla
                </h1>
                <p className="text-lg text-muted-foreground mb-8 leading-relaxed max-w-prose">
                  Optimice inscripciones, pagos y operaciones académicas con nuestra plataforma integral diseñada para instituciones educativas de todos los tamaños.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link to="/signup">
                    <Button size="lg" className="gap-2">
                      Iniciar prueba gratis
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link to="/enrollment">
                    <Button size="lg" variant="outline">
                      Solicitar demo
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="relative">
                <img
                  src="https://images.unsplash.com/photo-1686061592689-312bbfb5c055"
                  alt="Aula moderna con estudiantes utilizando tecnología para aprender"
                  className="rounded-2xl shadow-2xl w-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Todo lo que necesita para administrar su escuela</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Funciones potentes diseñadas para simplificar la administración y mejorar la experiencia educativa.
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <Card key={index} className="border-border hover:shadow-lg transition-all duration-200">
                    <CardHeader>
                      <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                        <Icon className="w-6 h-6 text-accent" />
                      </div>
                      <CardTitle className="text-xl">{feature.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription className="text-base leading-relaxed">
                        {feature.description}
                      </CardDescription>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Precios simples y transparentes</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Elija el plan que mejor se adapte a las necesidades de su institución
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {plans.map((plan, index) => (
                <Card 
                  key={index} 
                  className={`relative ${
                    plan.highlighted 
                      ? 'border-primary shadow-lg scale-105' 
                      : 'border-border'
                  }`}
                >
                  {plan.highlighted && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium">
                      Recomendado
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                    <div className="mt-4">
                      <span className="text-4xl font-bold">
                        {plan.price === 'Personalizado' ? plan.price : `$${plan.price}`}
                      </span>
                      {plan.price !== 'Personalizado' && (
                        <span className="text-muted-foreground">/mes</span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {plan.features.map((feature, fIndex) => (
                        <li key={fIndex} className="flex items-start gap-2">
                          <Check className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button 
                      className="w-full mt-6" 
                      variant={plan.highlighted ? 'default' : 'outline'}
                    >
                      {plan.price === 'Personalizado' ? 'Contactar ventas' : 'Empezar ahora'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-primary text-primary-foreground">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              ¿Listo para transformar la gestión de su escuela?
            </h2>
            <p className="text-lg mb-8 text-primary-foreground/90">
              Únase a cientos de instituciones que ya utilizan EduManage para optimizar sus operaciones.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link to="/signup">
                <Button size="lg" variant="secondary">
                  Iniciar prueba gratis
                </Button>
              </Link>
              <Link to="/enrollment">
                <Button size="lg" variant="outline" className="bg-transparent border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10">
                  Solicitar demo
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-secondary text-secondary-foreground py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-accent-foreground" />
                </div>
                <span className="font-semibold">EduManage</span>
              </div>
              <div className="flex gap-6 text-sm">
                <span>Política de Privacidad</span>
                <span>Términos de Servicio</span>
              </div>
              <p className="text-sm text-secondary-foreground/80">
                © {new Date().getFullYear()} EduManage. Todos los derechos reservados.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};

export default HomePage;