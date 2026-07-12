const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/entry.controller');

const router = express.Router();

router.post('/', authenticate, asyncHandler(controller.createEntry));
router.get('/', authenticate, asyncHandler(controller.listEntries));

module.exports = router;
