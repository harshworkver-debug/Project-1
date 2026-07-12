const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireAdmin } = require('../middleware/auth');
const controller = require('../controllers/company.controller');

const router = express.Router();

router.get('/unlinked-entries', authenticate, requireAdmin, asyncHandler(controller.unlinkedEntries));

module.exports = router;
