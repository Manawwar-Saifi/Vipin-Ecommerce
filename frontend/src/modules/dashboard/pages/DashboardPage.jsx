import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Box, Paper, Typography, Select, MenuItem, Divider,
} from '@mui/material';
import {
  ChevronRight as ArrowIcon,
  LocalShipping as FulfillIcon,
  Payment as PaymentIcon,
  ReportProblem as ChargebackIcon,
} from '@mui/icons-material';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from 'recharts';
import * as adminApi from '../../../api/adminApi';
import useAuthStore from '../../../store/authStore';

// ── Compact Summary Card (Shopify style) ────────────────────────────
function MetricCard({ label, value, chart }) {
  return (
    <Paper sx={{ p: 2.5, flex: 1, minWidth: 0 }}>
      <Typography sx={{ fontSize: '0.75rem', color: '#5b6270', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 500, mb: 1 }}>
        {label}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Typography sx={{ fontSize: '1.5rem', fontWeight: 600, lineHeight: 1 }}>
          {value}
        </Typography>
        {chart && (
          <Box sx={{ width: 80, height: 36 }}>
            <ResponsiveContainer>
              <AreaChart data={chart}>
                <Area type="monotone" dataKey="revenue" stroke="#2fd08a" fill="#2fd08a" strokeWidth={1.5} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Box>
    </Paper>
  );
}

// ── Action Row (Shopify style clickable row) ────────────────────────
function ActionRow({ icon: Icon, text, to }) {
  return (
    <Box
      component={Link}
      to={to}
      sx={{
        display: 'flex', alignItems: 'center', gap: 1.5,
        px: 2.5, py: 1.5, textDecoration: 'none', color: 'text.primary',
        borderBottom: '1px solid #e5e7eb',
        '&:hover': { bgcolor: '#f7f8fa' },
        '&:last-child': { borderBottom: 'none' },
      }}
    >
      <Icon sx={{ fontSize: 20, color: '#6b7280' }} />
      <Typography sx={{ flex: 1, fontSize: '0.8125rem' }}>{text}</Typography>
      <ArrowIcon sx={{ fontSize: 18, color: '#5b6270' }} />
    </Box>
  );
}

// ── Sidebar Breakdown Row ───────────────────────────────────────────
function BreakdownRow({ label, value, sub }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', py: 0.6 }}>
      <Box>
        <Typography sx={{ fontSize: '0.8125rem', color: '#0a0a0f' }}>{label}</Typography>
        {sub && <Typography sx={{ fontSize: '0.6875rem', color: '#6b7280' }}>{sub}</Typography>}
      </Box>
      <Typography sx={{ fontSize: '0.8125rem', fontWeight: 500 }}>{value}</Typography>
    </Box>
  );
}

// ── Main Dashboard ──────────────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuthStore();
  const [period, setPeriod] = useState('daily');

  const { data: overview } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => adminApi.getOverviewApi().then((r) => r.data.data),
  });

  const { data: salesData = [] } = useQuery({
    queryKey: ['admin', 'sales', period],
    queryFn: () => adminApi.getSalesApi({ period }).then((r) => r.data.data),
  });

  const { data: orderStatus = [] } = useQuery({
    queryKey: ['admin', 'orderStatus'],
    queryFn: () => adminApi.getOrderStatusApi().then((r) => r.data.data),
  });

  const { data: topProducts = [] } = useQuery({
    queryKey: ['admin', 'topProducts'],
    queryFn: () => adminApi.getTopProductsApi({ limit: 5 }).then((r) => r.data.data),
  });

  const fmt = (n) => n != null ? `₹${Number(n).toLocaleString('en-IN')}` : '₹0';
  const pendingOrders = orderStatus.find((s) => s._id === 'pending')?.count || 0;
  const processingOrders = orderStatus.find((s) => s._id === 'processing')?.count || 0;
  const totalOrderCount = overview?.totalOrders || 0;

  // Get hour for greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <Box>
      {/* Greeting */}
      <Typography sx={{ fontSize: '1rem', fontWeight: 400, color: '#0a0a0f', mb: 0.5 }}>
        {greeting}, {user?.firstName}.
      </Typography>
      <Typography sx={{ fontSize: '0.8125rem', color: '#5b6270', mb: 3 }}>
        Here's what's happening with your store today.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2.5, flexDirection: { xs: 'column', lg: 'row' } }}>
        {/* ── Left Column (Main Content) ─────────────────────── */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* Summary Cards Row */}
          <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
            <MetricCard label="Total Sales" value={fmt(overview?.totalRevenue)} chart={salesData.slice(-7)} />
            <MetricCard label="Total Orders" value={totalOrderCount} />
            <MetricCard label="Avg Order" value={fmt(overview?.avgOrderValue)} />
          </Box>

          {/* Action Items */}
          <Paper sx={{ mb: 2.5 }}>
            <ActionRow icon={FulfillIcon} text={`${pendingOrders + processingOrders} order${pendingOrders + processingOrders !== 1 ? 's' : ''} to fulfill`} to="/admin/orders" />
            <ActionRow icon={PaymentIcon} text={`${totalOrderCount} total payment${totalOrderCount !== 1 ? 's' : ''} received`} to="/admin/orders" />
            <ActionRow icon={ChargebackIcon} text={`${overview?.totalProducts || 0} product${overview?.totalProducts !== 1 ? 's' : ''} in catalog`} to="/admin/products" />
          </Paper>

          {/* Revenue Chart */}
          <Paper sx={{ p: 2.5, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography sx={{ fontSize: '0.875rem', fontWeight: 600 }}>Sales over time</Typography>
              <Select
                size="small" value={period}
                onChange={(e) => setPeriod(e.target.value)}
                sx={{ fontSize: '0.75rem', '& .MuiSelect-select': { py: 0.5, px: 1.5 } }}
              >
                <MenuItem value="daily" sx={{ fontSize: '0.8125rem' }}>Daily</MenuItem>
                <MenuItem value="weekly" sx={{ fontSize: '0.8125rem' }}>Weekly</MenuItem>
                <MenuItem value="monthly" sx={{ fontSize: '0.8125rem' }}>Monthly</MenuItem>
              </Select>
            </Box>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={salesData} barSize={salesData.length > 20 ? 8 : 16}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
                  formatter={(v) => [fmt(v), 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#f2f4f8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>

          {/* Top Products */}
          <Paper sx={{ p: 2.5 }}>
            <Typography sx={{ fontSize: '0.875rem', fontWeight: 600, mb: 2 }}>Top products</Typography>
            {topProducts.length === 0 ? (
              <Typography sx={{ fontSize: '0.8125rem', color: '#6b7280', py: 3, textAlign: 'center' }}>
                No sales data yet
              </Typography>
            ) : (
              topProducts.map((p, i) => (
                <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.2, borderBottom: i < topProducts.length - 1 ? '1px solid #e5e7eb' : 'none' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography sx={{ fontSize: '0.75rem', color: '#6b7280', width: 16, textAlign: 'center' }}>{i + 1}</Typography>
                    <Box>
                      <Typography sx={{ fontSize: '0.8125rem', fontWeight: 500 }}>{p.name || 'Unknown'}</Typography>
                      <Typography sx={{ fontSize: '0.6875rem', color: '#6b7280' }}>{p.totalSold} units sold</Typography>
                    </Box>
                  </Box>
                  <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600 }}>{fmt(p.totalRevenue)}</Typography>
                </Box>
              ))
            )}
          </Paper>
        </Box>

        {/* ── Right Sidebar ──────────────────────────────────── */}
        <Box sx={{ width: { xs: '100%', lg: 280 }, flexShrink: 0 }}>
          <Paper sx={{ p: 2.5, mb: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5b6270' }}>
                Total Sales
              </Typography>
              <Typography sx={{ fontSize: '0.6875rem', color: '#6b7280' }}>Today</Typography>
            </Box>
            <Typography sx={{ fontSize: '1.5rem', fontWeight: 600, mb: 0.5 }}>
              {fmt(overview?.totalRevenue)}
            </Typography>
            <Typography sx={{ fontSize: '0.75rem', color: '#6b7280', mb: 2 }}>
              {totalOrderCount} order{totalOrderCount !== 1 ? 's' : ''}
            </Typography>

            {/* Mini bar chart */}
            <Box sx={{ mb: 2 }}>
              <ResponsiveContainer width="100%" height={80}>
                <BarChart data={salesData.slice(-14)} barSize={8}>
                  <Bar dataKey="revenue" fill="#2fd08a" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Sales Breakdown */}
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5b6270', mb: 1.5 }}>
              Total Sales Breakdown
            </Typography>
            <BreakdownRow label="Orders" value={fmt(overview?.totalRevenue)} />
            <BreakdownRow label="Returns" value="₹0" />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.6, borderTop: '1px solid #e5e7eb', mt: 1, pt: 1 }}>
              <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600 }}>Total sales</Typography>
              <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600 }}>{fmt(overview?.totalRevenue)}</Typography>
            </Box>
          </Paper>

          {/* Order Status */}
          <Paper sx={{ p: 2.5 }}>
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#5b6270', mb: 1.5 }}>
              Order Status
            </Typography>
            {orderStatus.length === 0 ? (
              <Typography sx={{ fontSize: '0.8125rem', color: '#6b7280' }}>No orders yet</Typography>
            ) : (
              orderStatus.map((s) => (
                <BreakdownRow
                  key={s._id}
                  label={s._id?.charAt(0).toUpperCase() + s._id?.slice(1).replace('_', ' ')}
                  value={s.count}
                  sub={`${s.count} order${s.count !== 1 ? 's' : ''}`}
                />
              ))
            )}
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
