const User = require('./User');
const SOPTemplate = require('./SOPTemplate');
const SOPSubmission = require('./SOPSubmission');
const SOPFormTemplate = require('./SOPFormTemplate');
const SOPFormImport = require('./SOPFormImport');
const Conversation = require('./Conversation');
const Message = require('./Message');
const Location = require('./Location');
const Tenant = require('./Tenant');
const Notification = require('./Notification');
const EmailTemplate = require('./EmailTemplate');

// New comprehensive schemas for enterprise-grade functionality
const FormFieldDefinition = require('./FormFieldDefinition');
const SystemConfiguration = require('./SystemConfiguration');
const UserSettings = require('./UserSettings');
const AuditLog = require('./AuditLog');
const ComplianceRule = require('./ComplianceRule');
const FileAttachment = require('./FileAttachment');
const DashboardMetrics = require('./DashboardMetrics');

// Import symptom screening models
const SymptomGuide = require('./SymptomGuide');
const ScreeningSession = require('./ScreeningSession');
const ScreeningResult = require('./ScreeningResult');

module.exports = {
  User,
  SOPTemplate,
  SOPSubmission,
  SOPFormTemplate,
  SOPFormImport,
  Conversation,
  Message,
  Location,
  Tenant,
  Notification,
  EmailTemplate,

  // New comprehensive models for enterprise functionality
  FormFieldDefinition,
  SystemConfiguration,
  UserSettings,
  AuditLog,
  ComplianceRule,
  FileAttachment,
  DashboardMetrics,

  // Symptom screening models
  SymptomGuide,
  ScreeningSession,
  ScreeningResult
};
