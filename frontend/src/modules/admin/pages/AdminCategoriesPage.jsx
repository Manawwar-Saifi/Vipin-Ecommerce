import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Typography, Button, Paper, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Collapse,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  ExpandMore, ChevronRight, FolderOpen, Folder,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

function CategoryRow({ cat, level = 0, onEdit, onDelete, onCreate }) {
  const [open, setOpen] = useState(true);
  const children = Array.isArray(cat?.children) ? cat.children.filter((c) => c && c._id) : [];
  const hasChildren = children.length > 0;

  return (
    <>
      <Box sx={{
        display: 'flex', alignItems: 'center', gap: 0.5,
        pl: 2 + level * 2.5, pr: 1.5, py: 1,
        borderBottom: '1px solid #e5e7eb',
        '&:hover': { bgcolor: '#f7f8fa' },
        '&:hover .row-actions': { opacity: 1 },
      }}>
        {/* Expand toggle */}
        <IconButton size="small" onClick={() => setOpen(!open)}
          sx={{ width: 24, height: 24, visibility: hasChildren ? 'visible' : 'hidden' }}>
          {open ? <ExpandMore sx={{ fontSize: 16 }} /> : <ChevronRight sx={{ fontSize: 16 }} />}
        </IconButton>

        {/* Folder icon */}
        {open && hasChildren
          ? <FolderOpen sx={{ fontSize: 18, color: '#6b7280', mr: 1 }} />
          : <Folder sx={{ fontSize: 18, color: '#5b6270', mr: 1 }} />
        }

        {/* Name + slug */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.8125rem', fontWeight: 500, color: '#0a0a0f' }}>
            {cat.name}
          </Typography>
          <Typography sx={{ fontSize: '0.6875rem', color: '#6b7280', fontFamily: 'monospace' }}>
            /{cat.slug}
          </Typography>
        </Box>

        {/* Subcategory count */}
        {hasChildren && (
          <Typography sx={{ fontSize: '0.75rem', color: '#6b7280', mr: 1 }}>
            {children.length} sub
          </Typography>
        )}

        {/* Status */}
        {!cat.isActive && (
          <Box sx={{ px: 1, py: 0.2, borderRadius: 10, bgcolor: '#f7f8fa', mr: 1 }}>
            <Typography sx={{ fontSize: '0.6875rem', color: '#5b6270' }}>Inactive</Typography>
          </Box>
        )}

        {/* Actions (visible on hover) */}
        <Box className="row-actions" sx={{ display: 'flex', gap: 0.25, opacity: 0, transition: 'opacity 0.15s' }}>
          <IconButton size="small" onClick={() => onCreate(cat._id)} title="Add subcategory"
            sx={{ width: 28, height: 28 }}>
            <AddIcon sx={{ fontSize: 15, color: '#6b7280' }} />
          </IconButton>
          <IconButton size="small" onClick={() => onEdit(cat)} title="Edit"
            sx={{ width: 28, height: 28 }}>
            <EditIcon sx={{ fontSize: 15, color: '#6b7280' }} />
          </IconButton>
          <IconButton size="small" onClick={() => onDelete(cat)} title="Delete"
            sx={{ width: 28, height: 28 }}>
            <DeleteIcon sx={{ fontSize: 15, color: '#c01821' }} />
          </IconButton>
        </Box>
      </Box>

      {/* Children */}
      {hasChildren && (
        <Collapse in={open}>
          {children.map((child) => (
            <CategoryRow key={child._id} cat={child} level={level + 1}
              onEdit={onEdit} onDelete={onDelete} onCreate={onCreate} />
          ))}
        </Collapse>
      )}
    </>
  );
}

export default function AdminCategoriesPage() {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', description: '', parent: '' });
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const sanitizeNode = (n) => {
    if (!n || !n._id) return null;
    const kids = Array.isArray(n.children)
      ? n.children.map(sanitizeNode).filter(Boolean)
      : [];
    return { ...n, children: kids };
  };

  const { data: tree = [], isLoading } = useQuery({
    queryKey: ['admin', 'categoryTree'],
    queryFn: async () => {
      const r = await adminApi.getCategoryTreeApi();
      const raw = r?.data?.data;
      const arr = Array.isArray(raw) ? raw : (raw?.data || []);
      return arr.map(sanitizeNode).filter(Boolean);
    },
  });

  const { data: flatData = [] } = useQuery({
    queryKey: ['admin', 'categoriesFlat'],
    queryFn: async () => {
      const r = await adminApi.getAllCategoriesApi({ limit: 100 });
      const raw = r?.data?.data;
      const arr = Array.isArray(raw) ? raw : (raw?.data || []);
      return arr.filter((c) => c && c._id);
    },
  });

  const createMut = useMutation({
    mutationFn: adminApi.createCategoryApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin'] }); toast.success('Category created'); closeDialog(); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCategoryApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin'] }); toast.success('Updated'); closeDialog(); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteCategoryApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Category deleted');
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openCreate = (parentId = '') => { setEditId(null); setForm({ name: '', slug: '', description: '', parent: parentId }); setDialog(true); };
  const openEdit = (cat) => { setEditId(cat._id); setForm({ name: cat.name, slug: cat.slug, description: cat.description || '', parent: cat.parent?._id || cat.parent || '' }); setDialog(true); };
  const closeDialog = () => { setDialog(false); setEditId(null); };
  const handleDelete = (cat) => { setConfirmDelete(cat); };

  const handleSave = () => {
    const payload = { ...form, parent: form.parent || null };
    if (editId) updateMut.mutate({ id: editId, data: payload });
    else createMut.mutate(payload);
  };

  // Count totals
  const countAll = (nodes) => (Array.isArray(nodes) ? nodes : []).reduce((sum, n) => sum + 1 + (n?.children ? countAll(n.children) : 0), 0);
  const totalCount = countAll(tree);
  const rootCount = Array.isArray(tree) ? tree.length : 0;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>Categories</Typography>
        <Button variant="contained" size="small" startIcon={<AddIcon sx={{ fontSize: 16 }} />}
          onClick={() => openCreate()} sx={{ fontSize: '0.8125rem', py: 0.5 }}>
          Add category
        </Button>
      </Box>

      <Paper>
        {/* Summary header */}
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #e5e7eb', display: 'flex', gap: 3 }}>
          <Typography sx={{ fontSize: '0.75rem', color: '#5b6270' }}>
            {totalCount} total categories
          </Typography>
          <Typography sx={{ fontSize: '0.75rem', color: '#5b6270' }}>
            {rootCount} root
          </Typography>
          <Typography sx={{ fontSize: '0.75rem', color: '#5b6270' }}>
            {totalCount - rootCount} subcategories
          </Typography>
        </Box>

        {/* Column headers */}
        <Box sx={{ display: 'flex', px: 2, py: 1, borderBottom: '1px solid #e5e7eb', bgcolor: '#f7f8fa' }}>
          <Typography sx={{ flex: 1, fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5b6270' }}>
            Category
          </Typography>
        </Box>

        {/* Tree */}
        {isLoading ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography sx={{ fontSize: '0.8125rem', color: '#6b7280' }}>Loading categories...</Typography>
          </Box>
        ) : (Array.isArray(tree) ? tree.length : 0) === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Folder sx={{ fontSize: 40, color: '#5b6270', mb: 1 }} />
            <Typography sx={{ fontSize: '0.875rem', color: '#5b6270', mb: 0.5 }}>No categories yet</Typography>
            <Typography sx={{ fontSize: '0.8125rem', color: '#6b7280' }}>Add categories to organize your products</Typography>
          </Box>
        ) : (
          (Array.isArray(tree) ? tree : []).filter((c) => c && c._id).map((cat) => (
            <CategoryRow key={cat._id} cat={cat}
              onEdit={openEdit} onDelete={handleDelete} onCreate={openCreate} />
          ))
        )}
      </Paper>

      {/* Create/Edit Dialog */}
      <Dialog open={dialog} onClose={closeDialog} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontSize: '1rem', fontWeight: 600, pb: 1 }}>
          {editId ? 'Edit category' : 'Add category'}
        </DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Name" size="small" sx={{ mt: 1, mb: 2 }}
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            inputProps={{ style: { fontSize: '0.8125rem' } }}
            InputLabelProps={{ sx: { fontSize: '0.8125rem' } }}
          />
          <TextField fullWidth label="Slug (auto-generated if empty)" size="small" sx={{ mb: 2 }}
            value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })}
            inputProps={{ style: { fontSize: '0.8125rem', fontFamily: 'monospace' } }}
            InputLabelProps={{ sx: { fontSize: '0.8125rem' } }}
          />
          <TextField fullWidth label="Description" size="small" multiline rows={2} sx={{ mb: 2 }}
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            inputProps={{ style: { fontSize: '0.8125rem' } }}
            InputLabelProps={{ sx: { fontSize: '0.8125rem' } }}
          />
          <TextField fullWidth select label="Parent category" size="small"
            value={form.parent} onChange={(e) => setForm({ ...form, parent: e.target.value })}
            InputLabelProps={{ sx: { fontSize: '0.8125rem' } }}
            SelectProps={{ sx: { fontSize: '0.8125rem' } }}
          >
            <option value="" style={{ fontSize: '0.8125rem' }}>None (root level)</option>
            {(flatData || []).filter((c) => c && c._id && c._id !== editId).map((c) => (
              <option key={c._id} value={c._id} style={{ fontSize: '0.8125rem' }}>{c.name}</option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} sx={{ fontSize: '0.8125rem', color: '#5b6270' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.name || createMut.isPending || updateMut.isPending}
            sx={{ fontSize: '0.8125rem' }}>
            {editId ? 'Save' : 'Add category'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete category?"
        message={`"${confirmDelete?.name}" will be deleted. Any subcategories will move up to the parent level.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
