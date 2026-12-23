// NexORA — Newsletter Routes
const express = require('express');
const router = express.Router();
const { subscribe, unsubscribe, listSubscribers } = require('../controllers/newsletterController');
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/', authLimiter, subscribe);
router.post('/unsubscribe', authLimiter, unsubscribe);
router.get('/', protect, adminOnly, listSubscribers);

module.exports = router;
