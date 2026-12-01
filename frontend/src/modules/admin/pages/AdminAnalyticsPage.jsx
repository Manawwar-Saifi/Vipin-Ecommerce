import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box, Paper, Typography, Select, MenuItem, Divider } from '@mui/material';
import {
  TrendingUp as TrendIcon,
  ShoppingBag as OrderIcon,
  AttachMoney as RevenueIcon,
  People as CustomerIcon,
} from '@mui/icons-material';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import * as adminApi from '../../../api/adminApi';

const COLORS = ['#1e88ff', '#0a0a0f', '#4da3ff', '#e01b23', '#9aa3b2', '#0b5fd1'];

function StatCard({ label, value, icon: Icon, change }) {
  return (
    <Paper sx={{ p: 2.5, flex: 1, minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography sx={{ fontSize: '11px', color: '#5b6270', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
          {label}
        </Typography>
        <Icon sx={{ fontSize: 18, color: '#6b7280' }} />
      </Box>
      <Typography sx={{ fontSize: '1.5rem', fontWeight: 600, lineHeight: 1, mb: 0.5 }}>
        {value}
      </Typography>
      {change != null && (
        <Typography sx={{ fontSize: '11px', color: change >= 0 ? '#0b7a4e' : '#c01821' }}>
          {change >= 0 ? '↑' : '↓'} {Math.abs(change)}% vs last period
        </Typography>
      )}
    </Paper>
  );
}

function ChartCard({ title, action, children, height = 280 }) {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography sx={{ fontSize: '14px', fontWeight: 600 }}>{title}</Typography>
        {action}
      </Box>
      <Box sx={{ height }}>
        {children}
      </Box>
    </Paper>
  );
}

const toArray = (v) => (Array.isArray(v) ? v : (v?.data || [])).filter(Boolean);

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState('daily');

  const { data: overview } = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: () => adminApi.getOverviewApi().then((r) => r.data.data),
  });

  const { data: sales = [] } = useQuery({
    queryKey: ['analytics', 'sales', period],
    queryFn: () => adminApi.getSalesApi({ period }).then((r) => toArray(r.data.data)),
  });

  const { data: orderStatus = [] } = useQuery({
    queryKey: ['analytics', 'orderStatus'],
    queryFn: () => adminApi.getOrderStatusApi().then((r) => toArray(r.data.data)),
  });

  const { data: topProducts = [] } = useQuery({
    queryKey: ['analytics', 'topProducts'],
    queryFn: () => adminApi.getTopProductsApi({ limit: 8 }).then((r) => toArray(r.data.data)),
  });

  const { data: topCategories = [] } = useQuery({
    queryKey: ['analytics', 'topCategories'],
    queryFn: () => adminApi.getTopCategoriesApi({ limit: 5 }).then((r) => toArray(r.data.data)),
  });

  const { data: customerGrowth = [] } = useQuery({
    queryKey: ['analytics', 'customers', period],
    queryFn: () => adminApi.getCustomerGrowthApi({ period }).then((r) => toArray(r.data.data)),
  });

  const { data: revenueByPayment = [] } = useQuery({
    queryKey: ['analytics', 'revenueByPayment'],
    queryFn: () => adminApi.getRevenueByPaymentApi().then((r) => toArray(r.data.data)),
  });

  const fmt = (n) => n != null ? `₹${Number(n).toLocaleString('en-IN')}` : '₹0';

  const periodSelect = (
    <Select size="small" value={period} onChange={(e) => setPeriod(e.target.value)}
      sx={{ fontSize: '12px', '& .MuiSelect-select': { py: 0.5, px: 1.5 } }}>
      <MenuItem value="daily" sx={{ fontSize: '13px' }}>Daily</MenuItem>
      <MenuItem value="weekly" sx={{ fontSize: '13px' }}>Weekly</MenuItem>
      <MenuItem value="monthly" sx={{ fontSize: '13px' }}>Monthly</MenuItem>
    </Select>
  );

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 2.5 }}>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>Analytics</Typography>
        <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>
          Track your store's performance and customer behavior
        </Typography>
      </Box>

      {/* Stat Cards */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
        <StatCard label="Total Revenue" value={fmt(overview?.totalRevenue)} icon={RevenueIcon} />
        <StatCard label="Total Orders" value={overview?.totalOrders || 0} icon={OrderIcon} />
        <StatCard label="Avg Order Value" value={fmt(overview?.avgOrderValue)} icon={TrendIcon} />
        <StatCard label="Total Customers" value={overview?.totalCustomers || 0} icon={CustomerIcon} />
      </Box>

      {/* Revenue Chart */}
      <Box sx={{ mb: 2.5 }}>
        <ChartCard title="Revenue over time" action={periodSelect} height={300}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sales}>
              <defs>
                <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f2f4f8" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#f2f4f8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
              <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false}
                tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
              <Tooltip
                contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e5e7eb' }}
                formatter={(v) => [fmt(v), 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#f2f4f8" strokeWidth={2} fill="url(#revGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </Box>

      {/* Two-column row */}
      <Box sx={{ display: 'flex', gap: 2.5, mb: 2.5, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Order Status Pie */}
        <Box sx={{ flex: 1 }}>
          <ChartCard title="Orders by status" height={260}>
            {orderStatus.length === 0 ? (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <Typography sx={{ fontSize: '13px', color: '#6b7280' }}>No data yet</Typography>
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderStatus}
                    dataKey="count"
                    nameKey="_id"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ _id, count }) => `${_id}: ${count}`}
                    labelLine={false}
                    style={{ fontSize: 11 }}
                  >
                    {orderStatus.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </Box>

        {/* Customer Growth Line */}
        <Box sx={{ flex: 1 }}>
          <ChartCard title="New customers" height={260}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={customerGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e5e7eb' }} />
                <Line type="monotone" dataKey="newCustomers" stroke="#2fd08a" strokeWidth={2}
                  dot={{ r: 3, fill: '#0b7a4e' }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </Box>
      </Box>

      {/* Top Products + Top Categories */}
      <Box sx={{ display: 'flex', gap: 2.5, mb: 2.5, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Top Products */}
        <Box sx={{ flex: 1.5 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography sx={{ fontSize: '14px', fontWeight: 600, mb: 2 }}>Top selling products</Typography>
            {topProducts.length === 0 ? (
              <Typography sx={{ fontSize: '13px', color: '#6b7280', textAlign: 'center', py: 4 }}>
                No sales data yet
              </Typography>
            ) : (
              <Box>
                {topProducts.map((p, i) => {
                  const max = topProducts[0]?.totalRevenue || 1;
                  const pct = (p.totalRevenue / max) * 100;
                  return (
                    <Box key={i} sx={{ mb: 1.5, '&:last-child': { mb: 0 } }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          <Typography sx={{ fontSize: '11px', color: '#6b7280', width: 16 }}>{i + 1}</Typography>
                          <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{p.name || 'Unknown'}</Typography>
                          <Typography sx={{ fontSize: '11px', color: '#6b7280' }}>· {p.totalSold} sold</Typography>
                        </Box>
                        <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>{fmt(p.totalRevenue)}</Typography>
                      </Box>
                      <Box sx={{ height: 4, bgcolor: '#f7f8fa', borderRadius: 2, overflow: 'hidden' }}>
                        <Box sx={{ height: '100%', width: `${pct}%`, bgcolor: '#f7f8fa', borderRadius: 2 }} />
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            )}
          </Paper>
        </Box>

        {/* Top Categories */}
        <Box sx={{ flex: 1 }}>
          <ChartCard title="Top categories" height={300}>
            {topCategories.length === 0 ? (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <Typography sx={{ fontSize: '13px', color: '#6b7280' }}>No data yet</Typography>
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCategories} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#7b8493' }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#7b8493' }} width={80} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 11 }} />
                  <Bar dataKey="count" fill="#f2f4f8" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </Box>
      </Box>

      {/* Revenue by Payment Method */}
      <Paper sx={{ p: 2.5 }}>
        <Typography sx={{ fontSize: '14px', fontWeight: 600, mb: 2 }}>Revenue by payment method</Typography>
        {revenueByPayment.length === 0 ? (
          <Typography sx={{ fontSize: '13px', color: '#6b7280', textAlign: 'center', py: 4 }}>
            No payment data yet
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            {revenueByPayment.map((m, i) => (
              <Box key={m._id || i} sx={{ flex: 1, minWidth: 160 }}>
                <Typography sx={{ fontSize: '11px', color: '#5b6270', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, mb: 0.5 }}>
                  {m._id}
                </Typography>
                <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>{fmt(m.revenue)}</Typography>
                <Typography sx={{ fontSize: '11px', color: '#6b7280' }}>{m.orders} order{m.orders !== 1 ? 's' : ''}</Typography>
              </Box>
            ))}
          </Box>
        )}
      </Paper>
    </Box>
  );
}
