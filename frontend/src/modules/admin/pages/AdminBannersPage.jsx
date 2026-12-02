import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Typography, Button, Paper, Grid, Chip, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, IconButton, Card, CardMedia, CardContent, CardActions,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import * as adminApi from '../../../api/adminApi';
import { uploadImageApi } from '../../../api/uploadApi';
import ConfirmDialog from '../../../components/ConfirmDialog';

const POS_COLORS = { hero: 'secondary', sidebar: 'info', popup: 'warning' };
const INIT = { title: '', image: '', link: '', position: 'hero', isActive: true, sortOrder: 0, startDate: '', endDate: '' };

export default function AdminBannersPage() {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState(INIT);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadImageApi(file, 'banners');
      setForm((p) => ({ ...p, image: url }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const { data: banners = [], isLoading } = useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: async () => {
      const r = await adminApi.getAllBannersApi();
      const raw = r?.data?.data;
      const arr = Array.isArray(raw) ? raw : (raw?.data || []);
      return arr.filter((b) => b && b._id);
    },
  });

  const createMut = useMutation({
    mutationFn: adminApi.createBannerApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'banners'] }); toast.success('Banner created'); setDialog(false); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateBannerApi(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'banners'] }); toast.success('Updated'); setDialog(false); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMut = useMutation({
    mutationFn: adminApi.deleteBannerApi,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'banners'] });
      toast.success('Banner deleted');
      setConfirmDelete(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  });

  const openEdit = (b) => {
    setEditId(b._id);
    setForm({ title: b.title, image: b.image || '', link: b.link || '', position: b.position, isActive: b.isActive, sortOrder: b.sortOrder || 0, startDate: b.startDate ? dayjs(b.startDate).format('YYYY-MM-DD') : '', endDate: b.endDate ? dayjs(b.endDate).format('YYYY-MM-DD') : '' });
    setDialog(true);
  };

  const handleSave = () => {
    const payload = { ...form, startDate: form.startDate ? new Date(form.startDate).toISOString() : null, endDate: form.endDate ? new Date(form.endDate).toISOString() : null };
    if (editId) updateMut.mutate({ id: editId, data: payload });
    else createMut.mutate(payload);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Banners</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setEditId(null); setForm(INIT); setDialog(true); }}>Add Banner</Button>
      </Box>

      {isLoading ? <Typography>Loading...</Typography> : banners.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}><Typography color="text.secondary">No banners yet</Typography></Paper>
      ) : (
        <Grid container spacing={3}>
          {banners.map((b) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={b._id}>
              <Card>
                <CardMedia component="div" sx={{ height: 140, bgcolor: 'grey.100', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {b.image ? <img src={b.image} alt={b.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> :
                    <Typography color="text.secondary" variant="body2">No image</Typography>}
                </CardMedia>
                <CardContent sx={{ pb: 1 }}>
                  <Typography variant="subtitle1" fontWeight={600}>{b.title}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                    <Chip label={b.position} size="small" color={POS_COLORS[b.position]} />
                    <Chip label={b.isActive ? 'Active' : 'Inactive'} size="small" color={b.isActive ? 'success' : 'default'} variant="outlined" />
                  </Box>
                  {b.endDate && <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Expires: {dayjs(b.endDate).format('DD MMM YYYY')}
                  </Typography>}
                </CardContent>
                <CardActions>
                  <Button size="small" onClick={() => openEdit(b)} sx={{ fontSize: '12px' }}>Edit</Button>
                  <Button size="small" color="error" onClick={() => setConfirmDelete(b)} sx={{ fontSize: '12px' }}>Delete</Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editId ? 'Edit Banner' : 'New Banner'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Title" sx={{ mt: 1, mb: 2 }} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Box sx={{ mb: 2 }}>
            {form.image && (
              <Box component="img" src={form.image} alt="Banner preview"
                sx={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 1, mb: 1 }} />
            )}
            <Button variant="outlined" component="label" disabled={uploading}>
              {uploading ? 'Uploading…' : form.image ? 'Change image' : 'Upload image'}
              <input hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageSelect} />
            </Button>
          </Box>
          <TextField fullWidth label="Link URL" sx={{ mb: 2 }} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
          <Grid container spacing={2}>
            <Grid size={6}>
              <FormControl fullWidth><InputLabel>Position</InputLabel>
                <Select value={form.position} label="Position" onChange={(e) => setForm({ ...form, position: e.target.value })}>
                  <MenuItem value="hero">Hero</MenuItem>
                  <MenuItem value="sidebar">Sidebar</MenuItem>
                  <MenuItem value="popup">Popup</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={6}><TextField fullWidth label="Sort Order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} /></Grid>
            <Grid size={6}><TextField fullWidth label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
            <Grid size={6}><TextField fullWidth label="End Date" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.title || createMut.isPending || updateMut.isPending}>{editId ? 'Update' : 'Create'}</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete banner?"
        message={`"${confirmDelete?.title}" will be permanently removed from your storefront.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMut.isPending}
        onConfirm={() => confirmDelete?._id && deleteMut.mutate(confirmDelete._id)}
        onClose={() => setConfirmDelete(null)}
      />
    </Box>
  );
}
