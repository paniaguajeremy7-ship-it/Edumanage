import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import TenantService from '@/services/security/tenantService.js';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { toast } from 'sonner';

const EnrollmentForm = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [grados, setGrados] = useState([]);
  const [secciones, setSecciones] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [becas, setBecas] = useState([]);
  const [branch, setBranch] = useState(null);
  const [branchCode, setBranchCode] = useState('');
  const [loadingCatalogs, setLoadingCatalogs] = useState(false);
  const [formData, setFormData] = useState({
    // Step 1: Student data
    studentNombre: '',
    studentApellido: '',
    studentFechaNacimiento: '',
    studentGenero: '',
    gradoId: '',
    seccionId: '',
    // Step 2: Parent data
    parentNombre: '',
    parentApellido: '',
    parentEmail: '',
    parentTelefono: '',
    parentCedula: '',
    // Step 3: Documents (files)
    birthCertificate: null,
    studentPhoto: null,
    parentPhoto: null,
    // Step 4: Payment
    planPagoId: '',
    becaId: ''
  });

  const loadCatalogsForBranch = async () => {
    if (!branchCode.trim()) {
      toast.error('Ingresa el codigo de sucursal.');
      return;
    }

    setLoadingCatalogs(true);
    try {
      const validation = await TenantService.validateBranch({ codigo: branchCode.trim() });
      if (!validation.valid) throw new Error('La sucursal no existe o no esta activa.');

      const [gradosList, planesList, becasList] = await Promise.all([
        pb.collection('grados').getFullList({ filter: `sucursal_id="${validation.branch.id}"`, $autoCancel: false }),
        pb.collection('planes_pago').getFullList({ filter: `sucursal_id="${validation.branch.id}"`, $autoCancel: false }),
        pb.collection('becas').getFullList({ filter: `sucursal_id="${validation.branch.id}"`, $autoCancel: false })
      ]);

      setBranch(validation.branch);
      setGrados(gradosList.filter((item) => item.estado === 'activo'));
      setPlanes(planesList.filter((item) => item.estado === 'activo'));
      setBecas(becasList.filter((item) => item.estado === 'activo'));
      toast.success(`Sucursal validada: ${validation.branch.nombre}`);
    } catch (error) {
      setBranch(null);
      setGrados([]);
      setPlanes([]);
      setBecas([]);
      toast.error(error.message || 'No se pudo validar la sucursal');
    } finally {
      setLoadingCatalogs(false);
    }
  };

  useEffect(() => {
    if (formData.gradoId && branch?.id) {
      const fetchSecciones = async () => {
        try {
          const seccionesList = await pb.collection('secciones').getFullList({
            filter: `grado_id="${formData.gradoId}"`,
            $autoCancel: false
          });
          setSecciones(seccionesList.filter((seccion) => seccion.sucursal_id === branch.id && seccion.estado === 'activo'));
        } catch (error) {
          console.error('Error al cargar secciones:', error);
        }
      };
      fetchSecciones();
    }
  }, [formData.gradoId, branch?.id]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData({
      ...formData,
      [name]: files ? files[0] : value
    });
  };

  const handleSelectChange = (name, value) => {
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const nextStep = () => {
    if (currentStep === 1 && !branch?.id) {
      toast.error('Valida el codigo de sucursal antes de continuar.');
      return;
    }
    if (currentStep < 5) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleSubmit = async () => {
    try {
      // Create parent record
      if (!branch?.id) {
        throw new Error('Valida una sucursal antes de enviar la inscripcion.');
      }

      const selectedSection = secciones.find((seccion) => seccion.id === formData.seccionId);
      const tenantData = {
        organizacion_id: selectedSection?.organizacion_id || branch.organizacion_id,
        sucursal_id: selectedSection?.sucursal_id || branch.id,
      };

      const parentData = {
        nombre: formData.parentNombre,
        apellido: formData.parentApellido,
        email: formData.parentEmail,
        telefono: formData.parentTelefono,
        cedula: formData.parentCedula,
        auth_user_id: currentUser?.id || undefined,
        ...tenantData,
      };
      const parent = await pb.collection('padres').create(parentData, { $autoCancel: false });

      // Create student record
      const studentData = {
        nombre: formData.studentNombre,
        apellido: formData.studentApellido,
        fecha_nacimiento: formData.studentFechaNacimiento,
        genero: formData.studentGenero,
        padre_id: parent.id,
        email_padre: formData.parentEmail,
        telefono_padre: formData.parentTelefono,
        ...tenantData,
      };
      const student = await pb.collection('estudiantes').create(studentData, { $autoCancel: false });

      // Create enrollment record
      const enrollmentData = {
        estudiante_id: student.id,
        seccion_id: formData.seccionId,
        estado: 'pendiente',
        plan_pago_id: formData.planPagoId || undefined,
        beca_id: formData.becaId === 'none' ? undefined : formData.becaId || undefined,
        ...tenantData,
      };
      const enrollment = await pb.collection('inscripciones').create(enrollmentData, { $autoCancel: false });

      // Upload documents if provided
      if (formData.birthCertificate || formData.studentPhoto || formData.parentPhoto) {
        const docTypes = [
          { file: formData.birthCertificate, tipo: 'acta' },
          { file: formData.studentPhoto, tipo: 'foto_estudiante' },
          { file: formData.parentPhoto, tipo: 'foto_padre' }
        ];

        for (const doc of docTypes) {
          if (doc.file) {
            const docFormData = new FormData();
            docFormData.append('inscripcion_id', enrollment.id);
            docFormData.append('tipo', doc.tipo);
            docFormData.append('archivo', doc.file);
            await pb.collection('documentos_inscripcion').create(docFormData, { $autoCancel: false });
          }
        }
      }

      toast.success('Inscripción enviada exitosamente');
      navigate('/');
    } catch (error) {
      console.error('Error en inscripción:', error);
      toast.error('Falló la inscripción. Por favor, inténtelo de nuevo.');
    }
  };

  const steps = [
    { number: 1, title: 'Datos del Estudiante' },
    { number: 2, title: 'Datos del Padre' },
    { number: 3, title: 'Documentos' },
    { number: 4, title: 'Plan de Pago' },
    { number: 5, title: 'Confirmación' }
  ];

  const progress = (currentStep / 5) * 100;

  return (
    <>
      <Helmet>
        <title>Formulario de Inscripción - EduManage</title>
        <meta name="description" content="Complete el formulario de inscripción para su estudiante" />
      </Helmet>

      <div className="min-h-screen bg-muted/30 py-12 px-4">
        <div className="max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Inscripción de Estudiante</CardTitle>
              <CardDescription>Complete todos los pasos para inscribir a su estudiante</CardDescription>
              <div className="mt-4">
                <div className="flex justify-between mb-2">
                  {steps.map((step) => (
                    <div
                      key={step.number}
                      className={`flex items-center gap-2 ${
                        currentStep >= step.number ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          currentStep >= step.number
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        }`}
                      >
                        {currentStep > step.number ? <Check className="w-4 h-4" /> : step.number}
                      </div>
                      <span className="hidden md:inline text-sm">{step.title}</span>
                    </div>
                  ))}
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Step 1: Student Data */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Información del Estudiante</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="branchCode">Codigo de sucursal</Label>
                      <div className="flex gap-2">
                        <Input
                          id="branchCode"
                          value={branchCode}
                          onChange={(event) => setBranchCode(event.target.value)}
                          placeholder="Ej. SEDE-001"
                          className="text-foreground"
                        />
                        <Button type="button" onClick={loadCatalogsForBranch} disabled={loadingCatalogs}>
                          {loadingCatalogs ? 'Validando...' : 'Validar'}
                        </Button>
                      </div>
                      {branch && <p className="text-sm text-muted-foreground">Sucursal activa: {branch.nombre}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="studentNombre">Nombres</Label>
                      <Input
                        id="studentNombre"
                        name="studentNombre"
                        value={formData.studentNombre}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="studentApellido">Apellidos</Label>
                      <Input
                        id="studentApellido"
                        name="studentApellido"
                        value={formData.studentApellido}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="studentFechaNacimiento">Fecha de Nacimiento</Label>
                      <Input
                        id="studentFechaNacimiento"
                        name="studentFechaNacimiento"
                        type="date"
                        value={formData.studentFechaNacimiento}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="studentGenero">Género</Label>
                      <Select value={formData.studentGenero} onValueChange={(value) => handleSelectChange('studentGenero', value)}>
                        <SelectTrigger id="studentGenero" className="text-foreground">
                          <SelectValue placeholder="Seleccione el género" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="masculino">Masculino</SelectItem>
                          <SelectItem value="femenino">Femenino</SelectItem>
                          <SelectItem value="otro">Otro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="gradoId">Grado</Label>
                      <Select value={formData.gradoId} onValueChange={(value) => handleSelectChange('gradoId', value)}>
                        <SelectTrigger id="gradoId" className="text-foreground">
                          <SelectValue placeholder="Seleccione el grado" />
                        </SelectTrigger>
                        <SelectContent>
                          {grados.map((grado) => (
                            <SelectItem key={grado.id} value={grado.id}>
                              {grado.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="seccionId">Sección</Label>
                      <Select value={formData.seccionId} onValueChange={(value) => handleSelectChange('seccionId', value)} disabled={!formData.gradoId}>
                        <SelectTrigger id="seccionId" className="text-foreground">
                          <SelectValue placeholder="Seleccione la sección" />
                        </SelectTrigger>
                        <SelectContent>
                          {secciones.map((seccion) => (
                            <SelectItem key={seccion.id} value={seccion.id}>
                              {seccion.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Parent Data */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Información del Padre/Tutor</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="parentNombre">Nombres</Label>
                      <Input
                        id="parentNombre"
                        name="parentNombre"
                        value={formData.parentNombre}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="parentApellido">Apellidos</Label>
                      <Input
                        id="parentApellido"
                        name="parentApellido"
                        value={formData.parentApellido}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="parentEmail">Correo Electrónico</Label>
                      <Input
                        id="parentEmail"
                        name="parentEmail"
                        type="email"
                        value={formData.parentEmail}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="parentTelefono">Teléfono</Label>
                      <Input
                        id="parentTelefono"
                        name="parentTelefono"
                        type="tel"
                        value={formData.parentTelefono}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="parentCedula">Cédula o Documento de Identidad</Label>
                      <Input
                        id="parentCedula"
                        name="parentCedula"
                        value={formData.parentCedula}
                        onChange={handleChange}
                        required
                        className="text-foreground"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Documents */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Cargar Documentos</h3>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="birthCertificate">Acta de Nacimiento</Label>
                      <Input
                        id="birthCertificate"
                        name="birthCertificate"
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={handleChange}
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="studentPhoto">Foto del Estudiante</Label>
                      <Input
                        id="studentPhoto"
                        name="studentPhoto"
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        onChange={handleChange}
                        className="text-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="parentPhoto">Foto del Padre o Tutor</Label>
                      <Input
                        id="parentPhoto"
                        name="parentPhoto"
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        onChange={handleChange}
                        className="text-foreground"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Payment Plan */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Plan de Pago y Beca</h3>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="planPagoId">Plan de Pago</Label>
                      <Select value={formData.planPagoId} onValueChange={(value) => handleSelectChange('planPagoId', value)}>
                        <SelectTrigger id="planPagoId" className="text-foreground">
                          <SelectValue placeholder="Seleccione el plan de pago" />
                        </SelectTrigger>
                        <SelectContent>
                          {planes.map((plan) => (
                            <SelectItem key={plan.id} value={plan.id}>
                              {plan.nombre} - ${plan.monto_cuota} x {plan.cuotas} cuotas
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="becaId">Beca (Opcional)</Label>
                      <Select value={formData.becaId || 'none'} onValueChange={(value) => handleSelectChange('becaId', value)}>
                        <SelectTrigger id="becaId" className="text-foreground">
                          <SelectValue placeholder="Seleccione una beca" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Ninguna</SelectItem>
                          {becas.map((beca) => (
                            <SelectItem key={beca.id} value={beca.id}>
                              {beca.nombre} - {beca.porcentaje_descuento}% de descuento
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 5: Confirmation */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Confirmar Inscripción</h3>
                  <div className="bg-muted p-4 rounded-lg space-y-2">
                    <p><strong>Estudiante:</strong> {formData.studentNombre} {formData.studentApellido}</p>
                    <p><strong>Padre/Tutor:</strong> {formData.parentNombre} {formData.parentApellido}</p>
                    <p><strong>Correo Electrónico:</strong> {formData.parentEmail}</p>
                    <p><strong>Teléfono:</strong> {formData.parentTelefono}</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Al enviar este formulario, usted confirma que toda la información proporcionada es exacta y está completa.
                  </p>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Anterior
                </Button>
                {currentStep < 5 ? (
                  <Button onClick={nextStep} className="gap-2">
                    Siguiente
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button onClick={handleSubmit} className="gap-2">
                    <Check className="w-4 h-4" />
                    Enviar Inscripción
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default EnrollmentForm;
