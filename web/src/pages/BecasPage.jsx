import DataCrudPage from '@/components/DataCrudPage.jsx';
import { scholarshipFields } from '@/pages/crudConfigs.js';

const BecasPage = () => (
	<DataCrudPage
		title="Becas"
		description="Gestionar becas y descuentos en tiempo real"
		table="becas"
		fields={scholarshipFields}
	/>
);

export default BecasPage;
