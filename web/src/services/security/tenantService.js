import supabase, { subscribeToTable } from '../supabase/client.js';

export class TenantService {
	static async createOrganization({ nombre, slug }) {
		const { data, error } = await supabase
			.from('organizaciones')
			.insert({ nombre, slug, estado: 'activa' })
			.select()
			.single();

		if (error) throw error;
		return data;
	}

	static async updateOrganization(id, payload) {
		const { data, error } = await supabase
			.from('organizaciones')
			.update({ ...payload, updated_at: new Date().toISOString() })
			.eq('id', id)
			.select()
			.single();

		if (error) throw error;
		return data;
	}

	static async createBranch(payload) {
		const { data, error } = await supabase
			.from('sucursales')
			.insert({ ...payload, estado: payload.estado || 'activa' })
			.select()
			.single();

		if (error) throw error;
		return data;
	}

	static async updateBranch(id, payload) {
		const { data, error } = await supabase
			.from('sucursales')
			.update({ ...payload, updated_at: new Date().toISOString() })
			.eq('id', id)
			.select()
			.single();

		if (error) throw error;
		return data;
	}

	static async getUserTenant(userId) {
		const { data, error } = await supabase
			.from('profiles')
			.select(`
				organizacion_id,
				sucursal_id,
				organizaciones:organizacion_id(id, nombre, slug, estado),
				sucursales:sucursal_id(id, nombre, codigo, estado)
			`)
			.eq('id', userId)
			.maybeSingle();

		if (error) throw error;
		return data;
	}

	static async listBranches(organizacionId) {
		if (!organizacionId) return [];

		const { data, error } = await supabase
			.from('sucursales')
			.select('id, organizacion_id, codigo, nombre, direccion, estado')
			.eq('organizacion_id', organizacionId)
			.eq('estado', 'activa')
			.order('nombre');

		if (error) throw error;
		return data || [];
	}

	static async validateBranch({ organizacionId, sucursalId, codigo }) {
		let query = supabase
			.from('sucursales')
			.select('id, organizacion_id, codigo, nombre, estado')
			.eq('estado', 'activa');

		if (organizacionId) query = query.eq('organizacion_id', organizacionId);
		if (sucursalId) query = query.eq('id', sucursalId);
		if (codigo) query = query.eq('codigo', codigo);

		const { data, error } = await query.maybeSingle();
		if (error) throw error;
		return { valid: Boolean(data), branch: data };
	}

	static async setActiveBranch(userId, sucursalId) {
		const validation = await this.validateBranch({ sucursalId });
		if (!validation.valid) {
			throw new Error('La sucursal seleccionada no existe o no esta activa.');
		}

		const { data, error } = await supabase
			.from('profiles')
			.update({
				organizacion_id: validation.branch.organizacion_id,
				sucursal_id: validation.branch.id,
				updated_at: new Date().toISOString(),
			})
			.eq('id', userId)
			.select()
			.single();

		if (error) throw error;
		return data;
	}

	static subscribeToTenant(userId, callback) {
		return subscribeToTable(
			{
				table: 'profiles',
				filter: `id=eq.${userId}`,
				event: 'UPDATE',
			},
			(payload) => callback(payload.new),
		);
	}

	static subscribeToBranches(organizacionId, callback) {
		return subscribeToTable(
			{
				table: 'sucursales',
				filter: `organizacion_id=eq.${organizacionId}`,
				event: '*',
			},
			callback,
		);
	}
}

export default TenantService;
