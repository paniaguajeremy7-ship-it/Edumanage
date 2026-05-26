import supabase from '@/services/supabase/client.js';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export class AdminService {
	static async authHeaders() {
		const { data, error } = await supabase.auth.getSession();
		if (error) throw error;
		const token = data.session?.access_token;
		if (!token) throw new Error('Debes iniciar sesion para administrar usuarios.');

		return {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${token}`,
		};
	}

	static async listTenantUsers() {
		const response = await fetch(`${API_BASE_URL}/admin/users`, {
			headers: await this.authHeaders(),
		});
		return this.handleResponse(response);
	}

	static async inviteUser(payload) {
		const response = await fetch(`${API_BASE_URL}/admin/invite-user`, {
			method: 'POST',
			headers: await this.authHeaders(),
			body: JSON.stringify(payload),
		});
		return this.handleResponse(response);
	}

	static async registerStaffUser(payload) {
		const response = await fetch(`${API_BASE_URL}/admin/register`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		});
		return this.handleResponse(response);
	}

	static async updateUserRole(userId, payload) {
		const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/role`, {
			method: 'PATCH',
			headers: await this.authHeaders(),
			body: JSON.stringify(payload),
		});
		return this.handleResponse(response);
	}

	static async handleResponse(response) {
		const data = await response.json().catch(() => ({}));
		if (!response.ok) throw new Error(data.error || 'No se pudo completar la operacion.');
		return data;
	}
}

export default AdminService;
