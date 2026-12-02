import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Grid, Switch, FormControlLabel, MenuItem,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

// `type` is required by the API and is what checkout selects by
// (standard / express / overnight)
const SHIPPING_TYPES = ['standard', 'express', 'overnight'];
const INIT = { name: '', type: 'standard', description: '', baseRate: '', perKgRate: '', freeAbove: '', minDays: '', maxDays: '', isActive: true };

export default function AdminShippingPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState(INIT);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'shipping', paginationModel],
    queryFn: async () => {
      const r = await adminApi.getShippingMethodsAdminApi({ page: paginationModel.page + 1, limit: paginationModel.pageSize });
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const f = (field) => ({ value: form[field], onChange: (e) => setForm((p) => ({ ...p, [field]: e.target.value })) });

  const createMut = useMutation({
    mutationFn: adminApi.createShippingMethodApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'shipping'] }); toast.success('Shipping method created'); setDialog(false); setForm(INIT); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateShippingMethodApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'shipping'] }); toast.success('Updated'); setDialog(false); setForm(INIT); setEditId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteShippingMethodApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'shipping'] }); toast.success('Deleted'); setConfirmDelete(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openEdit = (row) => {
    setEditId(row._id);
    setForm({
      name: row.name || '', type: row.type || 'standard', description: row.description || '',
      baseRate: row.baseRate ?? '', perKgRate: row.perKgRate ?? '', freeAbove: row.freeAbove ?? '',
      minDays: row.estimatedDays?.min ?? '', maxDays: row.estimatedDays?.max ?? '',
      isActive: row.isActive ?? true,
    });
    setDialog(true);
  };

  const buildPayload = () => ({
    name: form.name, type: form.type, description: form.description,
    baseRate: Number(form.baseRate) || 0,
    perKgRate: Number(form.perKgRate) || 0,
    freeAbove: Number(form.freeAbove) || 0,
    estimatedDays: { min: Number(form.minDays) || 1, max: Number(form.maxDays) || 7 },
    isActive: form.isActive,
  });

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    { field: 'name', headerName: 'Method', flex: 1, minWidth: 160 },
    { field: 'baseRate', headerName: 'Base Rate', width: 110, renderCell: (p) => p.value === 0 ? <Chip label="FREE" size="small" color="success" /> : `₹${p.value}` },
    { field: 'perKgRate', headerName: '/ Kg', width: 90, valueFormatter: (v) => v ? `₹${v}` : '—' },
    { field: 'freeAbove', headerName: 'Free Above', width: 110, valueFormatter: (v) => v ? `₹${v}` : '—' },
    {
      field: 'estimatedDays', headerName: 'Delivery Days', width: 130,
      valueFormatter: (v) => v ? `${v.min}–${v.max} days` : '—',
    },
    { field: 'isActive', headerName: 'Active', width: 80, renderCell: (p) => <Chip label={p.value ? 'Yes' : 'No'} size="small" color={p.value ? 'success' : 'default'} variant="outlined" /> },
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
        <Box>
          <Typography variant="h4">Shipping Methods</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Configure delivery options shown at checkout
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm(INIT); setDialog(true); }}>
          Add Method
        </Button>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Edit Shipping Method' : 'Add Shipping Method'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={8}><TextField fullWidth label="Method Name *" {...f('name')} placeholder="Standard Delivery" /></Grid>
            <Grid size={4}>
              <TextField select fullWidth label="Type *" {...f('type')}>
                {SHIPPING_TYPES.map((t) => <MenuItem key={t} value={t} sx={{ textTransform: 'capitalize' }}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid size={4} sx={{ display: 'flex', alignItems: 'center' }}>
              <FormControlLabel
                control={<Switch checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} />}
                label="Active"
              />
            </Grid>
            <Grid size={12}><TextField fullWidth label="Description" {...f('description')} placeholder="5-7 business days" /></Grid>
            <Grid size={4}><TextField fullWidth label="Base Rate (₹)" type="number" {...f('baseRate')} helperText="0 = FREE" /></Grid>
            <Grid size={4}><TextField fullWidth label="Per Kg Rate (₹)" type="number" {...f('perKgRate')} /></Grid>
            <Grid size={4}><TextField fullWidth label="Free Above (₹)" type="number" {...f('freeAbove')} /></Grid>
            <Grid size={6}><TextField fullWidth label="Min Days" type="number" {...f('minDays')} /></Grid>
            <Grid size={6}><TextField fullWidth label="Max Days" type="number" {...f('maxDays')} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => { const p = buildPayload(); if (editId) updateMut.mutate({ id: editId, data: p }); else createMut.mutate(p); }}
            disabled={!form.name || createMut.isPending || updateMut.isPending}>
            {editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete} title="Delete shipping method?"
        message={`"${confirmDelete?.name}" will be removed from checkout options.`}
        confirmLabel="Delete" destructive loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
