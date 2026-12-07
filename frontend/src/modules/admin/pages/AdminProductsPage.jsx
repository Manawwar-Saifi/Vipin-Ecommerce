import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box, Typography, Button, Chip, TextField, InputAdornment,
  Tabs, Tab, Paper, IconButton, Tooltip, Divider,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FilterList as FilterIcon,
  FileDownload as ExportIcon,
  Sort as SortIcon,
  Inventory2 as ProductIcon,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';
import useListSearch from '../../../hooks/useListSearch';

function StatusBadge({ status }) {
  const styles = {
    active: { bg: '#e7f8f0', color: '#0b7a4e', dot: '#2fd08a', label: 'Active' },
    draft: { bg: '#f2f4f8', color: '#5b6270', dot: '#7b8493', label: 'Draft' },
    archived: { bg: '#fdeced', color: '#c01821', dot: '#ff5a5a', label: 'Archived' },
  };
  const s = styles[status] || styles.draft;
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 0.8, py: 0.25, borderRadius: 10, bgcolor: s.bg }}>
      <Box sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: s.dot }} />
      <Typography sx={{ fontSize: '11px', fontWeight: 500, color: s.color }}>{s.label}</Typography>
    </Box>
  );
}

function InventoryBadge({ stock, trackInventory }) {
  if (!trackInventory) return <Typography sx={{ fontSize: '12px', color: '#6b7280' }}>—</Typography>;
  if (stock <= 0) return <Typography sx={{ fontSize: '12px', color: '#c01821', fontWeight: 500 }}>Out of stock</Typography>;
  if (stock <= 10) return <Typography sx={{ fontSize: '12px', color: '#b45309', fontWeight: 500 }}>{stock} left</Typography>;
  return <Typography sx={{ fontSize: '12px', color: '#0a0a0f' }}>{stock}</Typography>;
}

