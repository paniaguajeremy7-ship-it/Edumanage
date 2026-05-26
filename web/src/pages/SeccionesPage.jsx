import DataCrudPage from '@/components/DataCrudPage.jsx';
import { sectionFields } from '@/pages/crudConfigs.js';

const SeccionesPage = () => (
	<DataCrudPage
		title="Secciones"
		description="Gestionar secciones, aulas y cupos en tiempo real"
		table="secciones"
		fields={sectionFields}
	/>
);

export default SeccionesPage;
