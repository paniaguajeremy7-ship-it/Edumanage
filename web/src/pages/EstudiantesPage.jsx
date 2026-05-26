import DataCrudPage from '@/components/DataCrudPage.jsx';
import { studentFields } from '@/pages/crudConfigs.js';

const EstudiantesPage = () => (
	<DataCrudPage
		title="Estudiantes"
		description="Directorio y gestion de estudiantes en tiempo real"
		table="estudiantes"
		fields={studentFields}
	/>
);

export default EstudiantesPage;