export default function AdminProductsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { search, setSearch, debouncedSearch, paginationModel, setPaginationModel } = useListSearch(25);
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const queryParams = {
    page: paginationModel.page + 1,
    limit: paginationModel.pageSize,
    search: debouncedSearch || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'products', queryParams],
    queryFn: () => adminApi.getAllProductsApi(queryParams).then((r) => r.data.data),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteProductApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'products'] });
      toast.success('Product archived');
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const handleEdit = (row) => {
    navigate(`/admin/products/${row._id}/edit`);
  };

  const handleAdd = () => {
    navigate('/admin/products/new');
  };

  const handleDelete = (row) => {
    setConfirmDelete(row);
  };

  const rows = (data?.data || []).filter((r) => r && r._id);
  const total = data?.pagination?.total || 0;

  const columns = [
    {
      field: 'name', headerName: 'Product', flex: 1, minWidth: 240,
      renderCell: ({ row }) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <Box sx={{
            width: 32, height: 32, borderRadius: 1, overflow: 'hidden',
            border: '1px solid #e5e7eb', bgcolor: '#f7f8fa', flexShrink: 0,
          }}>
            {row.images?.[0]?.url ? (
              <img src={row.images[0].url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <ProductIcon sx={{ fontSize: 14, color: '#5b6270' }} />
              </Box>
            )}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: '12px', fontWeight: 500, color: '#0a0a0f', lineHeight: 1.3 }} noWrap>
              {row.name}
            </Typography>
            {row.brand?.name && (
              <Typography sx={{ fontSize: '11px', color: '#6b7280', lineHeight: 1.2 }}>
                {row.brand.name}
              </Typography>
            )}
          </Box>
        </Box>
      ),
    },
    {
      field: 'status', headerName: 'Status', width: 100,
      renderCell: ({ value }) => <StatusBadge status={value} />,
    },
    {
      field: 'stock', headerName: 'Stock', width: 100,
      renderCell: ({ row }) => <InventoryBadge stock={row.stock} trackInventory={row.trackInventory} />,
    },
    {
      field: 'sku', headerName: 'SKU', width: 110,
      renderCell: ({ value }) => (
        <Typography sx={{ fontSize: '11px', color: value ? '#0a0a0f' : '#9ca3af', fontFamily: 'monospace' }}>
          {value || '—'}
        </Typography>
      ),
    },
    {
      field: 'category', headerName: 'Category', width: 130,
      renderCell: ({ value }) => (
        <Typography sx={{ fontSize: '12px', color: value?.name ? '#0a0a0f' : '#6b7280' }}>
          {value?.name || 'Uncategorized'}
        </Typography>
      ),
    },
    {
      field: 'tags', headerName: 'Tags', width: 130,
      renderCell: ({ value }) => (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'nowrap', overflow: 'hidden' }}>
          {value?.length > 0 ? (
            <>
              <Chip label={value[0]} size="small"
                sx={{ height: 18, fontSize: '10px', bgcolor: '#f7f8fa', color: '#5b6270' }} />
              {value.length > 1 && (
                <Typography sx={{ fontSize: '10px', color: '#6b7280', alignSelf: 'center' }}>+{value.length - 1}</Typography>
              )}
            </>
          ) : (
            <Typography sx={{ fontSize: '12px', color: '#5b6270' }}>—</Typography>
          )}
        </Box>
      ),
    },
    {
      field: 'regularPrice', headerName: 'Price', width: 100, align: 'right', headerAlign: 'right',
      renderCell: ({ row }) => {
        const hasDiscount = row.salePrice && row.salePrice < row.regularPrice;
        return (
          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ fontSize: '12px', fontWeight: 500 }}>
              ₹{(row.salePrice || row.regularPrice)?.toLocaleString('en-IN')}
            </Typography>
            {hasDiscount && (
              <Typography sx={{ fontSize: '10px', color: '#6b7280', textDecoration: 'line-through' }}>
                ₹{row.regularPrice?.toLocaleString('en-IN')}
              </Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: 'actions', headerName: 'Actions', width: 90, sortable: false, align: 'center', headerAlign: 'center',
      renderCell: ({ row }) => (
        <Box sx={{ display: 'flex', gap: 0.25 }}>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => handleEdit(row)} sx={{ width: 26, height: 26 }}>
              <EditIcon sx={{ fontSize: 15, color: '#5b6270' }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Archive">
            <IconButton size="small" onClick={() => handleDelete(row)} sx={{ width: 26, height: 26 }}>
              <DeleteIcon sx={{ fontSize: 15, color: '#c01821' }} />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>Products</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" size="small" startIcon={<ExportIcon sx={{ fontSize: 14 }} />}
            sx={{ fontSize: '12px', py: 0.5 }}>
            Export
          </Button>
          <Button variant="contained" size="small" onClick={handleAdd} startIcon={<AddIcon sx={{ fontSize: 14 }} />}
            sx={{ fontSize: '12px', py: 0.5 }}>
            Add product
          </Button>
        </Box>
      </Box>

      <Paper>
        {/* Tabs */}
        <Tabs
          value={statusFilter}
          onChange={(_, v) => { setStatusFilter(v); setPaginationModel({ ...paginationModel, page: 0 }); }}
          sx={{
            px: 2, minHeight: 38,
            '& .MuiTab-root': { minHeight: 38, py: 1, fontSize: '12px', textTransform: 'none', fontWeight: 400 },
            '& .Mui-selected': { fontWeight: 600 },
            '& .MuiTabs-indicator': { height: 2, bgcolor: '#f7f8fa' },
          }}
        >
          <Tab label="All" value="all" />
          <Tab label="Active" value="active" />
          <Tab label="Draft" value="draft" />
          <Tab label="Archived" value="archived" />
        </Tabs>

        <Divider />

        {/* Search + Filter */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.2 }}>
          <TextField
            size="small"
            placeholder="Search products by name or SKU"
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
          rowHeight={48}
          columnHeaderHeight={36}
          sx={{
            border: 'none',
            '& .MuiDataGrid-columnHeaders': { borderTop: '1px solid #e5e7eb' },
            '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', borderBottom: '1px solid #e5e7eb' },
            '& .MuiDataGrid-row:hover': { bgcolor: '#f7f8fa' },
            '& .MuiDataGrid-footerContainer': { borderTop: '1px solid #e5e7eb', minHeight: 40 },
          }}
        />
      </Paper>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Archive product?"
        message={`"${confirmDelete?.name}" will be moved to archived status. You can restore it later.`}
        confirmLabel="Archive"
        destructive
        loading={deleteMut.isPending}
        onConfirm={() => confirmDelete && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
