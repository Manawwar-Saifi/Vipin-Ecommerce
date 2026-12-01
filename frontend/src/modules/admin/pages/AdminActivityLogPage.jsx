import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Chip, TextField, FormControl, InputLabel, Select, MenuItem, Grid,
} from '@mui/material';
import dayjs from 'dayjs';
import * as adminApi from '../../../api/adminApi';

const ACTION_COLORS = {
  create: 'success', update: 'info', delete: 'error',
  login: 'primary', logout: 'default', view: 'default',
};

export default function AdminActivityLogPage() {
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 15 });
  const [filters, setFilters] = useState({ action: '', entity: '', search: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'activity-logs', paginationModel, filters],
    queryFn: async () => {
      const params = { page: paginationModel.page + 1, limit: paginationModel.pageSize };
      if (filters.action) params.action = filters.action;
      if (filters.entity) params.entity = filters.entity;
      if (filters.search) params.search = filters.search;
      const r = await adminApi.getActivityLogsApi(params);
      const payload = r?.data?.data || {};
      const list = Array.isArray(payload) ? payload : (payload.data || []);
      return { data: list.filter(Boolean), pagination: payload.pagination || {} };
    },
  });

  const rows = data?.data || [];
  const total = data?.pagination?.total || rows.length;

  const columns = [
    {
      field: 'user', headerName: 'User', width: 180,
      valueFormatter: (v) => v ? `${v.firstName} ${v.lastName}` : 'System',
    },
    {
      field: 'action', headerName: 'Action', width: 110,
      renderCell: (p) => (
        <Chip label={p.value} size="small" color={ACTION_COLORS[p.value] || 'default'} sx={{ textTransform: 'capitalize' }} />
      ),
    },
    { field: 'entity', headerName: 'Entity', width: 130, renderCell: (p) => <Typography variant="caption" sx={{ textTransform: 'capitalize' }}>{p.value}</Typography> },
    { field: 'entityId', headerName: 'Entity ID', width: 110, renderCell: (p) => <Typography variant="caption" fontFamily="monospace">{p.value?.slice(-8) || '—'}</Typography> },
    { field: 'description', headerName: 'Description', flex: 1, minWidth: 220, valueFormatter: (v) => v || '—' },
    { field: 'ip', headerName: 'IP Address', width: 130, valueFormatter: (v) => v || '—' },
    { field: 'createdAt', headerName: 'Timestamp', width: 160, valueFormatter: (v) => dayjs(v).format('DD MMM YY HH:mm') },
  ];

  const fChange = (field) => (e) => setFilters((p) => ({ ...p, [field]: e.target.value }));

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4">Activity Log</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Audit trail of all admin actions
        </Typography>
      </Box>

      {/* Filters */}
      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid size={4}>
            <TextField fullWidth size="small" label="Search" placeholder="Search description..." value={filters.search} onChange={fChange('search')} />
          </Grid>
          <Grid size={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Action</InputLabel>
              <Select value={filters.action} label="Action" onChange={fChange('action')}>
                <MenuItem value="">All Actions</MenuItem>
                {['create', 'update', 'delete', 'login', 'logout', 'view'].map((a) => (
                  <MenuItem key={a} value={a} sx={{ textTransform: 'capitalize' }}>{a}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Entity</InputLabel>
              <Select value={filters.entity} label="Entity" onChange={fChange('entity')}>
                <MenuItem value="">All Entities</MenuItem>
                {['product', 'order', 'user', 'coupon', 'category', 'banner', 'settings', 'integration', 'review', 'return'].map((e) => (
                  <MenuItem key={e} value={e} sx={{ textTransform: 'capitalize' }}>{e}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid rows={rows} columns={columns} getRowId={(r) => r._id} rowCount={total} loading={isLoading}
          paginationMode="server" paginationModel={paginationModel} onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[15, 30, 50]} disableRowSelectionOnClick autoHeight />
      </Box>
    </Box>
  );
}
