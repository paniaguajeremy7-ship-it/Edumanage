import DataCrudPage from '@/components/DataCrudPage.jsx';
import { paymentPlanFields } from '@/pages/crudConfigs.js';

const PlanesPage = () => (
	<DataCrudPage
		title="Planes de Pago"
		description="Gestionar planes de cuotas y montos en tiempo real"
		table="planes_pago"
		fields={paymentPlanFields}
	/>
);

export default PlanesPage;
