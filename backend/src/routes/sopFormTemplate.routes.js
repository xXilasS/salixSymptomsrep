const express = require('express');
const multer = require('multer');
const path = require('path');
const {
  getFormTemplates,
  getFormTemplate,
  uploadFormTemplate,
  convertToSOPTemplate,
  deleteFormTemplate
} = require('../controllers/sopFormTemplate.controller');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/forms'));
  },
  filename: (req, file, cb) => {
    // Create a unique filename
    const uniqueSuffix = `${Date.now()  }-${  Math.round(Math.random() * 1E9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname  }-${  uniqueSuffix  }${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only HTML files
    if (file.mimetype === 'text/html') {
      cb(null, true);
    } else {
      cb(new Error('Only HTML files are allowed'), false);
    }
  }
});



// Routes for admins only
router.use(authorize('admin'));

// Get all form templates
router.get('/', getFormTemplates);

// Get single form template
router.get('/:id', getFormTemplate);

// Upload new form template
router.post('/upload', upload.single('htmlFile'), uploadFormTemplate);

// Convert form template to SOP template
router.post('/:id/convert', convertToSOPTemplate);

// Delete form template
router.delete('/:id', deleteFormTemplate);

module.exports = router;
