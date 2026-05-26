import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import supabase, { hasSupabaseConfig } from '@/services/supabase/client.js';
import RoleService from '@/services/security/roleService.js';

const AuthContext = createContext(null);

export const useAuth = () => {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth must be used within AuthProvider');
	}
	return context;
};

export const AuthProvider = ({ children }) => {
	const [session, setSession] = useState(null);
	const [currentUser, setCurrentUser] = useState(null);
	const [profile, setProfile] = useState(null);
	const [userRole, setUserRole] = useState(null);
	const [permissions, setPermissions] = useState([]);
	const [initialLoading, setInitialLoading] = useState(true);

	const hydrateUser = useCallback(async (authSession) => {
		const user = authSession?.user || null;
		setSession(authSession || null);
		setCurrentUser(user);

		if (!user) {
			setProfile(null);
			setUserRole(null);
			setPermissions([]);
			return null;
		}

		const nextProfile = await RoleService.ensureProfile(user);
		const nextPermissions = await RoleService.getUserPermissions(user.id);
		setProfile(nextProfile);
		setUserRole(RoleService.normalizeRole(nextProfile?.role_id || user.user_metadata?.role));
		setPermissions(nextPermissions);
		return nextProfile;
	}, []);

	useEffect(() => {
		let mounted = true;

		const loadSession = async () => {
			try {
				const { data, error } = await supabase.auth.getSession();
				if (error) throw error;
				if (mounted) await hydrateUser(data.session);
			} catch (error) {
				console.error('Auth session error:', error);
			} finally {
				if (mounted) setInitialLoading(false);
			}
		};

		loadSession();

		const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
			hydrateUser(nextSession).finally(() => setInitialLoading(false));
		});

		return () => {
			mounted = false;
			listener.subscription.unsubscribe();
		};
	}, [hydrateUser]);

	const login = async (email, password) => {
		const { data, error } = await supabase.auth.signInWithPassword({ email, password });
		if (error) {
			const message = error.message === 'Invalid login credentials'
				? 'Correo o contrasena incorrectos. Si aun no tienes cuenta, registrate primero o usa Google.'
				: error.message || 'No se pudo iniciar sesion';
			throw new Error(message);
		}
		const nextProfile = await hydrateUser(data.session);
		return { success: true, user: { ...data.user, role: nextProfile?.role_id } };
	};

	const loginWithGoogle = async (redirectPath = '/login') => {
		const redirectTo = `${window.location.origin}${redirectPath}`;
		const { data, error } = await supabase.auth.signInWithOAuth({
			provider: 'google',
			options: { redirectTo },
		});
		if (error) throw new Error(error.message || 'No se pudo iniciar con Google');
		return data;
	};

	const signup = async (email, password, _passwordConfirm, role, additionalData = {}) => {
		const requestedRole = RoleService.normalizeRole(role);
		const normalizedRole = ['encargado', 'estudiante'].includes(requestedRole) ? requestedRole : 'encargado';
		const metadata = {
			role: normalizedRole,
			name: additionalData.nombre || email,
		};

		if (additionalData.organizacion_id) metadata.organizacion_id = additionalData.organizacion_id;
		if (additionalData.sucursal_id) metadata.sucursal_id = additionalData.sucursal_id;

		const { data, error } = await supabase.auth.signUp({
			email,
			password,
			options: {
				emailRedirectTo: `${window.location.origin}/login`,
				data: metadata,
			},
		});

		if (error) {
			const rawMessage = error.message || '';
			const message = rawMessage.includes('already registered') || rawMessage.includes('already been registered')
				? 'Ese correo ya esta registrado. Inicia sesion o usa otro correo.'
				: rawMessage.includes('Database error saving new user')
					? 'Supabase no pudo crear el perfil. Ejecuta las migraciones de roles/estudiantes y vuelve a intentar.'
					: rawMessage.includes('Password')
						? 'La contrasena no cumple los requisitos de seguridad.'
						: rawMessage || 'No se pudo crear la cuenta.';
			throw new Error(message);
		}

		if (data.session) {
			const nextProfile = await RoleService.ensureProfile(data.user, {
				...additionalData,
				role: normalizedRole,
			});
			await hydrateUser(data.session);
			return { success: true, user: { ...data.user, role: nextProfile?.role_id || normalizedRole } };
		}

		return { success: true, user: { ...data.user, role: normalizedRole }, needsEmailConfirmation: true };
	};

	const logout = async () => {
		await supabase.auth.signOut();
		setSession(null);
		setCurrentUser(null);
		setProfile(null);
		setUserRole(null);
		setPermissions([]);
	};

	const value = useMemo(() => ({
		currentUser,
		profile,
		userRole,
		permissions,
		session,
		login,
		loginWithGoogle,
		logout,
		signup,
		hasSupabaseConfig,
		isAuthenticated: Boolean(session?.user),
	}), [currentUser, profile, userRole, permissions, session]);

	if (initialLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-center">
					<div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
					<p className="text-muted-foreground">Cargando sesion...</p>
				</div>
			</div>
		);
	}

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
