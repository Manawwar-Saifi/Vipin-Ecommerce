import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, TextField, InputAdornment, Paper, Tabs, Tab, Divider, Button,
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Sort as SortIcon,
  FileDownload as ExportIcon,
} from '@mui/icons-material';
import * as adminApi from '../../../api/adminApi';
import useListSearch from '../../../hooks/useListSearch';
import dayjs from 'dayjs';

const STATUS_STYLES = {
  pending: { bg: '#2a2110', color: '#b45309', dot: '#f0b429', label: 'Pending' },
  confirmed: { bg: '#eaf3ff', color: '#0b5fd1', dot: '#4da3ff', label: 'Confirmed' },
  processing: { bg: '#eaf3ff', color: '#0b5fd1', dot: '#4da3ff', label: 'Processing' },
  shipped: { bg: '#eaf3ff', color: '#0b5fd1', dot: '#4da3ff', label: 'Shipped' },
  delivered: { bg: '#e7f8f0', color: '#0b7a4e', dot: '#2fd08a', label: 'Delivered' },
  cancelled: { bg: '#fdeced', color: '#c01821', dot: '#ff5a5a', label: 'Cancelled' },
  return_requested: { bg: '#2a2110', color: '#b45309', dot: '#f0b429', label: 'Return requested' },
  returned: { bg: '#f2f4f8', color: '#5b6270', dot: '#7b8493', label: 'Returned' },
  refunded: { bg: '#f2f4f8', color: '#5b6270', dot: '#7b8493', label: 'Refunded' },
};

const PAYMENT_STYLES = {
  paid: { bg: '#e7f8f0', color: '#0b7a4e', label: 'Paid' },
  pending: { bg: '#2a2110', color: '#b45309', label: 'Pending' },
  failed: { bg: '#fdeced', color: '#c01821', label: 'Failed' },
  refunded: { bg: '#f2f4f8', color: '#5b6270', label: 'Refunded' },
};

function StatusPill({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 0.8, py: 0.25, borderRadius: 10, bgcolor: s.bg }}>
      <Box sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: s.dot }} />
      <Typography sx={{ fontSize: '11px', fontWeight: 500, color: s.color }}>{s.label}</Typography>
    </Box>
  );
}

function PaymentPill({ status }) {
  const s = PAYMENT_STYLES[status] || PAYMENT_STYLES.pending;
  return (
    <Box sx={{ display: 'inline-flex', px: 0.8, py: 0.25, borderRadius: 10, bgcolor: s.bg }}>
      <Typography sx={{ fontSize: '11px', fontWeight: 500, color: s.color }}>{s.label}</Typography>
    </Box>
  );
}

