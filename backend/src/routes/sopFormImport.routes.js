const express = require('express');
const {
  getFormImports,
  getFormImport,
  retryFormImport,
  deleteFormImport
} = require('../controllers/sopFormImport.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();



// Routes for admins only
router.use(authorize('admin'));

// Get all form imports
router.get('/', getFormImports);

// Get single form import
router.get('/:id', getFormImport);

// Retry a failed import
router.post('/:id/retry', retryFormImport);

// Delete form import
router.delete('/:id', deleteFormImport);

module.exports = router;
