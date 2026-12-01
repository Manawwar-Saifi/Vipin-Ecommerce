import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Typography, Paper, Tabs, Tab, CircularProgress, Chip,
} from '@mui/material';
import toast from 'react-hot-toast';
import {
  listIntegrationsApi, saveIntegrationApi, testIntegrationApi,
} from '../../../api/integrationsApi';
import IntegrationProviderForm from '../components/IntegrationProviderForm';

const CATEGORY_ORDER = ['media', 'email', 'payment', 'checkout', 'analytics'];
const CATEGORY_LABELS = {
  media: 'Media & Storage',
  email: 'Email',
  payment: 'Payments',
  checkout: 'Checkout',
  analytics: 'Analytics',
};

export default function AdminIntegrationsPage() {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState(null);

  const { data: providers = [], isLoading } = useQuery({
    queryKey: ['admin', 'integrations'],
    queryFn: () => listIntegrationsApi().then((r) => r.data.data),
  });

  // Default to the first provider once data arrives
  if (!activeId && providers.length > 0) {
    setActiveId(providers[0].id);
  }
  const active = providers.find((p) => p.id === activeId);

  const saveMut = useMutation({
    mutationFn: ({ id, payload }) => saveIntegrationApi(id, payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'integrations'] });
      toast.success(`${res.data.data.label} saved`);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Save failed'),
  });

  const testMut = useMutation({
    mutationFn: (id) => testIntegrationApi(id),
  });

  const handleSave = (payload) => saveMut.mutateAsync({ id: activeId, payload });
  const handleTest = async () => {
    try {
      const res = await testMut.mutateAsync(activeId);
      const result = res.data.data;
      qc.invalidateQueries({ queryKey: ['admin', 'integrations'] });
      return result;
    } catch (err) {
      return { ok: false, message: err.response?.data?.message || 'Test failed' };
    }
  };

  // Group providers by category for the sidebar
  const grouped = providers.reduce((acc, p) => {
    (acc[p.category] ||= []).push(p);
    return acc;
  }, {});

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>Integrations</Typography>
        <Typography sx={{ fontSize: '13px', color: '#5b6270', mt: 0.5 }}>
          Manage API keys for Cloudinary, SMTP, Razorpay, Stripe and future services — live-reload with no server restart.
        </Typography>
      </Box>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={24} />
        </Box>
      ) : providers.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>
            No integration providers registered. Add adapters under backend/src/integrations/providers/.
          </Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' } }}>
          {/* Sidebar: provider list grouped by category */}
          <Paper sx={{ width: { xs: '100%', md: 260 }, p: 1.5, flexShrink: 0 }}>
            {CATEGORY_ORDER.filter((cat) => grouped[cat]).map((cat) => (
              <Box key={cat} sx={{ mb: 2 }}>
                <Typography
                  sx={{
                    fontSize: '10px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#6b7280',
                    px: 1.5,
                    py: 0.75,
                  }}
                >
                  {CATEGORY_LABELS[cat] || cat}
                </Typography>
                {grouped[cat].map((p) => {
                  const isActive = p.id === activeId;
                  return (
                    <Box
                      key={p.id}
                      onClick={() => setActiveId(p.id)}
                      sx={{
                        px: 1.5,
                        py: 1,
                        borderRadius: 1,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        bgcolor: isActive ? '#eaf3ff' : 'transparent',
                        borderLeft: isActive ? '3px solid #1e88ff' : '3px solid transparent',
                        '&:hover': { bgcolor: '#f7f8fa' },
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: '13px',
                          fontWeight: isActive ? 600 : 500,
                          color: '#0a0a0f',
                        }}
                      >
                        {p.label}
                      </Typography>
                      <Chip
                        label={p.configured ? '•' : '○'}
                        size="small"
                        sx={{
                          width: 18,
                          height: 18,
                          fontSize: '10px',
                          '& .MuiChip-label': { px: 0 },
                          bgcolor: p.configured ? '#e7f8f0' : '#f7f8fa',
                          color: p.configured ? '#0b7a4e' : '#6b7280',
                        }}
                      />
                    </Box>
                  );
                })}
              </Box>
            ))}
          </Paper>

          {/* Main content: active provider form */}
          <Paper sx={{ flex: 1, p: { xs: 2, md: 3 } }}>
            {active ? (
              <IntegrationProviderForm
                provider={active}
                onSave={handleSave}
                onTest={handleTest}
                saving={saveMut.isPending}
                testing={testMut.isPending}
              />
            ) : (
              <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>
                Select a provider to configure.
              </Typography>
            )}
          </Paper>
        </Box>
      )}
    </Box>
  );
}
