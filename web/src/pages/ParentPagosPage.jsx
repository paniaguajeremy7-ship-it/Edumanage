import DataCrudPage from '@/components/DataCrudPage.jsx';
import { transactionFields } from '@/pages/crudConfigs.js';

const ParentPagosPage = () => (
	<DataCrudPage
		title="Pagos Pendientes"
		description="Consulta de pagos y obligaciones visibles para tu cuenta"
		table="transacciones"
		fields={transactionFields}
		readOnly
	/>
);

export default ParentPagosPage;
