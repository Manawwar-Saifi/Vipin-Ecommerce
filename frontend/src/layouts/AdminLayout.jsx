import { useState, useEffect, useRef, Suspense } from 'react';
import toast from 'react-hot-toast';
import { Outlet, Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary';
import PageLoader from '../components/PageLoader';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import {
  Box, Drawer, AppBar, Toolbar, Typography, List, ListItemButton,
  ListItemIcon, ListItemText, IconButton, Divider, Avatar, Menu, MenuItem,
  InputBase, Tooltip,
} from '@mui/material';
import {
  Home as HomeIcon,
  ShoppingCart as OrdersIcon,
  Inventory2 as ProductsIcon,
  People as CustomersIcon,
  BarChart as AnalyticsIcon,
  LocalOffer as DiscountsIcon,
  ViewList as CategoriesIcon,
  Campaign as BannersIcon,
  Article as PagesIcon,
  Settings as SettingsIcon,
  Extension as IntegrationsIcon,
  Menu as MenuIcon,
  Logout as LogoutIcon,
  Storefront as StoreIcon,
  Search as SearchIcon,
  ChevronLeft as CollapseIcon,
  ChevronRight as ExpandIcon,
  Label as BrandsIcon,
  Sell as TagsIcon,
  Collections as CollectionsIcon,
  LocalShipping as ShippingIcon,
  Receipt as TaxIcon,
  Star as ReviewsIcon,
  AssignmentReturn as ReturnsIcon,
  Store as VendorsIcon,
  History as ActivityLogIcon,
  Assessment as ReportsIcon,
} from '@mui/icons-material';
import muiTheme from '../lib/muiTheme';
import useAuthStore from '../store/authStore';
import { canOpenAdminPage } from '../lib/permissions';

const DRAWER_FULL = 240;
const DRAWER_MINI = 64;

const NAV_SECTIONS = [
  {
    label: null,
    items: [
      { label: 'Home', icon: <HomeIcon fontSize="small" />, path: '/admin' },
      { label: 'Orders', icon: <OrdersIcon fontSize="small" />, path: '/admin/orders' },
      { label: 'Products', icon: <ProductsIcon fontSize="small" />, path: '/admin/products' },
      { label: 'Categories', icon: <CategoriesIcon fontSize="small" />, path: '/admin/categories' },
      { label: 'Customers', icon: <CustomersIcon fontSize="small" />, path: '/admin/users' },
      { label: 'Analytics', icon: <AnalyticsIcon fontSize="small" />, path: '/admin/analytics' },
      { label: 'Discounts', icon: <DiscountsIcon fontSize="small" />, path: '/admin/coupons' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { label: 'Brands', icon: <BrandsIcon fontSize="small" />, path: '/admin/brands' },
      { label: 'Collections', icon: <CollectionsIcon fontSize="small" />, path: '/admin/collections' },
      { label: 'Tags', icon: <TagsIcon fontSize="small" />, path: '/admin/tags' },
    ],
  },
  {
    label: 'Fulfillment',
    items: [
      { label: 'Shipping', icon: <ShippingIcon fontSize="small" />, path: '/admin/shipping' },
      { label: 'Returns', icon: <ReturnsIcon fontSize="small" />, path: '/admin/returns' },
      { label: 'Tax', icon: <TaxIcon fontSize="small" />, path: '/admin/tax' },
    ],
  },
  {
    label: 'Moderation',
    items: [
      { label: 'Reviews', icon: <ReviewsIcon fontSize="small" />, path: '/admin/reviews' },
      { label: 'Vendors', icon: <VendorsIcon fontSize="small" />, path: '/admin/vendors' },
    ],
  },
  {
    label: 'Reports',
    items: [
      { label: 'Reports & Exports', icon: <ReportsIcon fontSize="small" />, path: '/admin/reports' },
    ],
  },
  {
    label: 'Content',
    items: [
      { label: 'Banners', icon: <BannersIcon fontSize="small" />, path: '/admin/banners' },
      { label: 'Pages', icon: <PagesIcon fontSize="small" />, path: '/admin/pages' },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Activity Log', icon: <ActivityLogIcon fontSize="small" />, path: '/admin/activity-log' },
      { label: 'Integrations', icon: <IntegrationsIcon fontSize="small" />, path: '/admin/integrations' },
      { label: 'Settings', icon: <SettingsIcon fontSize="small" />, path: '/admin/settings' },
    ],
  },
];

// Sign staff out after this long with no mouse/keyboard/touch activity, so an
// unattended admin tab can't be used by someone else.
const IDLE_LIMIT_MS = 30 * 60 * 1000;
const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];

function useIdleSignOut(onIdle) {
  const lastActive = useRef(0);
  const onIdleRef = useRef(onIdle);
  useEffect(() => { onIdleRef.current = onIdle; });

  useEffect(() => {
    // Activity is shared through localStorage so an idle second admin tab
    // doesn't sign out the tab you're actually working in.
    const KEY = 'adminLastActive';
    const write = () => {
      lastActive.current = Date.now();
      try { localStorage.setItem(KEY, String(lastActive.current)); } catch { /* storage full/blocked */ }
    };
    write();
    const bump = () => {
      if (Date.now() - lastActive.current > 5000) write(); // throttle writes
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    // Checking on an interval (not one long timeout) also catches a laptop
    // that slept past the limit.
    const timer = setInterval(() => {
      const shared = Number(localStorage.getItem(KEY)) || 0;
      if (Date.now() - Math.max(shared, lastActive.current) > IDLE_LIMIT_MS) onIdleRef.current();
    }, 30 * 1000);
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, bump));
      clearInterval(timer);
    };
  }, []);
}

