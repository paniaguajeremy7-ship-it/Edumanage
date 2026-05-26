import DataCrudPage from '@/components/DataCrudPage.jsx';
import { gradebookFields } from '@/pages/crudConfigs.js';

const CalificacionesPage = () => (
	<DataCrudPage
		title="Calificaciones"
		description="Registro y seguimiento de notas por estudiante, curso y periodo."
		table="calificaciones"
		fields={gradebookFields}
		sort="-fecha_registro"
	/>
);

export default CalificacionesPage;
