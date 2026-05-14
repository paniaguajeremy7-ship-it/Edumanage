import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
	throw new Error('Faltan variables de entorno de Supabase');
}

/**
 * Cliente Supabase singleton
 * @type {import('@supabase/supabase-js').SupabaseClient}
 */
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Obtiene el usuario actual autenticado
 * @returns {Promise<Object|null>}
 */
export const getCurrentUser = async () => {
	const { data: { user } } = await supabase.auth.getUser();
	return user;
};

/**
 * Obtiene la sesión actual
 * @returns {Promise<Object|null>}
 */
export const getCurrentSession = async () => {
	const { data: { session } } = await supabase.auth.getSession();
	return session;
};

export default supabase;
