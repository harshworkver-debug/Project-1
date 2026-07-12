const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, requireAdmin } = require('../middleware/auth');
const controller = require('../controllers/emissionFactor.controller');

const router = express.Router();

router.get('/', authenticate, asyncHandler(controller.listFactors));
router.post('/', authenticate, requireAdmin, asyncHandler(controller.createFactor));
router.patch('/:id', authenticate, requireAdmin, asyncHandler(controller.updateFactor));
router.delete('/:id', authenticate, requireAdmin, asyncHandler(controller.deleteFactor));

module.exports = router;
