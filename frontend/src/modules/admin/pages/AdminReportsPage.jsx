import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Typography, Paper, Button, TextField, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Alert, CircularProgress,
  Select, MenuItem, FormControl, FormHelperText,
  Stack, Chip,
} from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { saveAs } from 'file-saver';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import * as adminApi from '../../../api/adminApi';

const REPORT_TYPES = [
  { value: 'orders', label: 'Orders', icon: '🛒' },
  { value: 'products', label: 'Products', icon: '📦' },
  { value: 'customers', label: 'Customers', icon: '👥' },
  { value: 'coupons', label: 'Coupons', icon: '🎟️' },
  { value: 'inventory', label: 'Inventory', icon: '📊' },
];

const FORMATS = [
  { value: 'csv', label: 'CSV' },
  { value: 'json', label: 'JSON' },
];

export default function AdminReportsPage() {
  const qc = useQueryClient();
  const [reportType, setReportType] = useState('orders');
  const [format, setFormat] = useState('csv');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const generateMut = useMutation({
    mutationFn: adminApi.generateReportApi,
    // The API returns the saved report's metadata; the file itself is fetched
    // from /reports/:id/download.
    onSuccess: (res) => {
      const report = res.data?.data;
      qc.invalidateQueries({ queryKey: ['admin', 'reports'] });
      if (report?.id) {
        toast.success(`Report generated: ${report.rowCount} rows`);
        handleDownload(report.id, report.fileUrl || `${report.type}_report.${report.format}`, report.format);
      } else {
        toast.success('Report generated');
      }
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to generate report'),
  });

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['admin', 'reports'],
    // Response shape: { data: [...reports], pagination }
    queryFn: () => adminApi.getReportsApi({ limit: 20 }).then((r) => r.data?.data?.data ?? []),
  });

  const handleGenerate = () => {
    const payload = {
      type: reportType,
      format,
      filters: {
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
      },
    };
    generateMut.mutate(payload);
  };

  function handleDownload(id, filename, format) {
    const mimeType = format === 'json' ? 'application/json' : 'text/csv';
    adminApi.downloadReportApi(id).then((res) => {
      const blob = new Blob([res.data], { type: mimeType });
      saveAs(blob, filename);
      toast.success(`Downloaded ${filename}`);
    }).catch(() => toast.error('Download failed'));
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Reports & Exports</Typography>
        <Chip label="Requires analytics:view" size="small" color="info" />
      </Box>

      {/* Generate Report Card */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Generate New Report</Typography>
        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
          <FormControl fullWidth sx={{ minWidth: 200 }}>
            <Typography sx={{ mb: 1, fontWeight: 600, fontSize: '0.85rem', color: '#5b6270' }}>
              Report Type
            </Typography>
            <Select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              sx={{ mb: 1 }}
            >
              {REPORT_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>{t.icon} {t.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth sx={{ minWidth: 160 }}>
            <Typography sx={{ mb: 1, fontWeight: 600, fontSize: '0.85rem', color: '#5b6270' }}>
              Format
            </Typography>
            <Select value={format} onChange={(e) => setFormat(e.target.value)} sx={{ mb: 1 }}>
              {FORMATS.map((f) => (
                <MenuItem key={f.value} value={f.value}>{f.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="From Date"
              value={startDate ? dayjs(startDate) : null}
              onChange={(newValue) => setStartDate(newValue ? newValue.format('YYYY-MM-DD') : '')}
              sx={{ minWidth: 180 }}
              slotProps={{
                textField: { sx: { mb: 1 } },
              }}
            />
          </LocalizationProvider>

          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="To Date"
              value={endDate ? dayjs(endDate) : null}
              onChange={(newValue) => setEndDate(newValue ? newValue.format('YYYY-MM-DD') : '')}
              sx={{ minWidth: 180 }}
              slotProps={{
                textField: { sx: { mb: 1 } },
              }}
            />
          </LocalizationProvider>

          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={generateMut.isPending}
            sx={{ alignSelf: 'flex-end' }}
          >
            {generateMut.isPending ? 'Generating...' : 'Generate & Download'}
          </Button>
        </Stack>
      </Paper>

      {/* Reports History */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Report History</Typography>
        {reports.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4, color: '#5b6270' }}>
            No reports generated yet.
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Type</TableCell>
                  <TableCell>Format</TableCell>
                  <TableCell>Rows</TableCell>
                  <TableCell>Generated By</TableCell>
                  <TableCell>Generated At</TableCell>
                  <TableCell>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.map((r) => (
                  <TableRow key={r._id} hover>
                    <TableCell>
                      <Chip size="small" label={r.type} color="default" />
                    </TableCell>
                    <TableCell>{r.format.toUpperCase()}</TableCell>
                    <TableCell>{r.rowCount}</TableCell>
                    <TableCell>{r.generatedBy?.firstName || 'Unknown'} {r.generatedBy?.lastName || ''}</TableCell>
                    <TableCell>{new Date(r.createdAt).toLocaleString()}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleDownload(r._id, r.fileUrl || 'report', r.format)}
                      >
                        Download
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Alert severity="info" sx={{ mt: 3 }}>
        Reports are generated as CSV (Excel-compatible) or JSON. Date filters apply to order, coupon,
        and inventory reports. All reports are logged for audit and can be re-downloaded from history.
      </Alert>
    </Box>
  );
}
