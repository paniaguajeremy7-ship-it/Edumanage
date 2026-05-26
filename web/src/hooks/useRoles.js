import { useCallback, useEffect, useState } from 'react';
import RoleService from '@/services/security/roleService.js';
import { useAuth } from '@/contexts/AuthContext';

export const useRoles = () => {
	const { currentUser } = useAuth();
	const [roles, setRoles] = useState([]);
	const [permissions, setPermissions] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const refresh = useCallback(async () => {
		if (!currentUser?.id) {
			setRoles([]);
			setPermissions([]);
			setLoading(false);
			return;
		}

		setLoading(true);
		setError(null);
		try {
			const [userRoles, userPermissions] = await Promise.all([
				RoleService.getUserRoles(currentUser.id),
				RoleService.getUserPermissions(currentUser.id),
			]);
			setRoles(userRoles);
			setPermissions(userPermissions);
		} catch (err) {
			setError(err);
		} finally {
			setLoading(false);
		}
	}, [currentUser?.id]);

	useEffect(() => {
		refresh();
	}, [refresh]);

	const can = useCallback((permission) => RoleService.hasPermission(permissions, permission), [permissions]);

	return { roles, permissions, loading, error, can, refresh };
};

export default useRoles;
