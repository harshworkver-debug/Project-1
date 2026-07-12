const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/dashboard.controller');

const router = express.Router();

router.get('/summary', authenticate, asyncHandler(controller.dashboardSummary));

module.exports = router;
