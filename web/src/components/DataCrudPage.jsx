import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import pb from '@/lib/pocketbaseClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const coerceValue = (field, value) => {
	if (value === 'none') return null;
	if (field.type === 'number') return value === '' ? null : Number(value);
	if (field.type === 'boolean') return value === 'true';
	return value || null;
};

const toFormDefaults = (fields) => fields.reduce((acc, field) => {
	acc[field.name] = field.defaultValue ?? '';
	return acc;
}, {});

const displayValue = (record, field) => {
	const value = record[field.name];
	if (field.type === 'boolean') return value ? 'Si' : 'No';
	if (field.type === 'currency') return Number(value || 0).toLocaleString('es-DO', { style: 'currency', currency: 'DOP' });
	if (field.type === 'date' && value) return new Date(value).toLocaleDateString();
	return value ?? '-';
};

const DataCrudPage = ({ title, description, table, fields, statusField = 'estado', sort = '-created_at', readOnly = false }) => {
	const [records, setRecords] = useState([]);
	const [formData, setFormData] = useState(() => toFormDefaults(fields));
	const [editing, setEditing] = useState(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);

	const visibleFields = useMemo(() => fields.filter((field) => !field.hidden), [fields]);

	const loadRecords = useCallback(async () => {
		setLoading(true);
		try {
			const data = await pb.collection(table).getFullList({ sort, $autoCancel: false });
			setRecords(data);
		} catch (error) {
			console.error(`Error cargando ${table}:`, error);
			toast.error(`No se pudo cargar ${title}`);
		} finally {
			setLoading(false);
		}
	}, [sort, table, title]);

	useEffect(() => {
		loadRecords();
		const unsubscribe = pb.collection(table).subscribe(loadRecords);
		return () => unsubscribe?.();
	}, [loadRecords, table]);

	const resetForm = () => {
		setEditing(null);
		setFormData(toFormDefaults(fields));
	};

	const handleEdit = (record) => {
		setEditing(record);
		setFormData(fields.reduce((acc, field) => {
			acc[field.name] = record[field.name] ?? field.defaultValue ?? '';
			return acc;
		}, {}));
	};

	const handleSubmit = async (event) => {
		event.preventDefault();
		setSaving(true);
		try {
			const payload = fields.reduce((acc, field) => {
				if (field.readOnly) return acc;
				acc[field.name] = coerceValue(field, formData[field.name]);
				return acc;
			}, {});

			if (editing) {
				await pb.collection(table).update(editing.id, payload, { $autoCancel: false });
				toast.success(`${title} actualizado`);
			} else {
				await pb.collection(table).create(payload, { $autoCancel: false });
				toast.success(`${title} creado`);
			}
			resetForm();
			await loadRecords();
		} catch (error) {
			console.error(`Error guardando ${table}:`, error);
			toast.error(`No se pudo guardar ${title}`);
		} finally {
			setSaving(false);
		}
	};

	const handleDelete = async (record) => {
		if (!window.confirm(`Eliminar ${title.toLowerCase()}?`)) return;
		try {
			await pb.collection(table).delete(record.id, { $autoCancel: false });
			toast.success(`${title} eliminado`);
			await loadRecords();
		} catch (error) {
			console.error(`Error eliminando ${table}:`, error);
			toast.error(`No se pudo eliminar ${title}`);
		}
	};

	const renderInput = (field) => {
		if (field.options?.length) {
			return (
				<Select value={String(formData[field.name] ?? 'none')} onValueChange={(value) => setFormData({ ...formData, [field.name]: value })}>
					<SelectTrigger>
						<SelectValue placeholder={field.label} />
					</SelectTrigger>
					<SelectContent>
						{field.optional && <SelectItem value="none">Ninguno</SelectItem>}
						{field.options.map((option) => (
							<SelectItem key={option.value} value={String(option.value)}>{option.label}</SelectItem>
						))}
					</SelectContent>
				</Select>
			);
		}

		return (
			<Input
				name={field.name}
				type={field.type === 'number' || field.type === 'currency' ? 'number' : field.type || 'text'}
				step={field.step || (field.type === 'currency' ? '0.01' : undefined)}
				value={formData[field.name] ?? ''}
				onChange={(event) => setFormData({ ...formData, [field.name]: event.target.value })}
				required={field.required}
			/>
		);
	};

	return (
		<>
			<Helmet>
				<title>{title} - EduManage</title>
				<meta name="description" content={description} />
			</Helmet>
			<div className="main-content">
				<div className="page-header flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h1 className="page-title">{title}</h1>
						<p className="page-description">{description}</p>
					</div>
					<Button variant="outline" onClick={loadRecords} className="gap-2">
						<RefreshCw className="h-4 w-4" />
						Actualizar
					</Button>
				</div>

				<div className={readOnly ? 'grid gap-6' : 'grid gap-6 lg:grid-cols-[360px_1fr]'}>
					{!readOnly && (
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2">
									<Plus className="h-5 w-5" />
									{editing ? 'Editar registro' : 'Nuevo registro'}
								</CardTitle>
								<CardDescription>Los cambios se guardan directamente en Supabase.</CardDescription>
							</CardHeader>
							<CardContent>
								<form onSubmit={handleSubmit} className="space-y-4">
									{fields.filter((field) => !field.readOnly).map((field) => (
										<div key={field.name} className="space-y-2">
											<Label>{field.label}</Label>
											{renderInput(field)}
										</div>
									))}
									<div className="flex gap-2">
										<Button type="submit" disabled={saving} className="gap-2">
											<Save className="h-4 w-4" />
											{saving ? 'Guardando...' : 'Guardar'}
										</Button>
										{editing && <Button type="button" variant="outline" onClick={resetForm}>Cancelar</Button>}
									</div>
								</form>
							</CardContent>
						</Card>
					)}

					<Card>
						<CardHeader>
							<CardTitle>Registros</CardTitle>
							<CardDescription>{loading ? 'Cargando...' : `${records.length} registros`}</CardDescription>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										{visibleFields.map((field) => <TableHead key={field.name}>{field.label}</TableHead>)}
										{!readOnly && <TableHead>Acciones</TableHead>}
									</TableRow>
								</TableHeader>
								<TableBody>
									{records.map((record) => (
										<TableRow key={record.id}>
											{visibleFields.map((field) => (
												<TableCell key={field.name}>
													{field.name === statusField && record[field.name] ? <Badge>{record[field.name]}</Badge> : displayValue(record, field)}
												</TableCell>
											))}
											{!readOnly && (
												<TableCell>
													<div className="flex gap-2">
														<Button type="button" size="sm" variant="outline" onClick={() => handleEdit(record)}>Editar</Button>
														<Button type="button" size="sm" variant="destructive" onClick={() => handleDelete(record)}>
															<Trash2 className="h-4 w-4" />
														</Button>
													</div>
												</TableCell>
											)}
										</TableRow>
									))}
									{!loading && records.length === 0 && (
										<TableRow>
											<TableCell colSpan={visibleFields.length + (readOnly ? 0 : 1)} className="py-10 text-center text-muted-foreground">
												No hay registros todavia.
											</TableCell>
										</TableRow>
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</div>
			</div>
		</>
	);
};

export default DataCrudPage;
