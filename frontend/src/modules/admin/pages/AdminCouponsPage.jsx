import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel, Grid,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const INIT = { code: '', type: 'percentage', value: '', minOrderAmount: '', maxDiscountAmount: '', usageLimit: '', usageLimitPerUser: 1, expiresAt: '' };

export default function AdminCouponsPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState(INIT);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'coupons', paginationModel],
    queryFn: async () => {
      const r = await adminApi.getCouponsApi({ page: paginationModel.page + 1, limit: paginationModel.pageSize });
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return {
        data: list.filter((x) => x && x._id),
        pagination: payload.pagination || {},
      };
    },
  });

  const createMut = useMutation({
    mutationFn: adminApi.createCouponApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'coupons'] }); toast.success('Coupon created'); setDialog(false); setForm(INIT); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCouponApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'coupons'] }); toast.success('Coupon updated'); setDialog(false); setForm(INIT); setEditId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteCouponApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      toast.success('Coupon deleted');
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openEdit = (row) => {
    setEditId(row._id);
    setForm({ code: row.code, type: row.type, value: row.value, minOrderAmount: row.minOrderAmount || '', maxDiscountAmount: row.maxDiscountAmount || '', usageLimit: row.usageLimit || '', usageLimitPerUser: row.usageLimitPerUser || 1, expiresAt: row.expiresAt ? dayjs(row.expiresAt).format('YYYY-MM-DD') : '' });
    setDialog(true);
  };

  const handleSave = () => {
    const payload = { ...form, value: Number(form.value), minOrderAmount: Number(form.minOrderAmount) || 0, maxDiscountAmount: Number(form.maxDiscountAmount) || undefined, usageLimit: Number(form.usageLimit) || undefined, expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : undefined };
    if (editId) updateMut.mutate({ id: editId, data: payload });
    else createMut.mutate(payload);
  };

  const rows = data?.data || [];
  const total = data?.pagination?.total || 0;

  const TYPE_COLORS = { percentage: 'secondary', fixed: 'primary', free_shipping: 'success', buy_x_get_y: 'warning' };

  const columns = [
    { field: 'code', headerName: 'Code', width: 150, renderCell: (p) => <Typography variant="body2" fontWeight={700} fontFamily="monospace">{p.value}</Typography> },
    { field: 'type', headerName: 'Type', width: 130, renderCell: (p) => <Chip label={p.value?.replace('_', ' ')} size="small" color={TYPE_COLORS[p.value] || 'default'} sx={{ textTransform: 'capitalize' }} /> },
    { field: 'value', headerName: 'Value', width: 100, renderCell: (p) => <span>{p.row.type === 'percentage' ? `${p.value}%` : `₹${p.value}`}</span> },
    { field: 'usedCount', headerName: 'Used', width: 80, align: 'center' },
    { field: 'usageLimit', headerName: 'Limit', width: 80, align: 'center', valueFormatter: (v) => v || '∞' },
    { field: 'isActive', headerName: 'Status', width: 90, renderCell: (p) => <Chip label={p.value ? 'Active' : 'Off'} size="small" color={p.value ? 'success' : 'default'} variant="outlined" /> },
    { field: 'expiresAt', headerName: 'Expires', width: 120, valueFormatter: (v) => v ? dayjs(v).format('DD MMM YY') : 'Never' },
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
        <Typography variant="h4">Coupons</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm(INIT); setDialog(true); }}>Create Coupon</Button>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Edit Coupon' : 'Create Coupon'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={6}><TextField fullWidth label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} disabled={!!editId} /></Grid>
            <Grid size={6}>
              <FormControl fullWidth><InputLabel>Type</InputLabel>
                <Select value={form.type} label="Type" onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <MenuItem value="percentage">Percentage</MenuItem>
                  <MenuItem value="fixed">Fixed Amount</MenuItem>
                  <MenuItem value="free_shipping">Free Shipping</MenuItem>
                  <MenuItem value="buy_x_get_y">Buy X Get Y</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={6}><TextField fullWidth label="Value" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Grid>
            <Grid size={6}><TextField fullWidth label="Min Order Amount" type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} /></Grid>
            <Grid size={6}><TextField fullWidth label="Max Discount" type="number" value={form.maxDiscountAmount} onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })} /></Grid>
            <Grid size={6}><TextField fullWidth label="Usage Limit" type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} /></Grid>
            <Grid size={6}><TextField fullWidth label="Per User Limit" type="number" value={form.usageLimitPerUser} onChange={(e) => setForm({ ...form, usageLimitPerUser: e.target.value })} /></Grid>
            <Grid size={6}><TextField fullWidth label="Expires" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
            {editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete coupon?"
        message={`Coupon code "${confirmDelete?.code}" will be permanently deleted. Customers won't be able to use it anymore.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
