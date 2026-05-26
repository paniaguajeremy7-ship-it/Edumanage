import supabase from '../supabase/client.js';

export const ROLE_IDS = {
	DIRECTOR: 'director',
	ENCARGADO: 'encargado',
	PROFESOR: 'profesor',
	ESTUDIANTE: 'estudiante',
};

export const ROLE_HOME = {
	director: '/admin/dashboard',
	encargado: '/encargado/dashboard',
	profesor: '/staff/dashboard',
	estudiante: '/estudiante/dashboard',
};

export const DEFAULT_ROLE_PERMISSIONS = {
	director: ['*'],
	encargado: ['view_enrollments', 'manage_enrollments', 'view_student_info', 'view_own_payments', 'pay_online', 'download_receipts', 'upload_documents'],
	profesor: ['view_students', 'enter_grades', 'enter_attendance', 'view_own_grades'],
	estudiante: ['view_own_grades', 'view_own_attendance', 'download_transcript', 'view_own_payments'],
};

export class RoleService {
	static normalizeRole(role) {
		if (['admin'].includes(role)) return 'director';
		if (['padres', 'padre', 'staff', 'coordinador', 'contable'].includes(role)) return 'encargado';
		if (role === 'student') return 'estudiante';
		return role || 'encargado';
	}

	static hasPermission(permissions = [], permission) {
		return permissions.includes('*') || permissions.includes(permission);
	}

	static getHomeForRole(role) {
		return ROLE_HOME[this.normalizeRole(role)] || '/';
	}

	static async getProfile(userId) {
		const { data, error } = await supabase
			.from('profiles')
			.select('id, email, nombre, role_id, organizacion_id, sucursal_id, estado')
			.eq('id', userId)
			.maybeSingle();

		if (error) throw error;
		return data;
	}

	static async ensureProfile(user, defaults = {}) {
		if (!user?.id) return null;

		const existingProfile = await this.getProfile(user.id);
		const roleId = this.normalizeRole(existingProfile?.role_id || defaults.role || user.user_metadata?.role || 'encargado');
		const payload = {
			id: user.id,
			email: user.email,
			nombre: existingProfile?.nombre || defaults.nombre || user.user_metadata?.name || user.email,
			role_id: roleId,
			organizacion_id: existingProfile?.organizacion_id || defaults.organizacion_id || user.user_metadata?.organizacion_id || null,
			sucursal_id: existingProfile?.sucursal_id || defaults.sucursal_id || user.user_metadata?.sucursal_id || null,
			estado: 'activo',
			updated_at: new Date().toISOString(),
		};

		const { data, error } = await supabase
			.from('profiles')
			.upsert(payload, { onConflict: 'id' })
			.select()
			.single();

		if (error) throw error;
		return data;
	}

	static async getUserRoles(userId) {
		const { data, error } = await supabase
			.from('usuario_roles')
			.select('role_id, sucursal_id, vigente, roles_permisos(nombre, permisos)')
			.eq('usuario_id', userId)
			.eq('vigente', true);

		if (error) throw error;
		return data || [];
	}

	static async getUserPermissions(userId) {
		const roles = await this.getUserRoles(userId);
		const permissions = new Set();

		roles.forEach((role) => {
			const normalizedRole = this.normalizeRole(role.role_id);
			const rolePermissions = role.roles_permisos?.permisos || DEFAULT_ROLE_PERMISSIONS[normalizedRole] || [];
			rolePermissions.forEach((permission) => permissions.add(permission));
		});

		if (!permissions.size) {
			const profile = await this.getProfile(userId);
			(DEFAULT_ROLE_PERMISSIONS[this.normalizeRole(profile?.role_id)] || []).forEach((permission) => permissions.add(permission));
		}

		return [...permissions];
	}

	static async assignRoleToUser(userId, roleId, data = {}) {
		const normalizedRole = this.normalizeRole(roleId);
		const { data: record, error } = await supabase
			.from('usuario_roles')
			.upsert({
				usuario_id: userId,
				role_id: normalizedRole,
				organizacion_id: data.organizacion_id || null,
				sucursal_id: data.sucursal_id || null,
				vigente: true,
			}, { onConflict: 'usuario_id,role_id,sucursal_id' })
			.select()
			.single();

		if (error) throw error;
		return record;
	}

	static async revokeRoleFromUser(userId, roleId) {
		const { data, error } = await supabase
			.from('usuario_roles')
			.update({ vigente: false })
			.eq('usuario_id', userId)
			.eq('role_id', this.normalizeRole(roleId))
			.select();

		if (error) throw error;
		return data;
	}

	static async listRoles() {
		const { data, error } = await supabase
			.from('roles_permisos')
			.select('*')
			.eq('activo', true)
			.order('nombre');

		if (error) throw error;
		return data || [];
	}
}

export default RoleService;
