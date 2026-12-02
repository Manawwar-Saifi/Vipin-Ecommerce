import {
  Dialog, DialogTitle, DialogContent, DialogContentText,
  DialogActions, Button, Box,
} from '@mui/material';
import { Warning as WarningIcon } from '@mui/icons-material';

/**
 * Reusable confirmation dialog for destructive actions.
 *
 * Usage:
 *   const [confirm, setConfirm] = useState(null);
 *   ...
 *   <ConfirmDialog
 *     open={!!confirm}
 *     title="Delete product?"
 *     message="This will permanently archive the product."
 *     confirmLabel="Delete"
 *     onConfirm={() => { mutate(confirm.id); setConfirm(null); }}
 *     onClose={() => setConfirm(null)}
 *     destructive
 *   />
 */
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: 2 } } }}
    >
      <DialogTitle sx={{ fontSize: '15px', fontWeight: 600, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        {destructive && (
          <Box sx={{
            width: 32, height: 32, borderRadius: '50%',
            bgcolor: '#fdeced', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <WarningIcon sx={{ fontSize: 18, color: '#c01821' }} />
          </Box>
        )}
        {title}
      </DialogTitle>
      <DialogContent>
        <DialogContentText
          component={typeof message === 'string' ? 'p' : 'div'} // rich content can't live in a <p>
          sx={{ fontSize: '13px', color: '#5b6270' }}
        >
          {message}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ fontSize: '13px', color: '#5b6270' }} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          sx={{
            fontSize: '13px',
            bgcolor: destructive ? '#e01b23' : '#0a0a0f',
            '&:hover': { bgcolor: destructive ? '#b31414' : '#1e88ff' },
          }}
        >
          {loading ? 'Working...' : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
