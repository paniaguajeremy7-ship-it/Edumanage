import DataCrudPage from '@/components/DataCrudPage.jsx';
import { enrollmentFields } from '@/pages/crudConfigs.js';

const ParentInscripcionesPage = () => (
	<DataCrudPage
		title="Mis Inscripciones"
		description="Consulta y seguimiento de inscripciones visibles para tu cuenta"
		table="inscripciones"
		fields={enrollmentFields}
		readOnly
	/>
);

export default ParentInscripcionesPage;
