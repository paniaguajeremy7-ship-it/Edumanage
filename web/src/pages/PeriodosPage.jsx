import DataCrudPage from '@/components/DataCrudPage.jsx';
import { periodFields } from '@/pages/crudConfigs.js';

const PeriodosPage = () => (
	<DataCrudPage
		title="Periodos Academicos"
		description="Gestionar periodos y fechas academicas"
		table="periodos"
		fields={periodFields}
	/>
);

export default PeriodosPage;
