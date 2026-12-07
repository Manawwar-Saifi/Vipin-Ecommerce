import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import ApiError from '../../utils/ApiError.js';
import * as service from './report.service.js';

export const generate = asyncHandler(async (req, res) => {
  const { type, format } = req.body;
  const filters = req.body.filters || {};
  const result = await service.generateReport({ type, format, filters }, req.user._id);

  if (req.query.download === 'true') {
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.setHeader('Content-Type', result.mimeType);
    return res.status(200).send(result.content);
  }

  res.status(200).json(
    ApiResponse.ok(
      {
        id: result.report._id,
        type: result.report.type,
        format: result.report.format,
        rowCount: result.report.rowCount,
        fileUrl: result.report.fileUrl,
        generatedAt: result.report.createdAt,
      },
      'Report generated successfully'
    )
  );
});

export const list = asyncHandler(async (req, res) => {
  const [data, total] = await service.listReports(req.query);
  res.status(200).json(
    ApiResponse.ok(
      { data, pagination: { page: parseInt(req.query.page) || 1, limit: parseInt(req.query.limit) || 20, total } },
      'Reports fetched'
    )
  );
});

export const getOne = asyncHandler(async (req, res) => {
  const report = await service.getReport(req.params.id);
  if (!report) throw ApiError.notFound('Report not found');
  res.status(200).json(ApiResponse.ok(report, 'Report fetched'));
});

export const download = asyncHandler(async (req, res) => {
  const report = await service.getReport(req.params.id);
  if (!report) throw ApiError.notFound('Report not found');

  // Regenerate content on download (or serve stored file in production)
  const { type, format, filters } = report;
  const result = await service.generateReport({ type, format, filters }, report.generatedBy);

  res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
  res.setHeader('Content-Type', result.mimeType);
  res.status(200).send(result.content);
});
