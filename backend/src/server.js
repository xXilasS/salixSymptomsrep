const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

// Create Express app
const app = express();

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? process.env.FRONTEND_URL : 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

const { protect } = require('./middleware/auth');

// Routes
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Salix SOP (SSOP) - Advanced SOP Documentation System API' });
});

// Health check endpoint for Railway
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Salix SOP (SSOP) - Advanced SOP Documentation System API',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: 'connected',
    memory: process.memoryUsage()
  });
});

// Public routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/tenants', require('./routes/tenant.routes'));

app.use('/api/users', protect, require('./routes/user.routes'));
app.use('/api/tenants', require('./routes/tenant.routes'));
app.use('/api/dashboard', protect, require('./routes/dashboard.routes'));
app.use('/api/sop-templates', protect, require('./routes/sopTemplate.routes'));
app.use('/api/sop-submissions', protect, require('./routes/sopSubmission.routes'));
app.use('/api/sop-form-templates', protect, require('./routes/sopFormTemplate.routes'));
app.use('/api/sop-form-imports', protect, require('./routes/sopFormImport.routes'));
app.use('/api/notifications', protect, require('./routes/notification.routes'));
app.use('/api/analytics', protect, require('./routes/analytics.routes'));
app.use('/api/conversations', protect, require('./routes/conversation.routes'));
app.use('/api/messages', protect, require('./routes/message.routes'));
app.use('/api/ai-analytics', protect, require('./routes/aiAnalytics.routes'));

// Enterprise administration routes
app.use('/api/form-fields', protect, require('./routes/formFieldDefinition.routes'));
app.use('/api/system-config', protect, require('./routes/systemConfiguration.routes'));
app.use('/api/locations', protect, require('./routes/location.routes'));
app.use('/api/reports', protect, require('./routes/reports.routes'));
app.use('/api/search', protect, require('./routes/search.routes'));
app.use('/api/pdf', protect, require('./routes/pdf.routes'));
app.use('/api/digital-signature', protect, require('./routes/digitalSignature.routes'));

// Import error handler
const { errorHandler } = require('./utils/errorHandler');

// Error handling middleware
app.use(errorHandler);

// TODO: Integrate with a centralized logging service (e.g., ELK stack, Splunk, Datadog)

// Export app for testing
module.exports = app;

// Start server only if this file is run directly
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
