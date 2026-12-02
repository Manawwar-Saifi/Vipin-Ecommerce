import { useState } from 'react';
import {
  Box, Typography, TextField, Switch, FormControlLabel, Button, Chip,
  Alert as MuiAlert, CircularProgress,
} from '@mui/material';
import {
  CheckCircle as CheckIcon, Error as ErrorIcon, Science as TestIcon,
  Save as SaveIcon,
} from '@mui/icons-material';

const SOURCE_LABELS = {
  db: { label: 'Admin-managed', color: '#0b7a4e', bg: '#2fd08a' },
  env: { label: 'From .env', color: '#b45309', bg: '#f0b429' },
  none: { label: 'Not configured', color: '#5b6270', bg: '#f2f4f8' },
};

export default function IntegrationProviderForm({ provider, onSave, onTest, saving, testing }) {
  const [form, setForm] = useState({});
  const [enabled, setEnabled] = useState(true);
  const [testResult, setTestResult] = useState(null);

  // Re-sync form state whenever the provider data changes (adjusted during
  // render rather than in an effect)
  const [syncedProvider, setSyncedProvider] = useState(null);
  if (provider && provider !== syncedProvider) {
    setSyncedProvider(provider);
    setForm(provider.creds || {});
    setEnabled(provider.enabled ?? true);
    setTestResult(null);
  }

  if (!provider) return null;

  const source = SOURCE_LABELS[provider.source] || SOURCE_LABELS.none;
  const secretFields = new Set(provider.secretFields || []);

  const handleFieldChange = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSave = async () => {
    await onSave({ enabled, creds: form });
  };

  const handleTest = async () => {
    setTestResult(null);
    // Only send cred overrides if the admin edited something — otherwise
    // use whatever's currently stored (so we test the real config).
    const result = await onTest();
    setTestResult(result);
  };

  return (
    <Box sx={{ maxWidth: 680 }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography sx={{ fontSize: '1.1rem', fontWeight: 600 }}>
          {provider.label}
        </Typography>
        <Chip
          label={source.label}
          size="small"
          sx={{
            fontSize: '11px',
            fontWeight: 600,
            bgcolor: source.bg,
            color: source.color,
            border: 'none',
          }}
        />
        {provider.lastTestStatus === 'ok' && (
          <Chip
            icon={<CheckIcon sx={{ fontSize: 14 }} />}
            label="Last test: ok"
            size="small"
            sx={{ fontSize: '11px', bgcolor: '#e7f8f0', color: '#0b7a4e' }}
          />
        )}
        {provider.lastTestStatus === 'failed' && (
          <Chip
            icon={<ErrorIcon sx={{ fontSize: 14 }} />}
            label="Last test: failed"
            size="small"
            sx={{ fontSize: '11px', bgcolor: '#fdeced', color: '#c01821' }}
          />
        )}
      </Box>

      {/* Enabled toggle */}
      <FormControlLabel
        control={
          <Switch
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            size="small"
          />
        }
        label={<Typography sx={{ fontSize: '13px', fontWeight: 500 }}>Enabled</Typography>}
        sx={{ mb: 2 }}
      />

      {/* Dynamic fields */}
      <Box sx={{ display: 'grid', gap: 2, mb: 3 }}>
        {provider.fields?.map((field) => {
          const isSecret = secretFields.has(field.key);
          const type =
            field.type === 'password' ? 'password' :
            field.type === 'number' ? 'number' :
            'text';

          if (field.type === 'boolean') {
            return (
              <FormControlLabel
                key={field.key}
                control={
                  <Switch
                    size="small"
                    checked={Boolean(form[field.key])}
                    onChange={(e) => handleFieldChange(field.key, e.target.checked)}
                  />
                }
                label={<Typography sx={{ fontSize: '13px' }}>{field.label}</Typography>}
              />
            );
          }

          return (
            <TextField
              key={field.key}
              size="small"
              label={field.label + (field.required ? ' *' : '')}
              type={type}
              value={form[field.key] ?? ''}
              onChange={(e) => handleFieldChange(field.key, e.target.value)}
              placeholder={field.placeholder || ''}
              helperText={
                isSecret && form[field.key] === '••••••'
                  ? 'Leave as ••••••• to keep the existing value'
                  : field.helpText || ''
              }
              slotProps={{
                input: { sx: { fontSize: '13px' } },
                inputLabel: { sx: { fontSize: '13px' } },
                formHelperText: { sx: { fontSize: '11px' } },
              }}
              fullWidth
            />
          );
        })}
      </Box>

      {/* Test result */}
      {testResult && (
        <MuiAlert
          severity={testResult.ok ? 'success' : 'error'}
          sx={{ mb: 2, fontSize: '12px' }}
        >
          {testResult.message}
        </MuiAlert>
      )}

      {/* Actions */}
      <Box sx={{ display: 'flex', gap: 1.5 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={testing ? <CircularProgress size={14} /> : <TestIcon sx={{ fontSize: 16 }} />}
          onClick={handleTest}
          disabled={testing || saving || provider.source === 'none'}
          sx={{ fontSize: '12px' }}
        >
          {testing ? 'Testing…' : 'Test connection'}
        </Button>
        <Button
          variant="contained"
          size="small"
          startIcon={saving ? <CircularProgress size={14} sx={{ color: '#fff' }} /> : <SaveIcon sx={{ fontSize: 16 }} />}
          onClick={handleSave}
          disabled={saving || testing}
          sx={{ fontSize: '12px' }}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </Box>

      {provider.updatedAt && (
        <Typography sx={{ fontSize: '11px', color: '#6b7280', mt: 2 }}>
          Last updated {new Date(provider.updatedAt).toLocaleString()}
        </Typography>
      )}
    </Box>
  );
}
