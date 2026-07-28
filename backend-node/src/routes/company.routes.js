const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireAdmin } = require('../middleware/auth');
const controller = require('../controllers/company.controller');

const router = express.Router();

router.get('/', authenticate, requireAdmin, asyncHandler(controller.listCompanies));
router.post('/', authenticate, requireAdmin, asyncHandler(controller.onboardCompany));
router.get('/:id', authenticate, requireAdmin, asyncHandler(controller.getCompany));

module.exports = router;
