import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, Rating, Select, MenuItem,
  FormControl, InputLabel, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material';
import { Delete as DeleteIcon, CheckCircle, Cancel } from '@mui/icons-material';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const STATUS_COLORS = { approved: 'success', rejected: 'error', pending: 'warning' };

export default function AdminReviewsPage() {
  const qc = useQueryClient();
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [rejectDialog, setRejectDialog] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'reviews', paginationModel, statusFilter],
    queryFn: async () => {
      const params = { page: paginationModel.page + 1, limit: paginationModel.pageSize };
      if (statusFilter) params.status = statusFilter;
      const r = await adminApi.getAdminReviewsApi(params);
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const moderateMut = useMutation({
    mutationFn: ({ id, status }) => adminApi.moderateReviewApi(id, { status }),
    onSuccess: (_, { status }) => {
      qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
      toast.success(`Review ${status}`);
      setRejectDialog(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteReviewApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'reviews'] }); toast.success('Review deleted'); setConfirmDelete(null); },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    {
      field: 'product', headerName: 'Product', flex: 1, minWidth: 180,
      valueFormatter: (v) => v?.name || '—',
    },
    {
      field: 'user', headerName: 'Customer', width: 150,
      valueFormatter: (v) => v ? `${v.firstName} ${v.lastName}` : '—',
    },
    {
      field: 'rating', headerName: 'Rating', width: 130,
      renderCell: (p) => <Rating value={p.value} readOnly size="small" precision={0.5} />,
    },
    { field: 'comment', headerName: 'Review', flex: 1, minWidth: 200, valueFormatter: (v) => v || '—' },
    {
      field: 'isVerifiedPurchase', headerName: 'Verified', width: 90,
      renderCell: (p) => p.value ? <Chip label="✓" size="small" color="success" variant="outlined" /> : <Chip label="—" size="small" />,
    },
    {
      field: 'status', headerName: 'Status', width: 110,
      renderCell: (p) => (
        <Chip label={p.value || 'pending'} size="small" color={STATUS_COLORS[p.value] || 'default'} sx={{ textTransform: 'capitalize' }} />
      ),
    },
    { field: 'createdAt', headerName: 'Date', width: 110, valueFormatter: (v) => dayjs(v).format('DD MMM YY') },
    {
      field: 'actions', headerName: 'Actions', width: 140, sortable: false, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {p.row.status !== 'approved' && (
            <Button size="small" color="success" onClick={() => moderateMut.mutate({ id: p.row._id, status: 'approved' })} sx={{ minWidth: 32 }}>
              <CheckCircle sx={{ fontSize: 14 }} />
            </Button>
          )}
          {p.row.status !== 'rejected' && (
            <Button size="small" color="warning" onClick={() => setRejectDialog(p.row)} sx={{ minWidth: 32 }}>
              <Cancel sx={{ fontSize: 14 }} />
            </Button>
          )}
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
          <Typography variant="h4">Reviews</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Moderate customer reviews</Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status Filter</InputLabel>
          <Select value={statusFilter} label="Status Filter" onChange={(e) => setStatusFilter(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25]} disableRowSelectionOnClick autoHeight />
      </Box>

      <Dialog open={!!rejectDialog} onClose={() => setRejectDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Review?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This review will be hidden from the product page.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialog(null)}>Cancel</Button>
          <Button color="error" variant="contained"
            onClick={() => moderateMut.mutate({ id: rejectDialog._id, status: 'rejected' })}
            disabled={moderateMut.isPending}>
            Reject
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete} title="Delete review?"
        message="This review will be permanently deleted."
        confirmLabel="Delete" destructive loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
