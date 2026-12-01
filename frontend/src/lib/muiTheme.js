import { createTheme } from '@mui/material/styles';

/**
 * MUI theme — BudsWiser light: white surfaces, black text, electric-blue
 * primary (logo), red accent. Matches the storefront's black & white theme
 * with the logo blue used as the interactive accent.
 * Font sizes: 12px (caption), 14px (body), 16px (subtitle).
 */

const muiTheme = createTheme({
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    fontSize: 14,
    h4: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.01em' },
    h5: { fontSize: '1rem', fontWeight: 600 },
    h6: { fontSize: '0.875rem', fontWeight: 600 },
    subtitle1: { fontSize: '0.875rem', fontWeight: 500 },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 500 },
    body1: { fontSize: '0.875rem' },   // 14px
    body2: { fontSize: '0.8125rem' },  // 13px
    caption: { fontSize: '0.75rem' },  // 12px
    button: { fontSize: '0.8125rem' },
  },
  palette: {
    mode: 'light',
    primary: {
      main: '#1e88ff',
      light: '#4da3ff',
      dark: '#0b5fd1',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#e01b23',
      contrastText: '#ffffff',
    },
    background: {
      default: '#ffffff',
      paper: '#ffffff',
    },
    text: {
      primary: '#0a0a0f',
      secondary: '#5b6270',
    },
    divider: '#e5e7eb',
    success: { main: '#0b7a4e', contrastText: '#ffffff' },
    warning: { main: '#f0b429', contrastText: '#1a1300' },
    error: { main: '#e01b23', contrastText: '#ffffff' },
    info: { main: '#1e88ff', contrastText: '#ffffff' },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          borderRadius: 8,
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' },
        },
        contained: {
          '&:hover': { backgroundColor: '#0b5fd1' },
        },
        outlined: {
          borderColor: '#d1d5db',
          color: '#0a0a0f',
          '&:hover': { backgroundColor: '#f7f8fa', borderColor: '#1e88ff' },
        },
        text: {
          '&:hover': { backgroundColor: 'rgba(30,136,255,0.12)' },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.08), 0 1px 2px 0 rgba(0,0,0,0.06)',
          borderRadius: 8,
          backgroundImage: 'none',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.08), 0 1px 2px 0 rgba(0,0,0,0.06)',
          borderRadius: 8,
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500, fontSize: '0.75rem' },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            backgroundColor: '#f7f8fa',
            '& fieldset': { borderColor: '#d1d5db' },
            '&:hover fieldset': { borderColor: '#9aa3af' },
            '&.Mui-focused fieldset': { borderColor: '#1e88ff' },
          },
        },
      },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: {
          border: 'none',
          borderRadius: 8,
          backgroundColor: '#ffffff',
          '& .MuiDataGrid-columnHeader': {
            backgroundColor: '#f7f8fa',
            fontSize: '0.75rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: '#5b6270',
            borderBottom: '1px solid #e5e7eb',
          },
          '& .MuiDataGrid-cell': {
            fontSize: '0.8125rem',
            borderBottom: '1px solid #eef0f3',
            color: '#0a0a0f',
          },
          '& .MuiDataGrid-row:hover': {
            backgroundColor: '#f7f8fa',
          },
          '& .MuiDataGrid-footerContainer': {
            backgroundColor: '#ffffff',
            borderTop: '1px solid #e5e7eb',
          },
          '& .MuiTablePagination-root': { color: '#5b6270' },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#ffffff',
          color: '#5b6270',
          borderRight: '1px solid #e5e7eb',
          borderRadius: 0,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          margin: 0,
          padding: '8px 16px',
          color: '#5b6270',
          '&.Mui-selected': {
            backgroundColor: 'rgba(30,136,255,0.14)',
            color: '#0b5fd1',
            borderLeft: '3px solid #1e88ff',
            paddingLeft: '13px',
            '&:hover': { backgroundColor: 'rgba(30,136,255,0.22)' },
          },
          '&:hover': {
            backgroundColor: 'rgba(30,136,255,0.08)',
          },
        },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: { color: 'inherit', minWidth: 36 },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: '#0a0a0f',
          boxShadow: 'none',
          backgroundImage: 'none',
          borderBottom: '1px solid #e5e7eb',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: '#0a0a0f',
          color: '#f2f4f8',
          border: '1px solid #e5e7eb',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: '#ffffff',
          backgroundImage: 'none',
          border: '1px solid #e5e7eb',
        },
      },
    },
  },
});

export default muiTheme;
