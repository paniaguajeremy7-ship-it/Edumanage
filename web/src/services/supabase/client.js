import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

if (!hasSupabaseConfig) {
	console.warn('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. La app no podra conectarse a Supabase.');
}

export const supabase = createClient(SUPABASE_URL || 'http://localhost:54321', SUPABASE_ANON_KEY || 'missing-key', {
	auth: {
		autoRefreshToken: true,
		detectSessionInUrl: true,
		persistSession: true,
	},
	realtime: {
		params: {
			eventsPerSecond: 10,
		},
	},
});

export const getCurrentUser = async () => {
	const { data, error } = await supabase.auth.getUser();
	if (error) throw error;
	return data.user;
};

export const getCurrentSession = async () => {
	const { data, error } = await supabase.auth.getSession();
	if (error) throw error;
	return data.session;
};

export const subscribeToTable = ({ table, filter, event = '*', schema = 'public' }, callback) => {
	const channelName = `${schema}:${table}:${filter || 'all'}:${event}`;
	const subscription = supabase
		.channel(channelName)
		.on('postgres_changes', { event, schema, table, filter }, callback)
		.subscribe();

	return () => {
		supabase.removeChannel(subscription);
	};
};

export default supabase;
