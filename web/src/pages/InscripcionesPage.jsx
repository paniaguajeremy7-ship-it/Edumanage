import DataCrudPage from '@/components/DataCrudPage.jsx';
import { enrollmentFields } from '@/pages/crudConfigs.js';

const InscripcionesPage = () => (
	<DataCrudPage
		title="Inscripciones"
		description="Gestionar inscripciones y estados con datos en tiempo real"
		table="inscripciones"
		fields={enrollmentFields}
	/>
);

export default InscripcionesPage;