export default function AdminOrdersPage() {
  const navigate = useNavigate();
  const { search, setSearch, debouncedSearch, paginationModel, setPaginationModel } = useListSearch(25);
  const [statusFilter, setStatusFilter] = useState('all');

  const queryParams = {
    page: paginationModel.page + 1,
    limit: paginationModel.pageSize,
    search: debouncedSearch || undefined,
    orderStatus: statusFilter !== 'all' ? statusFilter : undefined,
    sort: '-createdAt',
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'orders', queryParams],
    queryFn: () => adminApi.getAllOrdersApi(queryParams).then((r) => r.data.data),
  });

  const rows = (data?.data || []).filter((r) => r && r._id);
  const total = data?.pagination?.total || 0;

  const columns = [
    {
      field: 'orderNumber', headerName: 'Order', width: 150,
      renderCell: ({ value }) => (
        <Typography sx={{ fontSize: '12px', fontWeight: 600, color: '#0a0a0f' }}>{value}</Typography>
      ),
    },
    {
      field: 'createdAt', headerName: 'Date', width: 130,
      renderCell: ({ value }) => (
        <Box>
          <Typography sx={{ fontSize: '12px', color: '#0a0a0f' }}>
            {dayjs(value).format('MMM D, YYYY')}
          </Typography>
          <Typography sx={{ fontSize: '10px', color: '#6b7280' }}>
            {dayjs(value).format('h:mm A')}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'user', headerName: 'Customer', flex: 1, minWidth: 170,
      renderCell: ({ value }) => (
        <Box>
          <Typography sx={{ fontSize: '12px', fontWeight: 500 }}>
            {value ? `${value.firstName} ${value.lastName}` : '—'}
          </Typography>
          <Typography sx={{ fontSize: '10px', color: '#6b7280' }}>{value?.email}</Typography>
        </Box>
      ),
    },
    {
      field: 'paymentStatus', headerName: 'Payment', width: 110,
      renderCell: ({ value }) => <PaymentPill status={value} />,
    },
    {
      field: 'orderStatus', headerName: 'Status', width: 140,
      renderCell: ({ value }) => <StatusPill status={value} />,
    },
    {
      field: 'items', headerName: 'Items', width: 70, align: 'center', headerAlign: 'center',
      renderCell: ({ value }) => (
        <Typography sx={{ fontSize: '12px' }}>{value?.length || 0}</Typography>
      ),
    },
    {
      field: 'total', headerName: 'Total', width: 110, align: 'right', headerAlign: 'right',
      renderCell: ({ value }) => (
        <Typography sx={{ fontSize: '12px', fontWeight: 600 }}>
          ₹{value?.toLocaleString('en-IN')}
        </Typography>
      ),
    },
  ];

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>Orders</Typography>
        <Button variant="outlined" size="small" startIcon={<ExportIcon sx={{ fontSize: 14 }} />}
          sx={{ fontSize: '12px', py: 0.5 }}>
          Export
        </Button>
      </Box>

      <Paper>
        {/* Status Tabs */}
        <Tabs
          value={statusFilter}
          onChange={(_, v) => { setStatusFilter(v); setPaginationModel({ ...paginationModel, page: 0 }); }}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            px: 2, minHeight: 38,
            '& .MuiTab-root': { minHeight: 38, py: 1, fontSize: '12px', textTransform: 'none', fontWeight: 400 },
            '& .Mui-selected': { fontWeight: 600 },
            '& .MuiTabs-indicator': { height: 2, bgcolor: '#f7f8fa' },
          }}
        >
          <Tab label="All" value="all" />
          <Tab label="Pending" value="pending" />
          <Tab label="Processing" value="processing" />
          <Tab label="Shipped" value="shipped" />
          <Tab label="Delivered" value="delivered" />
          <Tab label="Cancelled" value="cancelled" />
        </Tabs>

        <Divider />

        {/* Search + Filter */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.2 }}>
          <TextField
            size="small"
            placeholder="Order number, customer name, email or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 16, color: '#6b7280' }} /></InputAdornment>,
              },
            }}
            sx={{
              flex: 1, maxWidth: 360,
              '& .MuiOutlinedInput-root': { fontSize: '12px', borderRadius: 1.5 },
              '& .MuiOutlinedInput-input': { py: 0.6 },
            }}
          />
          <Button variant="outlined" size="small" startIcon={<FilterIcon sx={{ fontSize: 14 }} />}
            sx={{ fontSize: '12px', py: 0.4, color: '#5b6270', borderColor: '#9aa3b2' }}>
            Filter
          </Button>
          <Button variant="outlined" size="small" startIcon={<SortIcon sx={{ fontSize: 14 }} />}
            sx={{ fontSize: '12px', py: 0.4, color: '#5b6270', borderColor: '#9aa3b2' }}>
            Sort
          </Button>
        </Box>

        {/* Table */}
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(row) => row._id}
          rowCount={total}
          loading={isLoading}
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          pageSizeOptions={[25, 50, 100]}
          disableRowSelectionOnClick
          autoHeight
          rowHeight={52}
          columnHeaderHeight={36}
          onRowClick={(params) => navigate(`/admin/orders/${params.id}`)}
          sx={{
            border: 'none',
            cursor: 'pointer',
            '& .MuiDataGrid-columnHeaders': { borderTop: '1px solid #e5e7eb' },
            '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', borderBottom: '1px solid #e5e7eb' },
            '& .MuiDataGrid-row': { cursor: 'pointer' },
            '& .MuiDataGrid-row:hover': { bgcolor: '#f7f8fa' },
            '& .MuiDataGrid-footerContainer': { borderTop: '1px solid #e5e7eb', minHeight: 40 },
          }}
        />
      </Paper>
    </Box>
  );
}
