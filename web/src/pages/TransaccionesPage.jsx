import DataCrudPage from '@/components/DataCrudPage.jsx';
import { transactionFields } from '@/pages/crudConfigs.js';

const TransaccionesPage = () => (
	<DataCrudPage
		title="Transacciones"
		description="Historial y gestion de pagos conectados a Supabase"
		table="transacciones"
		fields={transactionFields}
	/>
);

export default TransaccionesPage;
