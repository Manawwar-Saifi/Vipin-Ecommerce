import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, TextField,
} from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';

const STATUS_COLORS = { pending: 'warning', approved: 'success', rejected: 'error', suspended: 'default' };

export default function AdminVendorsPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [rejectDialog, setRejectDialog] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'vendors', paginationModel],
    queryFn: async () => {
      const r = await adminApi.getAdminVendorsApi({ page: paginationModel.page + 1, limit: paginationModel.pageSize });
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const approveMut = useMutation({
    mutationFn: adminApi.approveVendorApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'vendors'] }); toast.success('Vendor approved'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason }) => adminApi.rejectVendorApi(id, { reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'vendors'] }); toast.success('Vendor rejected'); setRejectDialog(null); setRejectReason(''); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    {
      field: 'user', headerName: 'Owner', width: 180,
      valueFormatter: (v) => v ? `${v.firstName} ${v.lastName}` : '—',
    },
    { field: 'storeName', headerName: 'Store Name', flex: 1, minWidth: 180 },
    { field: 'storeSlug', headerName: 'Slug', width: 160, renderCell: (p) => <Typography variant="caption" fontFamily="monospace">{p.value}</Typography> },
    {
      field: 'commissionRate', headerName: 'Commission', width: 110, align: 'center',
      valueFormatter: (v) => v != null ? `${v}%` : '—',
    },
    {
      field: 'status', headerName: 'Status', width: 110,
      renderCell: (p) => (
        <Chip label={p.value || 'pending'} size="small" color={STATUS_COLORS[p.value] || 'default'} sx={{ textTransform: 'capitalize' }} />
      ),
    },
    { field: 'approvedAt', headerName: 'Approved', width: 110, valueFormatter: (v) => v ? dayjs(v).format('DD MMM YY') : '—' },
    { field: 'createdAt', headerName: 'Applied', width: 110, valueFormatter: (v) => dayjs(v).format('DD MMM YY') },
    {
      field: 'actions', headerName: 'Actions', width: 140, sortable: false, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {p.row.status !== 'approved' && (
            <Button size="small" color="success" startIcon={<CheckCircle sx={{ fontSize: 13 }} />}
              onClick={() => approveMut.mutate(p.row._id)} disabled={approveMut.isPending}
              sx={{ fontSize: '11px' }}>
              Approve
            </Button>
          )}
          {p.row.status !== 'rejected' && (
            <Button size="small" color="error" startIcon={<Cancel sx={{ fontSize: 13 }} />}
              onClick={() => { setRejectDialog(p.row); setRejectReason(''); }}
              sx={{ fontSize: '11px' }}>
              Reject
            </Button>
          )}
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4">Vendors</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Manage vendor applications and store approvals
        </Typography>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={!!rejectDialog} onClose={() => setRejectDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Vendor Application</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Rejecting <strong>{rejectDialog?.storeName}</strong>. Provide a reason (optional).
          </DialogContentText>
          <TextField fullWidth label="Reason" multiline rows={3}
            value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialog(null)}>Cancel</Button>
          <Button color="error" variant="contained"
            onClick={() => rejectMut.mutate({ id: rejectDialog._id, reason: rejectReason })}
            disabled={rejectMut.isPending}>
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
