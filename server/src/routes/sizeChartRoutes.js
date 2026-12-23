// NexORA — Size Chart Routes
const express = require('express');
const router = express.Router();
const {
  getSizeCharts,
  createSizeChart,
  updateSizeChart,
  deleteSizeChart,
} = require('../controllers/sizeChartController');
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');

router.get('/', getSizeCharts);
router.post('/', protect, adminOnly, createSizeChart);
router.put('/:id', protect, adminOnly, updateSizeChart);
router.delete('/:id', protect, adminOnly, deleteSizeChart);

module.exports = router;
