import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  Box, Typography, Paper, TextField, Button, Grid, Chip, Avatar, Divider,
  InputAdornment, IconButton,
} from '@mui/material';
import { Visibility, VisibilityOff, LockOutlined, PersonOutline } from '@mui/icons-material';
import toast from 'react-hot-toast';
import useAuthStore from '../../../store/authStore';
import { useProfile } from '../../../hooks/useUser';
import { updateProfileApi } from '../../../api/userApi';
import { changePasswordApi } from '../../../api/authApi';

// Stricter than the customer rule: staff accounts guard the whole store
const STAFF_PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/;
const STAFF_PASSWORD_HINT = 'At least 12 characters with upper & lower case letters, a number and a symbol';

const ROLE_LABEL = {
  super_admin: 'Super Admin', admin: 'Admin', sub_admin: 'Sub Admin', editor: 'Editor',
};

const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

function ProfileForm({ profile, onSaved }) {
  const [form, setForm] = useState({
    firstName: profile.firstName || '',
    lastName: profile.lastName || '',
    phone: profile.phone || '',
  });
  const f = (k) => ({ value: form[k], onChange: (e) => setForm((p) => ({ ...p, [k]: e.target.value })) });

  const save = useMutation({
    mutationFn: () => updateProfileApi({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim() || undefined,
    }),
    onSuccess: (res) => { onSaved(res.data.data); toast.success('Profile updated'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
  });

  const invalid = form.firstName.trim().length < 2 || form.lastName.trim().length < 2;

  return (
    <Box component="form" onSubmit={(e) => { e.preventDefault(); if (!invalid) save.mutate(); }}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="First name" size="small" fullWidth required {...f('firstName')} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Last name" size="small" fullWidth required {...f('lastName')} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Email" size="small" fullWidth value={profile.email} disabled
            helperText="Email can't be changed here" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Phone" size="small" fullWidth type="tel" {...f('phone')} />
        </Grid>
      </Grid>
      <Button type="submit" variant="contained" sx={{ mt: 2 }} disabled={invalid || save.isPending}>
        {save.isPending ? 'Saving…' : 'Save changes'}
      </Button>
    </Box>
  );
}

function PasswordForm() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [show, setShow] = useState(false);
  const f = (k) => ({ value: form[k], onChange: (e) => setForm((p) => ({ ...p, [k]: e.target.value })) });

  const weak = form.newPassword && !STAFF_PASSWORD_RULE.test(form.newPassword);
  const mismatch = form.confirm && form.confirm !== form.newPassword;
  const same = form.newPassword && form.newPassword === form.currentPassword;
  const canSubmit = form.currentPassword && form.newPassword && !weak && !mismatch && !same
    && form.confirm === form.newPassword;

  const change = useMutation({
    mutationFn: () => changePasswordApi({
      currentPassword: form.currentPassword, newPassword: form.newPassword,
    }),
    onSuccess: () => {
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed. All other devices have been signed out.');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not change password'),
  });

  const adornment = (
    <InputAdornment position="end">
      <IconButton size="small" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide passwords' : 'Show passwords'}>
        {show ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
      </IconButton>
    </InputAdornment>
  );
  const type = show ? 'text' : 'password';

  return (
    <Box component="form" onSubmit={(e) => { e.preventDefault(); if (canSubmit) change.mutate(); }}>
      <Grid container spacing={2}>
        <Grid size={12}>
          <TextField label="Current password" size="small" fullWidth type={type}
            autoComplete="current-password" {...f('currentPassword')}
            slotProps={{ input: { endAdornment: adornment } }} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="New password" size="small" fullWidth type={type}
            autoComplete="new-password" {...f('newPassword')}
            error={!!weak || !!same}
            helperText={same ? 'Must differ from the current password' : STAFF_PASSWORD_HINT} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField label="Confirm new password" size="small" fullWidth type={type}
            autoComplete="new-password" {...f('confirm')}
            error={!!mismatch} helperText={mismatch ? "Passwords don't match" : ' '} />
        </Grid>
      </Grid>
      <Button type="submit" variant="contained" sx={{ mt: 2 }} disabled={!canSubmit || change.isPending}>
        {change.isPending ? 'Updating…' : 'Change password'}
      </Button>
    </Box>
  );
}

function SignOutEverywhere() {
  const navigate = useNavigate();
  const logoutAll = useAuthStore((s) => s.logoutAll);
  const [confirming, setConfirming] = useState(false);

  const run = useMutation({
    mutationFn: logoutAll,
    onSuccess: () => {
      toast.success('Signed out on all devices');
      navigate('/login', { replace: true });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not sign out everywhere'),
  });

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box sx={{ flex: 1, minWidth: 220 }}>
        <Typography sx={{ fontWeight: 600, fontSize: 14 }}>Sign out of all devices</Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Use this if you signed in on a shared computer or think someone else has access.
          You'll need to sign in again here too.
        </Typography>
      </Box>
      {confirming ? (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" onClick={() => setConfirming(false)} disabled={run.isPending}>Cancel</Button>
          <Button size="small" variant="contained" color="error" onClick={() => run.mutate()} disabled={run.isPending}>
            {run.isPending ? 'Signing out…' : 'Yes, sign out everywhere'}
          </Button>
        </Box>
      ) : (
        <Button size="small" variant="outlined" color="error" onClick={() => setConfirming(true)}>
          Sign out everywhere
        </Button>
      )}
    </Box>
  );
}

export default function AdminProfilePage() {
  const { user, setUser } = useAuthStore();
  const { data: profile, isLoading } = useProfile();
  const me = profile || user;

  if (isLoading || !me) {
    return <Typography sx={{ p: 3, color: 'text.secondary' }}>Loading…</Typography>;
  }

  return (
    <Box sx={{ maxWidth: 820 }}>
      <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>My profile</Typography>

      {/* Summary */}
      <Paper variant="outlined" sx={{ p: 2.5, mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Avatar src={me.avatar || undefined} sx={{ width: 56, height: 56, bgcolor: '#eaf3ff', color: '#0b5fd1' }}>
          {me.firstName?.[0]}{me.lastName?.[0]}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>{me.firstName} {me.lastName}</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }} noWrap>{me.email}</Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.5 }}>
            Last login: {fmtDate(me.lastLogin)}
          </Typography>
        </Box>
        <Chip size="small" color="primary" variant="outlined" label={ROLE_LABEL[me.role] || me.role} />
      </Paper>

      {/* Details */}
      <Paper variant="outlined" sx={{ p: 2.5, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <PersonOutline fontSize="small" />
          <Typography sx={{ fontWeight: 600 }}>Personal details</Typography>
        </Box>
        {/* key: re-seed the form once the fresh profile arrives */}
        <ProfileForm key={me._id + (me.updatedAt || '')} profile={me} onSaved={setUser} />
      </Paper>

      {/* Security */}
      <Paper variant="outlined" sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <LockOutlined fontSize="small" />
          <Typography sx={{ fontWeight: 600 }}>Password & security</Typography>
        </Box>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2 }}>
          You can be signed in on up to 5 devices at once. Changing your password signs out
          every other device. After 5 wrong passwords the
          account is locked for 15 minutes, and the admin panel signs you out after 30 minutes
          of inactivity.
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <PasswordForm />
        <Divider sx={{ my: 2.5 }} />
        <SignOutEverywhere />
      </Paper>
    </Box>
  );
}
