import supabase, { subscribeToTable } from '@/services/supabase/client.js';

const sanitizeOptions = (options = {}) => {
	const clean = { ...options };
	delete clean.$autoCancel;
	return clean;
};

const EXPAND_SELECTS = {
	inscripciones: {
		'estudiante_id,seccion_id,seccion_id.grado_id': '*, estudiante_id(*), seccion_id(*, grado_id(*))',
		detail: '*, estudiante_id(*), seccion_id(*, grado_id(*), sucursales:sucursal_id(id,nombre,codigo)), beca_id(*), plan_pago_id(*), organizaciones:organizacion_id(id,nombre,slug), sucursales:sucursal_id(id,nombre,codigo)',
	},
};

const toPocketBaseExpand = (record, table) => {
	if (table !== 'inscripciones' || !record) return record;
	const next = { ...record };

	const attachExpand = (field) => {
		if (record[field] && typeof record[field] === 'object') {
			next.expand = { ...(next.expand || {}), [field]: record[field] };
			next[field] = record[field].id;
		}
	};

	attachExpand('estudiante_id');
	attachExpand('beca_id');
	attachExpand('plan_pago_id');

	if (record.seccion_id && typeof record.seccion_id === 'object') {
		const seccion = { ...record.seccion_id };
		if (seccion.grado_id && typeof seccion.grado_id === 'object') {
			seccion.expand = { ...(seccion.expand || {}), grado_id: seccion.grado_id };
			seccion.grado_id = seccion.grado_id.id;
		}
		next.expand = { ...(next.expand || {}), seccion_id: seccion };
		next.seccion_id = seccion.id;
	}

	if (record.organizaciones) {
		next.expand = { ...(next.expand || {}), organizacion: record.organizaciones };
		delete next.organizaciones;
	}

	if (record.sucursales) {
		next.expand = { ...(next.expand || {}), sucursal: record.sucursales };
		delete next.sucursales;
	}

	return next;
};

class SupabaseCollectionAdapter {
	constructor(table) {
		this.table = table;
	}

	applyFilter(query, filter) {
		if (!filter) return query;

		const clauses = filter.split(' || ').map((part) => part.trim()).filter(Boolean);
		if (clauses.length > 1) {
			const orFilter = clauses
				.map((clause) => {
					const match = clause.match(/^([\w_]+)="([^"]*)"$/);
					return match ? `${match[1]}.eq.${match[2]}` : null;
				})
				.filter(Boolean)
				.join(',');
			return orFilter ? query.or(orFilter) : query;
		}

		const match = filter.match(/^([\w_]+)="([^"]*)"$/);
		if (!match) return query;
		return query.eq(match[1], match[2]);
	}

	applyOptions(query, options = {}) {
		const clean = sanitizeOptions(options);
		let nextQuery = this.applyFilter(query, clean.filter);

		if (clean.sort) {
			const ascending = !clean.sort.startsWith('-');
			const column = clean.sort.replace('-', '');
			nextQuery = nextQuery.order(column, { ascending });
		}

		return nextQuery;
	}

	getSelect(options = {}) {
		return options.expand ? (EXPAND_SELECTS[this.table]?.[options.expand] || '*') : '*';
	}

	async getFullList(options = {}) {
		const { data, error } = await this.applyOptions(supabase.from(this.table).select(this.getSelect(options)), options);
		if (error) throw error;
		return (data || []).map((record) => toPocketBaseExpand(record, this.table));
	}

	async getList(page = 1, perPage = 30, options = {}) {
		const from = (page - 1) * perPage;
		const to = from + perPage - 1;
		const { data, error, count } = await this
			.applyOptions(supabase.from(this.table).select(this.getSelect(options), { count: 'exact' }), options)
			.range(from, to);

		if (error) throw error;
		return { items: (data || []).map((record) => toPocketBaseExpand(record, this.table)), totalItems: count || 0, page, perPage };
	}

	async getOne(id, options = {}) {
		const { data, error } = await this
			.applyOptions(supabase.from(this.table).select(this.getSelect(options)), options)
			.eq('id', id)
			.single();

		if (error) throw error;
		return toPocketBaseExpand(data, this.table);
	}

	async create(data) {
		const payload = data instanceof FormData ? await this.formDataToPayload(data) : data;
		const { data: record, error } = await supabase
			.from(this.table)
			.insert(payload)
			.select()
			.single();

		if (error) throw error;
		return record;
	}

	async formDataToPayload(formData) {
		const payload = {};

		for (const [key, value] of formData.entries()) {
			if (value instanceof File) {
				const filePath = `${this.table}/${crypto.randomUUID()}-${value.name}`;
				const { data, error } = await supabase.storage
					.from('documentos-inscripcion')
					.upload(filePath, value, { upsert: false });

				if (error) throw error;

				const { data: signedUrl, error: signedUrlError } = await supabase.storage
					.from('documentos-inscripcion')
					.createSignedUrl(data.path, 60 * 60 * 24 * 365);

				if (signedUrlError) throw signedUrlError;

				payload[`${key}_url`] = signedUrl.signedUrl;
			} else {
				payload[key] = value;
			}
		}

		return payload;
	}

	async update(id, data) {
		const { data: record, error } = await supabase
			.from(this.table)
			.update(data)
			.eq('id', id)
			.select()
			.single();

		if (error) throw error;
		return record;
	}

	async delete(id) {
		const { error } = await supabase.from(this.table).delete().eq('id', id);
		if (error) throw error;
		return true;
	}

	subscribe(callback, options = {}) {
		return subscribeToTable({ table: this.table, ...options }, callback);
	}

	unsubscribe() {
		return undefined;
	}
}

const collections = new Map();

const pb = {
	collection: (name) => {
		if (!collections.has(name)) {
			collections.set(name, new SupabaseCollectionAdapter(name));
		}
		return collections.get(name);
	},
	authStore: {
		get isValid() {
			return false;
		},
		clear: () => supabase.auth.signOut(),
		onChange: () => () => {},
	},
};

export default pb;
