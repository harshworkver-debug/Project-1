const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/preview.controller');

const router = express.Router();

router.post('/', authenticate, asyncHandler(controller.preview));

module.exports = router;
