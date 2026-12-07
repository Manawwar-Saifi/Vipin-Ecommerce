import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Chip, TextField, InputAdornment, Tabs, Tab,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, MenuItem, Select,
  FormControl, InputLabel, OutlinedInput, Checkbox, ListItemText, Avatar, Tooltip,
} from '@mui/material';
import {
  Search as SearchIcon, PersonAdd as AddIcon,
  CheckCircle as VerifiedIcon, Cancel as UnverifiedIcon,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import useListSearch from '../../../hooks/useListSearch';
import dayjs from 'dayjs';

const ROLE_COLORS = {
  super_admin: 'error', admin: 'secondary', sub_admin: 'info',
  editor: 'warning', vendor: 'success', customer: 'default',
};

const PERMISSION_OPTIONS = [
  'product:view', 'product:create', 'product:edit', 'product:delete',
  'category:view', 'category:create', 'category:edit', 'category:delete',
  'order:view', 'order:edit', 'order:delete',
  'coupon:view', 'coupon:create', 'coupon:edit', 'coupon:delete',
  'review:view', 'review:moderate',
  'banner:view', 'banner:create', 'banner:edit', 'banner:delete',
  'page:view', 'page:create', 'page:edit', 'page:delete',
  'analytics:view', 'settings:view', 'settings:edit',
  'return:view', 'return:manage', 'vendor:view', 'vendor:approve',
  'activity_log:view',
];

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState(0); // 0=customers, 1=staff
  const { search, setSearch, debouncedSearch, paginationModel, setPaginationModel } = useListSearch(10);
  const [staffDialog, setStaffDialog] = useState(false);
  const [newStaff, setNewStaff] = useState({
    firstName: '', lastName: '', email: '', password: '',
    role: 'editor', permissions: [],
  });

  const queryKey = tab === 0 ? 'customers' : 'staff';

  const { data, isLoading } = useQuery({
    queryKey: ['admin', queryKey, paginationModel, debouncedSearch],
    queryFn: () => {
      const params = { page: paginationModel.page + 1, limit: paginationModel.pageSize, search: debouncedSearch || undefined };
      return (tab === 0 ? adminApi.getCustomersApi(params) : adminApi.getStaffApi(params))
        .then((r) => r.data.data);
    },
  });

  const createStaff = useMutation({
    mutationFn: adminApi.createStaffApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'staff'] });
      toast.success('Staff member created');
      setStaffDialog(false);
      setNewStaff({ firstName: '', lastName: '', email: '', password: '', role: 'editor', permissions: [] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const rows = (data?.data || []).filter((r) => r && r._id);
  const total = data?.pagination?.total || 0;

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const nameColumn = {
    field: 'firstName', headerName: 'Customer', flex: 1, minWidth: 240,
    renderCell: (params) => {
      const initials = `${params.row.firstName?.[0] || ''}${params.row.lastName?.[0] || ''}`.toUpperCase();
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Avatar
            src={params.row.avatar || undefined}
            sx={{ width: 30, height: 30, fontSize: '11px', bgcolor: '#f7f8fa' }}
          >
            {initials}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: '12px', fontWeight: 600, lineHeight: 1.3 }} noWrap>
              {params.row.firstName} {params.row.lastName}
            </Typography>
            <Typography sx={{ fontSize: '11px', color: '#6b7280', lineHeight: 1.2 }} noWrap>
              {params.row.email}
            </Typography>
          </Box>
        </Box>
      );
    },
  };

  const customerColumns = [
    nameColumn,
    {
      field: 'phone', headerName: 'Phone', width: 130,
      renderCell: (p) => (
        <Typography sx={{ fontSize: '12px', color: p.value ? '#0a0a0f' : '#9ca3af' }}>
          {p.value || '—'}
        </Typography>
      ),
    },
    {
      field: 'totalOrders', headerName: 'Orders', width: 90, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Typography sx={{ fontSize: '12px', fontWeight: p.value > 0 ? 600 : 400, color: p.value > 0 ? '#0a0a0f' : '#6b7280' }}>
          {p.value || 0}
        </Typography>
      ),
    },
    {
      field: 'totalSpent', headerName: 'Spent', width: 110, align: 'right', headerAlign: 'right',
      renderCell: (p) => (
        <Typography sx={{ fontSize: '12px', fontWeight: p.value > 0 ? 600 : 400, color: p.value > 0 ? '#0a0a0f' : '#6b7280' }}>
          {fmt(p.value)}
        </Typography>
      ),
    },
    {
      field: 'isEmailVerified', headerName: 'Verified', width: 90, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        <Tooltip title={p.value ? 'Email verified' : 'Email not verified'}>
          {p.value
            ? <VerifiedIcon sx={{ fontSize: 16, color: '#0b7a4e' }} />
            : <UnverifiedIcon sx={{ fontSize: 16, color: '#5b6270' }} />}
        </Tooltip>
      ),
    },
    {
      field: 'isActive', headerName: 'Status', width: 100,
      renderCell: (params) => (
        <Chip label={params.value ? 'Active' : 'Inactive'} size="small"
          color={params.value ? 'success' : 'error'} variant="outlined"
          sx={{ height: 20, fontSize: '11px' }} />
      ),
    },
    {
      field: 'lastOrderAt', headerName: 'Last order', width: 120,
      renderCell: (p) => (
        <Typography sx={{ fontSize: '11px', color: p.value ? '#5b6270' : '#9ca3af' }}>
          {p.value ? dayjs(p.value).format('DD MMM YYYY') : '—'}
        </Typography>
      ),
    },
    {
      field: 'createdAt', headerName: 'Joined', width: 110,
      renderCell: (p) => (
        <Typography sx={{ fontSize: '11px', color: '#5b6270' }}>
          {dayjs(p.value).format('DD MMM YYYY')}
        </Typography>
      ),
    },
  ];

  const staffColumns = [
    nameColumn,
    {
      field: 'role', headerName: 'Role', width: 120,
      renderCell: (params) => (
        <Chip label={params.value} size="small" color={ROLE_COLORS[params.value] || 'default'}
          sx={{ textTransform: 'capitalize', height: 20, fontSize: '11px' }} />
      ),
    },
    {
      field: 'permissions', headerName: 'Permissions', width: 130,
      renderCell: (params) => (
        <Chip label={`${params.value?.length || 0} perms`} size="small" variant="outlined"
          sx={{ height: 20, fontSize: '11px' }} />
      ),
    },
    {
      field: 'isEmailVerified', headerName: 'Verified', width: 90, align: 'center', headerAlign: 'center',
      renderCell: (p) => (
        p.value
          ? <VerifiedIcon sx={{ fontSize: 16, color: '#0b7a4e' }} />
          : <UnverifiedIcon sx={{ fontSize: 16, color: '#5b6270' }} />
      ),
    },
    {
      field: 'isActive', headerName: 'Status', width: 100,
      renderCell: (params) => (
        <Chip label={params.value ? 'Active' : 'Inactive'} size="small"
          color={params.value ? 'success' : 'error'} variant="outlined"
          sx={{ height: 20, fontSize: '11px' }} />
      ),
    },
    {
      field: 'lastLogin', headerName: 'Last login', width: 130,
      renderCell: (p) => (
        <Typography sx={{ fontSize: '11px', color: p.value ? '#5b6270' : '#9ca3af' }}>
          {p.value ? dayjs(p.value).format('DD MMM YYYY') : 'Never'}
        </Typography>
      ),
    },
    {
      field: 'createdAt', headerName: 'Joined', width: 110,
      renderCell: (p) => (
        <Typography sx={{ fontSize: '11px', color: '#5b6270' }}>
          {dayjs(p.value).format('DD MMM YYYY')}
        </Typography>
      ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Users</Typography>
        {tab === 1 && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setStaffDialog(true)}>
            Add Staff
          </Button>
        )}
      </Box>

      <Tabs value={tab} onChange={(_, v) => { setTab(v); setPaginationModel({ page: 0, pageSize: 10 }); }} sx={{ mb: 2 }}>
        <Tab label="Customers" />
        <Tab label="Staff" />
      </Tabs>

      <Box sx={{ mb: 2 }}>
        <TextField
          size="small" placeholder="Search by name or email..."
          value={search} onChange={(e) => setSearch(e.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
          sx={{ width: 300 }}
        />
      </Box>

      <Box sx={{ bgcolor: 'background.paper', borderRadius: 2.5 }}>
        <DataGrid
          rows={rows}
          columns={tab === 0 ? customerColumns : staffColumns}
          getRowId={(row) => row._id}
          rowCount={total}
          loading={isLoading}
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[10, 25, 50]}
          disableRowSelectionOnClick
          autoHeight
          rowHeight={48}
          columnHeaderHeight={36}
        />
      </Box>

      {/* Create Staff Dialog */}
      <Dialog open={staffDialog} onClose={() => setStaffDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Staff Member</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mt: 1 }}>
            <TextField label="First Name" value={newStaff.firstName}
              onChange={(e) => setNewStaff({ ...newStaff, firstName: e.target.value })} />
            <TextField label="Last Name" value={newStaff.lastName}
              onChange={(e) => setNewStaff({ ...newStaff, lastName: e.target.value })} />
          </Box>
          <TextField fullWidth label="Email" type="email" sx={{ mt: 2 }}
            value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} />
          <TextField fullWidth label="Password" type="password" sx={{ mt: 2 }} autoComplete="new-password"
            helperText="At least 12 characters with upper & lower case letters, a number and a symbol"
            value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} />
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Role</InputLabel>
            <Select value={newStaff.role} label="Role"
              onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}>
              <MenuItem value="editor">Editor</MenuItem>
              <MenuItem value="sub_admin">Sub Admin</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Permissions</InputLabel>
            <Select
              multiple value={newStaff.permissions}
              onChange={(e) => setNewStaff({ ...newStaff, permissions: e.target.value })}
              input={<OutlinedInput label="Permissions" />}
              renderValue={(selected) => `${selected.length} selected`}
            >
              {PERMISSION_OPTIONS.map((p) => (
                <MenuItem key={p} value={p}>
                  <Checkbox checked={newStaff.permissions.includes(p)} size="small" />
                  <ListItemText primary={p} primaryTypographyProps={{ fontSize: '0.85rem' }} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStaffDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => createStaff.mutate(newStaff)} disabled={createStaff.isPending}>
            {createStaff.isPending ? 'Creating...' : 'Create Staff'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
