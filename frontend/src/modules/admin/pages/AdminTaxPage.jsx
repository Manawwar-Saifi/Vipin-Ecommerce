import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Grid, Switch, FormControlLabel,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const INIT = { country: 'India', state: '', taxRate: '', taxName: '', isInclusive: false };

export default function AdminTaxPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 15 });
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState(INIT);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'tax', paginationModel],
    queryFn: async () => {
      const r = await adminApi.getTaxRatesApi({ page: paginationModel.page + 1, limit: paginationModel.pageSize });
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const f = (field) => ({ value: form[field], onChange: (e) => setForm((p) => ({ ...p, [field]: e.target.value })) });

  const createMut = useMutation({
    mutationFn: adminApi.createTaxRateApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'tax'] }); toast.success('Tax rate added'); setDialog(false); setForm(INIT); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateTaxRateApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'tax'] }); toast.success('Tax rate updated'); setDialog(false); setForm(INIT); setEditId(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteTaxRateApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'tax'] }); toast.success('Tax rate deleted'); setConfirmDelete(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openEdit = (row) => {
    setEditId(row._id);
    setForm({ country: row.country || 'India', state: row.state || '', taxRate: row.taxRate ?? '', taxName: row.taxName || '', isInclusive: row.isInclusive ?? false });
    setDialog(true);
  };

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    { field: 'taxName', headerName: 'Tax Name', flex: 1, minWidth: 140 },
    { field: 'country', headerName: 'Country', width: 110 },
    { field: 'state', headerName: 'State', width: 140, valueFormatter: (v) => v || 'All States' },
    {
      field: 'taxRate', headerName: 'Rate', width: 90, align: 'center', headerAlign: 'center',
      renderCell: (p) => <Chip label={`${p.value}%`} size="small" color="primary" variant="outlined" />,
    },
    {
      field: 'isInclusive', headerName: 'Inclusive', width: 100,
      renderCell: (p) => <Chip label={p.value ? 'Incl.' : 'Excl.'} size="small" color={p.value ? 'info' : 'default'} variant="outlined" />,
    },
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
          <Typography variant="h4">Tax Rates</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Region-based tax rules applied at checkout
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm(INIT); setDialog(true); }}>
          Add Tax Rate
        </Button>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[15, 30]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{editId ? 'Edit Tax Rate' : 'Add Tax Rate'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={6}><TextField fullWidth label="Tax Name *" {...f('taxName')} placeholder="GST 18%" /></Grid>
            <Grid size={6}><TextField fullWidth label="Rate (%)" type="number" {...f('taxRate')} /></Grid>
            <Grid size={6}><TextField fullWidth label="Country" {...f('country')} /></Grid>
            <Grid size={6}><TextField fullWidth label="State" {...f('state')} placeholder="All (leave blank)" /></Grid>
            <Grid size={12}>
              <FormControlLabel
                control={<Switch checked={form.isInclusive} onChange={(e) => setForm((p) => ({ ...p, isInclusive: e.target.checked }))} />}
                label="Tax inclusive in price"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => {
            const payload = { ...form, taxRate: Number(form.taxRate) };
            if (editId) updateMut.mutate({ id: editId, data: payload });
            else createMut.mutate(payload);
          }} disabled={!form.taxName || !form.taxRate || createMut.isPending || updateMut.isPending}>
            {editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete} title="Delete tax rate?"
        message={`"${confirmDelete?.taxName}" will be removed.`}
        confirmLabel="Delete" destructive loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
