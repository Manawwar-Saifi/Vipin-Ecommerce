import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Grid, Chip,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const INIT = { name: '', slug: '', description: '' };

export default function AdminTagsPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 15 });
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState(INIT);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'tags', paginationModel],
    queryFn: async () => {
      const r = await adminApi.getTagsApi({ page: paginationModel.page + 1, limit: paginationModel.pageSize });
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const autoSlug = (name) => name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const f = (field) => ({ value: form[field], onChange: (e) => setForm((p) => ({ ...p, [field]: e.target.value })) });

  const createMut = useMutation({
    mutationFn: adminApi.createTagApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'tags'] }); toast.success('Tag created'); setDialog(false); setForm(INIT); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateTagApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'tags'] }); toast.success('Tag updated'); setDialog(false); setForm(INIT); setEditId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteTagApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'tags'] }); toast.success('Tag deleted'); setConfirmDelete(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openEdit = (row) => {
    setEditId(row._id);
    setForm({ name: row.name || '', slug: row.slug || '', description: row.description || '' });
    setDialog(true);
  };

  const handleSave = () => {
    const payload = { ...form, slug: form.slug || autoSlug(form.name) };
    if (editId) updateMut.mutate({ id: editId, data: payload });
    else createMut.mutate(payload);
  };

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    {
      field: 'name', headerName: 'Tag', flex: 1, minWidth: 160,
      renderCell: (p) => <Chip label={p.value} size="small" variant="outlined" />,
    },
    { field: 'slug', headerName: 'Slug', width: 200, renderCell: (p) => <Typography variant="caption" fontFamily="monospace">{p.value}</Typography> },
    { field: 'description', headerName: 'Description', flex: 1, minWidth: 200, valueFormatter: (v) => v || '—' },
    { field: 'productCount', headerName: 'Products', width: 90, align: 'center', valueFormatter: (v) => v ?? '—' },
    {
      field: 'actions', headerName: 'Actions', width: 120, sortable: false, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Button size="small" onClick={() => openEdit(p.row)} sx={{ fontSize: '11px' }}>Edit</Button>
          <Button size="small" color="error" onClick={() => setConfirmDelete(p.row)} sx={{ minWidth: 32 }}>
            <DeleteIcon sx={{ fontSize: 14 }} />
          </Button>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Tags</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm(INIT); setDialog(true); }}>
          Add Tag
        </Button>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[15, 30]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Edit Tag' : 'Add Tag'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={6}>
              <TextField fullWidth label="Tag Name *" {...f('name')}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value, slug: p.slug || autoSlug(e.target.value) }))} />
            </Grid>
            <Grid size={6}><TextField fullWidth label="Slug" {...f('slug')} /></Grid>
            <Grid size={12}><TextField fullWidth label="Description" {...f('description')} multiline rows={2} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.name || createMut.isPending || updateMut.isPending}>
            {editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete} title="Delete tag?"
        message={`Tag "${confirmDelete?.name}" will be permanently deleted.`}
        confirmLabel="Delete" destructive loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
