import { Helmet } from 'react-helmet';
import { AdminReportsDashboard } from '@/components/AdminReportsDashboard.jsx';

const StaffReportesPage = () => (
	<>
		<Helmet>
			<title>Reportes - EduManage</title>
			<meta name="description" content="Reportes operativos en tiempo real" />
		</Helmet>
		<AdminReportsDashboard />
	</>
);

export default StaffReportesPage;
