const express = require('express');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/emission-factors', require('./emissionFactor.routes'));
router.use('/preview', require('./preview.routes'));
router.use('/entries', require('./entry.routes'));
router.use('/dashboard', require('./dashboard.routes'));
router.use('/companies', require('./company.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/public', require('./public.routes'));

router.get('/', (_req, res) => res.json({ service: 'Carbon Clarity API', status: 'ok' }));

module.exports = router;
