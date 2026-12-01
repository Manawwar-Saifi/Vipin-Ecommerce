import ApiError from '../../utils/ApiError.js';
import * as repo from './report.repository.js';
import { toCsv, getColumns } from './csv.service.js';

/**
 * Report service — generates CSV/JSON reports and tracks them.
 */

const FETCHERS = {
  orders: repo.fetchOrdersForExport,
  products: repo.fetchProductsForExport,
  customers: repo.fetchCustomersForExport,
  coupons: repo.fetchCouponsForExport,
  inventory: repo.fetchInventoryForExport,
};

/**
 * Generate a report (CSV or JSON) for the given type and filters.
 * Saves a record to the Report collection for audit history.
 */
export const generateReport = async ({ type, format = 'csv', filters = {} }, userId) => {
  if (!FETCHERS[type]) {
    throw ApiError.badRequest(`Unsupported report type: ${type}`);
  }

  // Fetch data
  const fetchData = FETCHERS[type];
  const data = await fetchData(filters);

  // Generate content
  let content;
  let filename;
  if (format === 'csv') {
    const columns = getColumns(type);
    content = toCsv(data, columns);
    filename = `${type}_report_${new Date().toISOString().slice(0, 10)}.csv`;
  } else {
    content = JSON.stringify(data, null, 2);
    filename = `${type}_report_${new Date().toISOString().slice(0, 10)}.json`;
  }

  // Save report record
  const report = await repo.create({
    type,
    format,
    filters,
    rowCount: data.length,
    fileUrl: filename, // store filename; in production this would be a storage URL
    generatedBy: userId,
  });

  return {
    report,
    content,
    filename,
    mimeType: format === 'csv' ? 'text/csv' : 'application/json',
    rowCount: data.length,
  };
};

export const listReports = (queryParams) => repo.findAll(queryParams);

export const getReport = (id) => repo.findById(id);
