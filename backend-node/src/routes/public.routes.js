const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/public.controller');

const router = express.Router();

router.post('/quick-estimate', asyncHandler(controller.quickEstimate));
router.get('/methodology', asyncHandler(controller.methodology));

module.exports = router;
