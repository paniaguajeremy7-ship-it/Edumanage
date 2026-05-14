import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import pb from '@/lib/pocketbaseClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const CentrosPage = () => {
  const [centros, setCentros] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCentro, setEditingCentro] = useState(null);
  const [formData, setFormData] = useState({ nombre: '', direccion: '', telefono: '', email: '', ciudad: '' });

  useEffect(() => { fetchCentros(); }, []);

  const fetchCentros = async () => {
    try {
      const records = await pb.collection('centros').getFullList({ $autoCancel: false });
      setCentros(records);
    } catch (error) {
      console.error('Error al cargar centros:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCentro) {
        await pb.collection('centros').update(editingCentro.id, formData, { $autoCancel: false });
        toast.success('Centro actualizado exitosamente');
      } else {
        await pb.collection('centros').create(formData, { $autoCancel: false });
        toast.success('Centro creado exitosamente');
      }
      setDialogOpen(false);
      resetForm();
      fetchCentros();
    } catch (error) {
      toast.error('Falló al guardar el centro');
    }
  };

  const handleEdit = (centro) => {
    setEditingCentro(centro);
    setFormData({ nombre: centro.nombre, direccion: centro.direccion, telefono: centro.telefono, email: centro.email, ciudad: centro.ciudad });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Está seguro de que desea eliminar este centro?')) {
      try {
        await pb.collection('centros').delete(id, { $autoCancel: false });
        toast.success('Centro eliminado exitosamente');
        fetchCentros();
      } catch (error) {
        toast.error('Falló al eliminar el centro');
      }
    }
  };

  const resetForm = () => {
    setFormData({ nombre: '', direccion: '', telefono: '', email: '', ciudad: '' });
    setEditingCentro(null);
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <>
      <Helmet><title>Centros - EduManage</title></Helmet>
      <div className="main-content">
        <div className="page-header flex items-center justify-between">
          <div>
            <h1 className="page-title">Centros</h1>
            <p className="page-description">Gestionar los centros escolares y ubicaciones</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-primary hover:bg-primary hover:opacity-90">
                <Plus className="w-4 h-4" /> Agregar Centro
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingCentro ? 'Editar Centro' : 'Agregar Nuevo Centro'}</DialogTitle>
                <DialogDescription>{editingCentro ? 'Actualizar información del centro' : 'Crear un nuevo centro escolar'}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2"><Label>Nombre</Label><Input name="nombre" value={formData.nombre} onChange={handleChange} required /></div>
                <div className="space-y-2"><Label>Dirección</Label><Input name="direccion" value={formData.direccion} onChange={handleChange} required /></div>
                <div className="space-y-2"><Label>Teléfono</Label><Input name="telefono" value={formData.telefono} onChange={handleChange} required /></div>
                <div className="space-y-2"><Label>Correo Electrónico</Label><Input name="email" type="email" value={formData.email} onChange={handleChange} required /></div>
                <div className="space-y-2"><Label>Ciudad</Label><Input name="ciudad" value={formData.ciudad} onChange={handleChange} required /></div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                  <Button type="submit" className="bg-primary hover:bg-primary hover:opacity-90">{editingCentro ? 'Actualizar' : 'Crear'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Todos los Centros</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <p>Cargando...</p> : centros.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Ciudad</TableHead>
                    <TableHead>Teléfono</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {centros.map((centro) => (
                    <TableRow key={centro.id}>
                      <TableCell className="font-medium">{centro.nombre}</TableCell>
                      <TableCell>{centro.ciudad}</TableCell>
                      <TableCell>{centro.telefono}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => handleEdit(centro)} className="btn-edit">
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button size="sm" onClick={() => handleDelete(centro.id)} className="btn-delete">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <p className="text-center py-8 text-muted-foreground">No se encontraron centros</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default CentrosPage;