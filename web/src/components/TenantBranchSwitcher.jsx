import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTenant } from '@/contexts/TenantContext.jsx';
import { toast } from 'sonner';

const TenantBranchSwitcher = () => {
	const { organization, branch, branches, setActiveBranch, loading } = useTenant();
	const [saving, setSaving] = useState(false);

	if (!organization) return null;

	const handleChange = async (sucursalId) => {
		setSaving(true);
		try {
			await setActiveBranch(sucursalId);
			toast.success('Sucursal activa actualizada');
		} catch (error) {
			toast.error(error.message || 'No se pudo cambiar la sucursal');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="space-y-2">
			<div className="flex items-center gap-2 text-xs text-sidebar-foreground/60">
				<Building2 className="h-3.5 w-3.5" />
				<span className="truncate">{organization.nombre}</span>
			</div>
			<Select value={branch?.id || ''} onValueChange={handleChange} disabled={loading || saving || branches.length === 0}>
				<SelectTrigger className="h-9 border-sidebar-border bg-sidebar-accent text-sidebar-foreground">
					<SelectValue placeholder="Sucursal" />
				</SelectTrigger>
				<SelectContent>
					{branches.map((item) => (
						<SelectItem key={item.id} value={item.id}>
							{item.nombre} ({item.codigo})
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
};

export default TenantBranchSwitcher;
