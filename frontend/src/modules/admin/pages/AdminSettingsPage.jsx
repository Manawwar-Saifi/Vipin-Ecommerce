import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Typography, Paper, TextField, Button, Grid, Switch,
  FormControlLabel, Divider,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(null);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminApi.getSettingsApi().then((r) => r.data.data),
  });

  // Initialise the editable copy once settings arrive
  if (settings && !form) setForm(settings);

  const updateMut = useMutation({
    mutationFn: adminApi.updateSettingsApi,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); toast.success('Settings saved'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const handleSave = () => {
    // eslint-disable-next-line no-unused-vars
    const { _id, createdAt, updatedAt, ...data } = form;
    updateMut.mutate(data);
  };

  if (isLoading || !form) return <Typography>Loading...</Typography>;

  const update = (key, value) => setForm({ ...form, [key]: value });
  const updateNested = (parent, key, value) => setForm({ ...form, [parent]: { ...form[parent], [key]: value } });

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Store Settings</Typography>
        <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={updateMut.isPending}>
          {updateMut.isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* General */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>General</Typography>
            <TextField fullWidth label="Store Name" sx={{ mb: 2 }} value={form.storeName || ''} onChange={(e) => update('storeName', e.target.value)} />
            <TextField fullWidth label="Store Email" sx={{ mb: 2 }} value={form.storeEmail || ''} onChange={(e) => update('storeEmail', e.target.value)} />
            <TextField fullWidth label="Store Phone" sx={{ mb: 2 }} value={form.storePhone || ''} onChange={(e) => update('storePhone', e.target.value)} />
            <TextField fullWidth label="Contact Address" multiline rows={2} value={form.contactAddress || ''} onChange={(e) => update('contactAddress', e.target.value)} />
          </Paper>
        </Grid>

        {/* Regional */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Regional</Typography>
            <Grid container spacing={2}>
              <Grid size={6}><TextField fullWidth label="Currency" value={form.currency || ''} onChange={(e) => update('currency', e.target.value)} /></Grid>
              <Grid size={6}><TextField fullWidth label="Currency Symbol" value={form.currencySymbol || ''} onChange={(e) => update('currencySymbol', e.target.value)} /></Grid>
              <Grid size={6}><TextField fullWidth label="Default Tax Rate (%)" type="number" value={form.defaultTaxRate ?? ''} onChange={(e) => update('defaultTaxRate', Number(e.target.value))} /></Grid>
              <Grid size={6}><TextField fullWidth label="Free Shipping Above" type="number" value={form.freeShippingThreshold ?? ''} onChange={(e) => update('freeShippingThreshold', Number(e.target.value))} /></Grid>
            </Grid>
            <Divider sx={{ my: 2 }} />
            <FormControlLabel
              control={<Switch checked={form.maintenanceMode || false} onChange={(e) => update('maintenanceMode', e.target.checked)} color="error" />}
              label="Maintenance Mode"
            />
            <Typography variant="caption" color="text.secondary" display="block">
              When enabled, storefront shows maintenance message
            </Typography>
          </Paper>
        </Grid>

        {/* Social Links */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Social Links</Typography>
            <TextField fullWidth label="Facebook" sx={{ mb: 2 }} value={form.socialLinks?.facebook || ''} onChange={(e) => updateNested('socialLinks', 'facebook', e.target.value)} />
            <TextField fullWidth label="Instagram" sx={{ mb: 2 }} value={form.socialLinks?.instagram || ''} onChange={(e) => updateNested('socialLinks', 'instagram', e.target.value)} />
            <TextField fullWidth label="Twitter / X" sx={{ mb: 2 }} value={form.socialLinks?.twitter || ''} onChange={(e) => updateNested('socialLinks', 'twitter', e.target.value)} />
            <TextField fullWidth label="YouTube" value={form.socialLinks?.youtube || ''} onChange={(e) => updateNested('socialLinks', 'youtube', e.target.value)} />
          </Paper>
        </Grid>

        {/* SEO */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>SEO Defaults</Typography>
            <TextField fullWidth label="Default Meta Title" sx={{ mb: 2 }} value={form.seoDefaults?.metaTitle || ''} onChange={(e) => updateNested('seoDefaults', 'metaTitle', e.target.value)} />
            <TextField fullWidth label="Default Meta Description" multiline rows={3} sx={{ mb: 2 }} value={form.seoDefaults?.metaDescription || ''} onChange={(e) => updateNested('seoDefaults', 'metaDescription', e.target.value)} />
            <TextField fullWidth label="Footer Text" multiline rows={2} value={form.footerText || ''} onChange={(e) => update('footerText', e.target.value)} />
          </Paper>
        </Grid>

        {/* COD Advance */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>COD Advance</Typography>
            <FormControlLabel
              control={<Switch checked={form.codAdvanceEnabled || false} onChange={(e) => update('codAdvanceEnabled', e.target.checked)} color="primary" />}
              label="Enable COD Advance Payment"
            />
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
              When enabled, customers must pay an advance amount via Razorpay before a COD order is confirmed. Balance is collected on delivery.
            </Typography>
            <Grid container spacing={2}>
              <Grid size={12}>
                <TextField fullWidth label="Advance Amount (₹)" type="number" value={form.codAdvanceAmount ?? ''} onChange={(e) => update('codAdvanceAmount', Number(e.target.value))} />
              </Grid>
            </Grid>
            <Typography variant="caption" color="text.secondary" display="block">
              Default: ₹100. Applies to all COD orders.
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