/** Shown instead of a page the signed-in staff member isn't allowed to use */
function NoAccess({ hasAnyPage }) {
  return (
    <Box sx={{ textAlign: 'center', py: 8, px: 2 }}>
      <Typography sx={{ fontSize: 20, fontWeight: 600, mb: 1 }}>You don't have access to this page</Typography>
      <Typography sx={{ fontSize: 14, color: 'text.secondary', mb: 3 }}>
        {hasAnyPage
          ? 'Pick a section from the menu, or ask an admin to give you access.'
          : "Your account doesn't have any admin permissions yet. Ask an admin to grant them."}
      </Typography>
      <Link to="/admin/profile" style={{ color: '#1e88ff', fontSize: 14 }}>Go to my profile</Link>
    </Box>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  // Wait for the server to revoke the session before leaving the page
  const handleLogout = async () => {
    setAnchorEl(null);
    await logout();
    navigate('/login', { replace: true });
  };

  useIdleSignOut(async () => {
    await logout();
    toast('Signed out after 30 minutes of inactivity');
    navigate('/login', { replace: true, state: { from: location } });
  });
  const drawerWidth = collapsed ? DRAWER_MINI : DRAWER_FULL;

  // Only show sections this staff member can actually use
  const navSections = NAV_SECTIONS
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canOpenAdminPage(user, item.path)),
    }))
    .filter((section) => section.items.length > 0);
  const firstAllowedPage = navSections[0]?.items[0]?.path;
  const pageAllowed = canOpenAdminPage(user, location.pathname);
  const isDashboard = location.pathname.replace(/\/+$/, '') === '/admin';

  const isActive = (path) =>
    path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(path);

  const renderNavItem = (item) => {
    const active = isActive(item.path);
    const button = (
      <ListItemButton
        key={item.path}
        component={Link}
        to={item.path}
        selected={active}
        onClick={() => setMobileOpen(false)}
        sx={{
          py: 0.6, minHeight: 36,
          justifyContent: collapsed ? 'center' : 'flex-start',
          px: collapsed ? 1.5 : undefined,
        }}
      >
        <ListItemIcon sx={{
          fontSize: 18,
          justifyContent: 'center',
          minWidth: collapsed ? 0 : 36,
        }}>
          {item.icon}
        </ListItemIcon>
        {!collapsed && (
          <ListItemText
            primary={item.label}
            primaryTypographyProps={{ fontSize: '14px', fontWeight: active ? 500 : 400 }}
          />
        )}
      </ListItemButton>
    );

    return collapsed ? (
      <Tooltip key={item.path} title={item.label} placement="right" arrow>
        {button}
      </Tooltip>
    ) : button;
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', py: 1 }}>
      {/* Store header */}
      <Box sx={{
        px: collapsed ? 1 : 2, py: 1.5,
        display: 'flex', alignItems: 'center',
        gap: collapsed ? 0 : 1.5,
        justifyContent: collapsed ? 'center' : 'flex-start',
      }}>
        <Box component="img" src="/budswiser-logo-1.webp" alt="BudsWiser"
          sx={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
        {!collapsed && (
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: '#0a0a0f', lineHeight: 1.3 }}>
              BudsWiser
            </Typography>
            <Typography sx={{ fontSize: '0.6875rem', color: '#6b7280', lineHeight: 1.2 }} noWrap>
              {user?.firstName} {user?.lastName}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Navigation */}
      <List sx={{ flex: 1, px: 0.5, py: 0.5, overflowY: 'auto', overflowX: 'hidden' }}>
        {navSections.map((section) => (
          <Box key={section.label || 'main'}>
            {section.label && !collapsed && (
              <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {section.label}
                </Typography>
              </Box>
            )}
            {section.label && collapsed && (
              <Divider sx={{ borderColor: 'rgba(0,0,0,0.1)', my: 0.5, mx: 1 }} />
            )}
            {section.items.map(renderNavItem)}
          </Box>
        ))}
      </List>

      {/* Bottom */}
      <Divider sx={{ borderColor: 'rgba(0,0,0,0.1)' }} />

      {/* Online Store */}
      <Box sx={{ px: 0.5, py: 0.5 }}>
        {collapsed ? (
          <Tooltip title="Online Store" placement="right" arrow>
            <ListItemButton component={Link} to="/" sx={{ py: 0.6, justifyContent: 'center', px: 1.5 }}>
              <ListItemIcon sx={{ justifyContent: 'center', minWidth: 0 }}><StoreIcon fontSize="small" /></ListItemIcon>
            </ListItemButton>
          </Tooltip>
        ) : (
          <ListItemButton component={Link} to="/" sx={{ py: 0.6 }}>
            <ListItemIcon><StoreIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="Online Store" primaryTypographyProps={{ fontSize: '0.8125rem' }} />
          </ListItemButton>
        )}
      </Box>

      {/* Collapse toggle */}
      <Divider sx={{ borderColor: 'rgba(0,0,0,0.1)' }} />
      <Box sx={{ px: 0.5, py: 0.5 }}>
        <ListItemButton
          onClick={() => setCollapsed(!collapsed)}
          sx={{ py: 0.6, justifyContent: collapsed ? 'center' : 'flex-start', px: collapsed ? 1.5 : undefined }}
        >
          <ListItemIcon sx={{ justifyContent: 'center', minWidth: collapsed ? 0 : 36 }}>
            {collapsed ? <ExpandIcon fontSize="small" /> : <CollapseIcon fontSize="small" />}
          </ListItemIcon>
          {!collapsed && (
            <ListItemText primary="Collapse" primaryTypographyProps={{ fontSize: '0.8125rem' }} />
          )}
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
        {/* Sidebar — desktop */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              width: drawerWidth,
              transition: 'width 0.2s ease',
              overflowX: 'hidden',
            },
          }}
        >
          {drawer}
        </Drawer>

        {/* Sidebar — mobile (always full) */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_FULL },
          }}
        >
          {/* Mobile always shows full sidebar */}
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', py: 1 }}>
            <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box component="img" src="/budswiser-logo-1.webp" alt="BudsWiser"
                sx={{ width: 30, height: 30, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: '#0a0a0f', lineHeight: 1.3 }}>
                  BudsWiser
                </Typography>
                <Typography sx={{ fontSize: '0.6875rem', color: '#6b7280', lineHeight: 1.2 }} noWrap>
                  {user?.firstName} {user?.lastName}
                </Typography>
              </Box>
            </Box>
            <List sx={{ flex: 1, px: 0.5, py: 0.5, overflowY: 'auto' }}>
              {navSections.map((section) => (
                <Box key={section.label || 'main'}>
                  {section.label && (
                    <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
                      <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        {section.label}
                      </Typography>
                    </Box>
                  )}
                  {section.items.map((item) => {
                    const active = isActive(item.path);
                    return (
                      <ListItemButton key={item.path} component={Link} to={item.path} selected={active}
                        onClick={() => setMobileOpen(false)} sx={{ py: 0.6, minHeight: 36 }}>
                        <ListItemIcon sx={{ fontSize: 18, minWidth: 36 }}>{item.icon}</ListItemIcon>
                        <ListItemText primary={item.label}
                          primaryTypographyProps={{ fontSize: '14px', fontWeight: active ? 500 : 400 }} />
                      </ListItemButton>
                    );
                  })}
                </Box>
              ))}
            </List>
            <Divider sx={{ borderColor: 'rgba(0,0,0,0.1)' }} />
            <Box sx={{ px: 0.5, py: 0.5 }}>
              <ListItemButton component={Link} to="/" sx={{ py: 0.6 }}>
                <ListItemIcon><StoreIcon fontSize="small" /></ListItemIcon>
                <ListItemText primary="Online Store" primaryTypographyProps={{ fontSize: '0.8125rem' }} />
              </ListItemButton>
            </Box>
          </Box>
        </Drawer>

        {/* Main */}
        <Box sx={{
          flex: 1, display: 'flex', flexDirection: 'column',
          ml: { md: `${drawerWidth}px` },
          transition: 'margin-left 0.2s ease',
        }}>
          {/* Top bar */}
          <AppBar position="sticky" elevation={0}>
            <Toolbar sx={{ minHeight: '48px !important', px: 2 }}>
              <IconButton edge="start" size="small" sx={{ display: { md: 'none' }, mr: 1 }} onClick={() => setMobileOpen(true)}>
                <MenuIcon fontSize="small" />
              </IconButton>

              {/* Search */}
              <Box sx={{
                flex: 1, maxWidth: 500, mx: 'auto',
                display: 'flex', alignItems: 'center', gap: 1,
                bgcolor: '#f7f8fa', borderRadius: 2, px: 1.5, py: 0.5,
                border: '1px solid #e5e7eb',
              }}>
                <SearchIcon sx={{ fontSize: 18, color: '#6b7280' }} />
                <InputBase placeholder="Search..." sx={{ flex: 1, fontSize: '0.8125rem' }} />
              </Box>

              <Box sx={{ flex: 1 }} />

              {/* User menu */}
              <IconButton size="small" aria-label="user menu" onClick={(e) => setAnchorEl(e.currentTarget)}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: '#eaf3ff', color: '#0b5fd1', fontSize: '0.7rem' }}>
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </Avatar>
              </IconButton>
              <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}
                PaperProps={{ sx: { minWidth: 180, mt: 1 } }}>
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600 }}>{user?.firstName} {user?.lastName}</Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: '#6b7280' }}>{user?.email}</Typography>
                </Box>
                <Divider />
                <MenuItem component={Link} to="/admin/profile" onClick={() => setAnchorEl(null)}
                  sx={{ fontSize: '0.8125rem' }}>Profile</MenuItem>
                <MenuItem onClick={handleLogout} sx={{ fontSize: '0.8125rem', color: 'error.main' }}>
                  <LogoutIcon fontSize="small" sx={{ mr: 1 }} /> Logout
                </MenuItem>
              </Menu>
            </Toolbar>
          </AppBar>

          {/* Content */}
          <Box sx={{ flex: 1, p: { xs: 2, md: 2.5 }, maxWidth: 1200, mx: 'auto', width: '100%' }}>
            <ErrorBoundary resetKey={location.pathname}>
              <Suspense fallback={<PageLoader />}>
                {pageAllowed ? (
                  <Outlet />
                ) : isDashboard && firstAllowedPage ? (
                  // No dashboard permission: open the first page they can use
                  <Navigate to={firstAllowedPage} replace />
                ) : (
                  <NoAccess hasAnyPage={!!firstAllowedPage} />
                )}
              </Suspense>
            </ErrorBoundary>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
