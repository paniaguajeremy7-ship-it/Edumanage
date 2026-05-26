import DataCrudPage from '@/components/DataCrudPage.jsx';
import { enrollmentFields } from '@/pages/crudConfigs.js';

const StaffInscripcionesPage = () => (
	<DataCrudPage
		title="Inscripciones"
		description="Gestion operativa de inscripciones para el personal"
		table="inscripciones"
		fields={enrollmentFields}
	/>
);

export default StaffInscripcionesPage;
