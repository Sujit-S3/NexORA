// NexORA — Size Chart Controller (admin CRUD over the SizeChart model)
const SizeChart = require('../models/SizeChart');
const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

const MEASUREMENT_TYPES = ['clothing', 'bottoms', 'footwear', 'rings', 'belts', 'headwear', 'watches', 'jewelry'];

const sanitizeSizeChartBody = async (input = {}, { partial = false } = {}) => {
  const body = {};
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || !input.name.trim()) {
      throw ApiError.badRequest('Size chart name is required');
    }
    body.name = input.name.trim().slice(0, 150);
  } else if (!partial) {
    throw ApiError.badRequest('Size chart name is required');
  }
  if (input.category !== undefined) {
    const exists = await Category.exists({ _id: input.category });
    if (!exists) {throw ApiError.badRequest('Selected category does not exist');}
    body.category = input.category;
  } else if (!partial) {
    throw ApiError.badRequest('Category is required');
  }
  if (input.brand !== undefined) {body.brand = String(input.brand).trim().slice(0, 100);}
  if (input.measurementType !== undefined) {
    if (!MEASUREMENT_TYPES.includes(input.measurementType)) {
      throw ApiError.badRequest(`Measurement type must be one of: ${MEASUREMENT_TYPES.join(', ')}`);
    }
    body.measurementType = input.measurementType;
  }
  if (input.columns !== undefined) {
    if (!Array.isArray(input.columns) || input.columns.length > 12) {
      throw ApiError.badRequest('Columns must be an array of at most 12 headings');
    }
    body.columns = input.columns.map((c) => String(c).trim().slice(0, 50)).filter(Boolean);
  }
  if (input.rows !== undefined) {
    if (!Array.isArray(input.rows) || input.rows.length > 60) {
      throw ApiError.badRequest('Rows must be an array of at most 60 sizes');
    }
    body.rows = input.rows.map((row) => {
      if (!row || typeof row.label !== 'string' || !row.label.trim()) {
        throw ApiError.badRequest('Each size row needs a label');
      }
      const measurements = {};
      if (row.measurements && typeof row.measurements === 'object') {
        for (const [key, value] of Object.entries(row.measurements).slice(0, 12)) {
          measurements[String(key).slice(0, 50)] = String(value).slice(0, 50);
        }
      }
      return { label: row.label.trim().slice(0, 50), measurements };
    });
  }
  for (const field of ['howToMeasure', 'fitRecommendation', 'modelInfo', 'returnPolicy']) {
    if (input[field] !== undefined) {body[field] = String(input[field]).slice(0, 1000);}
  }
  if (input.isDefault !== undefined) {body.isDefault = Boolean(input.isDefault);}
  return body;
};

// @route   GET /api/size-charts
// @access  Public (size guides are storefront content)
const getSizeCharts = asyncHandler(async (req, res) => {
  const charts = await SizeChart.find()
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .limit(200);
  sendResponse(res, 200, 'Size charts retrieved', charts);
});

// @route   POST /api/size-charts
// @access  Admin
const createSizeChart = asyncHandler(async (req, res) => {
  const body = await sanitizeSizeChartBody(req.body);
  const chart = await SizeChart.create(body);
  await chart.populate('category', 'name slug');
  sendResponse(res, 201, 'Size chart created', chart);
});

// @route   PUT /api/size-charts/:id
// @access  Admin
const updateSizeChart = asyncHandler(async (req, res) => {
  const body = await sanitizeSizeChartBody(req.body, { partial: true });
  const chart = await SizeChart.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  }).populate('category', 'name slug');
  if (!chart) {throw ApiError.notFound('Size chart not found');}
  sendResponse(res, 200, 'Size chart updated', chart);
});

// @route   DELETE /api/size-charts/:id
// @access  Admin
const deleteSizeChart = asyncHandler(async (req, res) => {
  const chart = await SizeChart.findById(req.params.id);
  if (!chart) {throw ApiError.notFound('Size chart not found');}
  const inUse = await Product.countDocuments({ sizeChart: chart._id });
  if (inUse > 0) {
    throw ApiError.badRequest(`Cannot delete: ${inUse} product(s) use this size chart. Reassign them first.`);
  }
  await chart.deleteOne();
  sendResponse(res, 200, 'Size chart deleted');
});

module.exports = { getSizeCharts, createSizeChart, updateSizeChart, deleteSizeChart };
