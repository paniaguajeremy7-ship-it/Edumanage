import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import TenantService from '@/services/security/tenantService.js';
import { useAuth } from '@/contexts/AuthContext';

const TenantContext = createContext(null);

export const useTenant = () => {
	const context = useContext(TenantContext);
	if (!context) throw new Error('useTenant must be used within TenantProvider');
	return context;
};

export const TenantProvider = ({ children }) => {
	const { currentUser } = useAuth();
	const [organization, setOrganization] = useState(null);
	const [branch, setBranch] = useState(null);
	const [branches, setBranches] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const refreshTenant = useCallback(async () => {
		if (!currentUser?.id) {
			setOrganization(null);
			setBranch(null);
			setBranches([]);
			setLoading(false);
			return;
		}

		setLoading(true);
		setError(null);
		try {
			const tenant = await TenantService.getUserTenant(currentUser.id);
			setOrganization(tenant?.organizaciones || null);
			setBranch(tenant?.sucursales || null);
			setBranches(await TenantService.listBranches(tenant?.organizacion_id));
		} catch (err) {
			setError(err);
		} finally {
			setLoading(false);
		}
	}, [currentUser?.id]);

	useEffect(() => {
		refreshTenant();
	}, [refreshTenant]);

	useEffect(() => {
		if (!currentUser?.id) return undefined;
		return TenantService.subscribeToTenant(currentUser.id, refreshTenant);
	}, [currentUser?.id, refreshTenant]);

	useEffect(() => {
		if (!organization?.id) return undefined;
		return TenantService.subscribeToBranches(organization.id, refreshTenant);
	}, [organization?.id, refreshTenant]);

	const setActiveBranch = async (sucursalId) => {
		const profile = await TenantService.setActiveBranch(currentUser.id, sucursalId);
		await refreshTenant();
		return profile;
	};

	const value = {
		organization,
		branch,
		branches,
		loading,
		error,
		refreshTenant,
		setActiveBranch,
	};

	return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
};

export default TenantProvider;
