import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Bell, GraduationCap, FileCheck, CreditCard, Award } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

const StudentDashboard = () => {
	const { currentUser } = useAuth();
	const [student, setStudent] = useState(null);
	const [enrollments, setEnrollments] = useState([]);
	const [transactions, setTransactions] = useState([]);
	const [grades, setGrades] = useState([]);
	const [notifications, setNotifications] = useState([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const loadStudent = async () => {
			if (!currentUser?.id) return;
			setLoading(true);
			try {
				const students = await pb.collection('estudiantes').getFullList({
					filter: `auth_user_id="${currentUser.id}"`,
					$autoCancel: false,
				});
				const nextStudent = students[0] || null;
				setStudent(nextStudent);

				if (!nextStudent) {
					setEnrollments([]);
					setTransactions([]);
					setGrades([]);
					setNotifications([]);
					return;
				}

				const enrollmentList = await pb.collection('inscripciones').getFullList({
					filter: `estudiante_id="${nextStudent.id}"`,
					expand: 'detail',
					sort: '-fecha_inscripcion',
					$autoCancel: false,
				});
				setEnrollments(enrollmentList);

				const transactionList = await pb.collection('transacciones').getFullList({
					filter: `estudiante_id="${nextStudent.id}"`,
					sort: '-created_at',
					$autoCancel: false,
				});
				setTransactions(transactionList);

				const gradeList = await pb.collection('calificaciones').getFullList({
					filter: `estudiante_id="${nextStudent.id}"`,
					sort: '-fecha_registro',
					$autoCancel: false,
				});
				setGrades(gradeList);

				const notificationList = await pb.collection('notificaciones').getFullList({
					filter: `usuario_id="${currentUser.id}"`,
					sort: '-fecha_creacion',
					$autoCancel: false,
				});
				setNotifications(notificationList);
			} finally {
				setLoading(false);
			}
		};

		loadStudent();
	}, [currentUser?.id]);

	const pendingPayments = transactions.filter((transaction) => transaction.estado === 'pendiente');
	const activeEnrollment = enrollments[0];
	const activeSection = activeEnrollment?.expand?.seccion_id;
	const activeGrade = activeSection?.expand?.grado_id;
	const activeScholarship = activeEnrollment?.expand?.beca_id;
	const activeSchool = activeEnrollment?.expand?.sucursal || activeSection?.sucursales;

	return (
		<>
			<Helmet>
				<title>Portal Estudiantil - EduManage</title>
			</Helmet>
			<div className="main-content">
				<div className="page-header">
					<h1 className="page-title">Portal Estudiantil</h1>
					<p className="page-description">Consulta tus inscripciones, estado academico y pagos asociados.</p>
				</div>

				{loading ? (
					<div className="grid gap-6 md:grid-cols-3">
						<Skeleton className="h-28" />
						<Skeleton className="h-28" />
						<Skeleton className="h-28" />
					</div>
				) : (
					<>
						<div className="grid gap-6 md:grid-cols-4">
							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="flex items-center gap-2 text-sm"><GraduationCap className="h-4 w-4" /> Estudiante</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">{student ? `${student.nombre} ${student.apellido}` : 'Sin expediente'}</div>
									<p className="text-sm text-muted-foreground">{currentUser?.email}</p>
								</CardContent>
							</Card>
							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="flex items-center gap-2 text-sm"><FileCheck className="h-4 w-4" /> Inscripciones</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">{enrollments.length}</div>
									<p className="text-sm text-muted-foreground">Registros visibles para tu cuenta</p>
								</CardContent>
							</Card>
							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="flex items-center gap-2 text-sm"><CreditCard className="h-4 w-4" /> Pagos pendientes</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">{pendingPayments.length}</div>
									<p className="text-sm text-muted-foreground">Consulta con administracion para pagos</p>
								</CardContent>
							</Card>
							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="flex items-center gap-2 text-sm"><Award className="h-4 w-4" /> Beca</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="text-2xl font-bold">{activeScholarship?.nombre || 'Sin beca'}</div>
									<p className="text-sm text-muted-foreground">{activeScholarship ? `${activeScholarship.porcentaje_descuento}% descuento` : 'No asignada'}</p>
								</CardContent>
							</Card>
						</div>

						<Card className="mt-6">
							<CardHeader>
								<CardTitle>Mis inscripciones</CardTitle>
								<CardDescription>Estado y seccion asignada.</CardDescription>
							</CardHeader>
							<CardContent>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Escuela</TableHead>
											<TableHead>Grado</TableHead>
											<TableHead>Seccion</TableHead>
											<TableHead>Beca</TableHead>
											<TableHead>Estado</TableHead>
											<TableHead>Fecha</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{enrollments.map((enrollment) => (
											<TableRow key={enrollment.id}>
												<TableCell>{enrollment.expand?.sucursal?.nombre || enrollment.expand?.seccion_id?.sucursales?.nombre || activeSchool?.nombre || '-'}</TableCell>
												<TableCell>{enrollment.expand?.seccion_id?.expand?.grado_id?.nombre || '-'}</TableCell>
												<TableCell>{enrollment.expand?.seccion_id?.nombre || '-'}</TableCell>
												<TableCell>{enrollment.expand?.beca_id?.nombre || 'Sin beca'}</TableCell>
												<TableCell><Badge>{enrollment.estado}</Badge></TableCell>
												<TableCell>{new Date(enrollment.fecha_inscripcion).toLocaleDateString()}</TableCell>
											</TableRow>
										))}
										{enrollments.length === 0 && (
											<TableRow>
												<TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
													No hay inscripciones vinculadas a tu usuario todavia.
												</TableCell>
											</TableRow>
										)}
									</TableBody>
								</Table>
							</CardContent>
						</Card>

						<div className="mt-6 grid gap-6 lg:grid-cols-2">
							<Card>
								<CardHeader>
									<CardTitle>Mis calificaciones</CardTitle>
									<CardDescription>{activeGrade?.nombre ? `Curso actual: ${activeGrade.nombre} - ${activeSection?.nombre || ''}` : 'Notas publicadas por tus profesores.'}</CardDescription>
								</CardHeader>
								<CardContent>
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Materia</TableHead>
												<TableHead>Calificacion</TableHead>
												<TableHead>Observacion</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{grades.map((grade) => (
												<TableRow key={grade.id}>
													<TableCell>{grade.materia}</TableCell>
													<TableCell><Badge>{grade.calificacion}</Badge></TableCell>
													<TableCell>{grade.observacion || '-'}</TableCell>
												</TableRow>
											))}
											{grades.length === 0 && (
												<TableRow>
													<TableCell colSpan={3} className="py-8 text-center text-muted-foreground">No hay calificaciones publicadas.</TableCell>
												</TableRow>
											)}
										</TableBody>
									</Table>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" /> Notificaciones</CardTitle>
									<CardDescription>Mensajes y avisos de la escuela.</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									{notifications.map((notification) => (
										<div key={notification.id} className="rounded-md border p-3">
											<div className="flex items-center justify-between gap-3">
												<p className="font-medium">{notification.titulo}</p>
												<Badge>{notification.tipo}</Badge>
											</div>
											<p className="mt-1 text-sm text-muted-foreground">{notification.mensaje}</p>
										</div>
									))}
									{notifications.length === 0 && <p className="py-8 text-center text-muted-foreground">No tienes notificaciones.</p>}
								</CardContent>
							</Card>
						</div>
					</>
				)}
			</div>
		</>
	);
};

export default StudentDashboard;
