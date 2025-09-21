const { validationResult } = require('express-validator');

/**
 * Middleware to handle validation errors consistently across all routes
 * Returns validation errors in a standardized format
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: 'Validation failed',
      errors: errors.array() 
    });
  }
  next();
};

/**
 * Utility function to check validation errors in controllers
 * Returns true if there are errors (and sends response), false if valid
 */
const checkValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ 
      error: 'Validation failed',
      errors: errors.array() 
    });
    return true;
  }
  return false;
};

/**
 * Standard error response utility
 */
const sendErrorResponse = (res, statusCode, message, error = null) => {
  console.error(`Error (${statusCode}): ${message}`, error);
  res.status(statusCode).json({ error: message });
};

/**
 * Standard success response utility
 */
const sendSuccessResponse = (res, data, message = null) => {
  const response = message ? { message, ...data } : data;
  res.json(response);
};

module.exports = {
  handleValidationErrors,
  checkValidationErrors,
  sendErrorResponse,
  sendSuccessResponse
};