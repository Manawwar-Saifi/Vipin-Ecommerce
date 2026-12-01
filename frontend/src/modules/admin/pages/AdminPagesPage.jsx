import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Switch, FormControlLabel,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const INIT = { title: '', slug: '', content: '', metaTitle: '', metaDescription: '', isPublished: false };

export default function AdminPagesPage() {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState(INIT);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data: pages = [], isLoading } = useQuery({
    queryKey: ['admin', 'pages'],
    queryFn: () => adminApi.getAllPagesApi().then((r) => r.data.data),
  });

  const createMut = useMutation({
    mutationFn: adminApi.createPageApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'pages'] }); toast.success('Page created'); setDialog(false); setForm(INIT); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updatePageApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'pages'] }); toast.success('Updated'); setDialog(false); setForm(INIT); setEditId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deletePageApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'pages'] });
      toast.success('Page deleted');
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openEdit = (row) => { setEditId(row._id); setForm({ title: row.title, slug: row.slug, content: row.content || '', metaTitle: row.metaTitle || '', metaDescription: row.metaDescription || '', isPublished: row.isPublished }); setDialog(true); };

  const handleSave = () => {
    if (editId) updateMut.mutate({ id: editId, data: form });
    else createMut.mutate(form);
  };

  const columns = [
    { field: 'title', headerName: 'Title', flex: 1, minWidth: 200, renderCell: (p) => <Typography variant="body2" fontWeight={600}>{p.value}</Typography> },
    { field: 'slug', headerName: 'Slug', width: 180, renderCell: (p) => <Typography variant="caption" fontFamily="monospace" color="text.secondary">/{p.value}</Typography> },
    { field: 'isPublished', headerName: 'Status', width: 110, renderCell: (p) => <Chip label={p.value ? 'Published' : 'Draft'} size="small" color={p.value ? 'success' : 'default'} /> },
    { field: 'updatedAt', headerName: 'Updated', width: 130, valueFormatter: (v) => dayjs(v).format('DD MMM YYYY') },
    {
      field: 'actions', headerName: 'Actions', width: 120, sortable: false, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Button size="small" onClick={() => openEdit(p.row)} sx={{ fontSize: '11px', minWidth: 'auto' }}>Edit</Button>
          <Button size="small" color="error" onClick={() => setConfirmDelete(p.row)} sx={{ fontSize: '11px', minWidth: 32 }}>
            <DeleteIcon sx={{ fontSize: 14 }} />
          </Button>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Pages</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm(INIT); setDialog(true); }}>Add Page</Button>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={(Array.isArray(pages) ? pages : (pages?.data || [])).filter((r) => r && r._id)} columns={columns} getRowId={(r) => r._id} loading={isLoading}
          disableRowSelectionOnClick autoHeight pageSizeOptions={[10, 25]} />
      </Box>

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editId ? 'Edit Page' : 'New Page'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Title" sx={{ mt: 1, mb: 2 }} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <TextField fullWidth label="Slug (auto if empty)" sx={{ mb: 2 }} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <TextField fullWidth label="Content (HTML)" multiline rows={10} sx={{ mb: 2 }} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          <TextField fullWidth label="Meta Title" sx={{ mb: 2 }} value={form.metaTitle} onChange={(e) => setForm({ ...form, metaTitle: e.target.value })} />
          <TextField fullWidth label="Meta Description" multiline rows={2} sx={{ mb: 2 }} value={form.metaDescription} onChange={(e) => setForm({ ...form, metaDescription: e.target.value })} />
          <FormControlLabel control={<Switch checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />} label="Published" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.title || createMut.isPending || updateMut.isPending}>{editId ? 'Update' : 'Create'}</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete page?"
        message={`"${confirmDelete?.title}" will be permanently deleted from your store.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
