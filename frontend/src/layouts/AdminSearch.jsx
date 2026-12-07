import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Autocomplete, Box, InputBase, Typography } from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { canOpenAdminPage } from '../lib/permissions';

/** Lists the top-bar search can open, filtered by what the staff member may see */
const TARGETS = [
  { label: 'Orders', path: '/admin/orders', hint: 'order number, customer name, email or phone' },
  { label: 'Products', path: '/admin/products', hint: 'name or SKU' },
  { label: 'Customers', path: '/admin/users', hint: 'name or email' },
];

/**
 * Admin top-bar search. Type, then press Enter to search the list you're on
 * (or the first one you can open), or pick another list from the dropdown.
 * Opens e.g. /admin/orders?search=… — the list pages read the term from the URL.
 */
export default function AdminSearch({ user }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [input, setInput] = useState('');

  const allowed = TARGETS.filter((t) => canOpenAdminPage(user, t.path));
  if (allowed.length === 0) return <Box sx={{ flex: 1 }} />;

  // The list you're on comes first, so Enter searches it
  const here = allowed.find((t) => pathname.startsWith(t.path));
  const ordered = here ? [here, ...allowed.filter((t) => t !== here)] : allowed;
  const term = input.trim();
  const options = term ? ordered.map((t) => ({ ...t, term })) : [];

  const open = (target) => {
    if (!target || !term) return;
    navigate(`${target.path}?search=${encodeURIComponent(term)}`);
    setInput('');
  };

  return (
    <Autocomplete
      freeSolo
      autoHighlight
      options={options}
      filterOptions={(x) => x}
      getOptionLabel={(o) => (typeof o === 'string' ? o : o.term)}
      getOptionKey={(o) => (typeof o === 'string' ? o : o.path)}
      value={null}
      inputValue={input}
      onInputChange={(_, v, reason) => { if (reason !== 'reset') setInput(v); }}
      onChange={(_, v) => open(typeof v === 'string' ? ordered[0] : v)}
      sx={{ flex: 1, maxWidth: 500, mx: 'auto' }}
      renderOption={(props, o) => {
        const { key, ...rest } = props;
        return (
          <Box component="li" key={key} {...rest} sx={{ flexDirection: 'column', alignItems: 'flex-start !important' }}>
            <Typography sx={{ fontSize: '13px' }}>
              Search <strong>{o.label.toLowerCase()}</strong> for “{o.term}”
            </Typography>
            <Typography sx={{ fontSize: '11px', color: '#6b7280' }}>by {o.hint}</Typography>
          </Box>
        );
      }}
      renderInput={(params) => (
        <Box
          ref={params.InputProps.ref}
          sx={{
            display: 'flex', alignItems: 'center', gap: 1,
            bgcolor: '#f7f8fa', borderRadius: 2, px: 1.5, py: 0.5,
            border: '1px solid #e5e7eb',
          }}
        >
          <SearchIcon sx={{ fontSize: 18, color: '#6b7280' }} />
          <InputBase
            inputProps={{ ...params.inputProps, 'aria-label': 'Search the admin panel' }}
            placeholder={`Search ${ordered.map((t) => t.label.toLowerCase()).join(', ')}…`}
            sx={{ flex: 1, fontSize: '0.8125rem' }}
          />
        </Box>
      )}
    />
  );
}
