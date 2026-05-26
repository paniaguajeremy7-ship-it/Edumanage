import React from 'react';
import DataCrudPage from '@/components/DataCrudPage.jsx';
import { teacherSectionFields } from '@/pages/crudConfigs.js';

const TeacherSectionsPage = () => (
	<DataCrudPage
		title="Secciones de Profesores"
		description="Asigna profesores a secciones para limitar calificaciones y estudiantes por RLS."
		table="teacher_sections"
		fields={teacherSectionFields}
		statusField="profesor_id"
	/>
);

export default TeacherSectionsPage;
