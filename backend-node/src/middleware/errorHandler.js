const ApiError = require('../utils/ApiError');

function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ detail: err.message });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ detail: err.message });
  }
  if (err.name === 'CastError') {
    return res.status(404).json({ detail: 'Resource not found' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ detail: 'Duplicate resource' });
  }
  console.error(err);
  return res.status(500).json({ detail: 'Internal server error' });
}

module.exports = errorHandler;
