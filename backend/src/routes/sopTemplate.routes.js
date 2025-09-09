const express = require('express');
const {
  getTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate
} = require('../controllers/sopTemplate.controller');
const { protect, authorize } = require('../middleware/auth');
const { auditRequest } = require('../middleware/auditMiddleware');
const SOPTemplate = require('../models/SOPTemplate');
const { sopTemplateValidationRules } = require('../middleware/validation');

const router = express.Router();

// Resource finder function for audit middleware
router.use((req, res, next) => {
  req.findResourceById = async(id) => {
    return SOPTemplate.findById(id);
  };
  next();
});


// Temporarily disabled audit middleware for debugging
// router.use(auditRequest('sop_template'));

// Public routes (protected but not role-restricted)
router.get('/', getTemplates);
router.get('/:id', getTemplate);

// Admin-only routes
router.post('/', authorize('admin'), sopTemplateValidationRules.create, createTemplate);
router.put('/:id', authorize('admin'), sopTemplateValidationRules.update, updateTemplate);
router.delete('/:id', authorize('admin'), deleteTemplate);

module.exports = router;
