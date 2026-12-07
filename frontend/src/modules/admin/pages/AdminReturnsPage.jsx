import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, FormControl, InputLabel, Select, MenuItem, TextField,
} from '@mui/material';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';

// Must match the backend RETURN_STATUS values and allowed transitions
const STATUS_COLORS = {
  requested: 'warning', approved: 'info', shipped_back: 'primary',
  received: 'secondary', completed: 'success', rejected: 'error',
};

const NEXT_STATUSES = {
  requested: ['approved', 'rejected'],
  approved: ['shipped_back'],
  shipped_back: ['received'],
  received: ['completed'],
  completed: [],
  rejected: [],
};

const ALL_STATUSES = Object.keys(STATUS_COLORS);

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** Toast for what happened to the money when a return is completed */
function announceRefund(refund) {
  if (refund.status === 'failed') {
    toast.error(`Return completed, but the refund failed: ${refund.error}. Retry it from the order page.`, { duration: 8000 });
  } else if (refund.status === 'conflict') {
    toast.error('Return completed, but another refund was in progress — check the order page.', { duration: 8000 });
  } else if (refund.amount > 0) {
    toast.success(`Return completed — ${fmt(refund.amount)} refunded to the customer.`);
  }
  if (refund.manualAmount > 0) {
    toast(`Refund ${fmt(refund.manualAmount)} to the customer manually (cash / UPI / bank transfer).`, { duration: 10000, icon: 'ℹ️' });
  }
}

export default function AdminReturnsPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [statusFilter, setStatusFilter] = useState('');
  const [updateDialog, setUpdateDialog] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [adminNote, setAdminNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'returns', paginationModel, statusFilter],
    queryFn: async () => {
      const params = { page: paginationModel.page + 1, limit: paginationModel.pageSize };
      if (statusFilter) params.status = statusFilter;
      const r = await adminApi.getAdminReturnsApi(params);
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateReturnStatusApi(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'returns'] });
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
      qc.invalidateQueries({ queryKey: ['admin', 'order'] });
      const refund = res.data?.data?.refund;
      if (refund) announceRefund(refund);
      else toast.success('Return status updated');
      setUpdateDialog(null);
      setNewStatus('');
      setAdminNote('');
      setRefundAmount('');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const openUpdate = (row) => {
    setUpdateDialog(row);
    setNewStatus('');
    setAdminNote('');
    setRefundAmount(row.refundAmount ? String(row.refundAmount) : '');
  };

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    { field: '_id', headerName: 'Return ID', width: 110, renderCell: (p) => <Typography variant="caption" fontFamily="monospace">#{p.value?.slice(-6)}</Typography> },
    {
      field: 'order', headerName: 'Order', width: 140,
      valueFormatter: (v) => v?.orderNumber || v?._id?.slice(-6) || '—',
    },
    {
      field: 'user', headerName: 'Customer', width: 150,
      valueFormatter: (v) => v ? `${v.firstName} ${v.lastName}` : '—',
    },
    { field: 'reason', headerName: 'Reason', flex: 1, minWidth: 180 },
    {
      field: 'refundAmount', headerName: 'Refund', width: 100,
      valueFormatter: (v) => v ? `₹${v.toLocaleString('en-IN')}` : '—',
    },
    {
      field: 'status', headerName: 'Status', width: 120,
      renderCell: (p) => (
        <Chip label={p.value} size="small" color={STATUS_COLORS[p.value] || 'default'} sx={{ textTransform: 'capitalize' }} />
      ),
    },
    { field: 'createdAt', headerName: 'Requested', width: 110, valueFormatter: (v) => dayjs(v).format('DD MMM YY') },
    {
      field: 'actions', headerName: 'Actions', width: 110, sortable: false, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Button size="small"
          disabled={!NEXT_STATUSES[p.row.status]?.length}
          onClick={() => openUpdate(p.row)}
          sx={{ fontSize: '11px' }}>
          Update
        </Button>
      ),
    },
  ];

  const nextOptions = NEXT_STATUSES[updateDialog?.status] || [];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">Returns & Refunds</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Manage customer return requests</Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status</InputLabel>
          <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            {ALL_STATUSES.map((s) => (
              <MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>{s}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={!!updateDialog} onClose={() => setUpdateDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Update Return Status</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          <FormControl fullWidth>
            <InputLabel>New Status</InputLabel>
            <Select value={newStatus} label="New Status" onChange={(e) => setNewStatus(e.target.value)}>
              {nextOptions.map((s) => (
                <MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>{s}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField fullWidth label="Admin Note (optional)" multiline rows={2}
            value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
          {newStatus === 'completed' && (
            <TextField fullWidth type="number" label="Refund amount (₹)" sx={{ mt: 2 }}
              helperText="Sent back automatically through Razorpay/Stripe for online payments. Anything paid in cash is shown as a manual refund."
              value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpdateDialog(null)}>Cancel</Button>
          <Button variant="contained" disabled={!newStatus || updateMut.isPending}
            onClick={() => updateMut.mutate({ id: updateDialog._id, data: {
              status: newStatus,
              note: adminNote,
              ...(newStatus === 'completed' && refundAmount !== '' && { refundAmount: Number(refundAmount) }),
            } })}>
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
