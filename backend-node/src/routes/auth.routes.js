const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const controller = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', asyncHandler(controller.register));
router.post('/login', asyncHandler(controller.login));
router.get('/me', authenticate, asyncHandler(controller.me));
router.post('/onboarded', authenticate, asyncHandler(controller.markOnboarded));
router.post('/change-password', authenticate, asyncHandler(controller.changePassword));

module.exports = router;
