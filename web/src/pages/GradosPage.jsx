import DataCrudPage from '@/components/DataCrudPage.jsx';
import { gradeFields } from '@/pages/crudConfigs.js';

const GradosPage = () => (
	<DataCrudPage
		title="Grados"
		description="Gestionar grados y niveles academicos en tiempo real"
		table="grados"
		fields={gradeFields}
	/>
);

export default GradosPage;
