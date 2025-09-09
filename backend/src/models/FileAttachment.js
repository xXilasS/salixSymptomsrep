const mongoose = require('mongoose');

/**
 * COMPREHENSIVE FILE ATTACHMENT SCHEMA
 * 
 * Enterprise-grade file management with security, versioning, and compliance.
 * Supports all file types with proper metadata and access control.
 * 
 * Based on 40 years of document management experience.
 */

// Schema for file metadata
const FileMetadataSchema = new mongoose.Schema({
  // Technical metadata
  dimensions: {
    width: Number,
    height: Number
  },
  duration: Number, // For video/audio files
  pages: Number, // For PDF files
  encoding: String,
  colorSpace: String,
  compression: String,
  
  // EXIF data for images
  exif: {
    camera: String,
    lens: String,
    iso: Number,
    aperture: String,
    shutterSpeed: String,
    focalLength: Number,
    flash: Boolean,
    gps: {
      latitude: Number,
      longitude: Number,
      altitude: Number
    }
  },
  
  // Document metadata
  author: String,
  title: String,
  subject: String,
  keywords: [String],
  creator: String,
  producer: String,
  
  // Custom metadata
  custom: mongoose.Schema.Types.Mixed
}, { _id: false });

// Schema for file security
const FileSecuritySchema = new mongoose.Schema({
  // Access control
  accessLevel: {
    type: String,
    enum: ['public', 'internal', 'confidential', 'restricted'],
    default: 'internal'
  },
  
  // Encryption
  encrypted: {
    type: Boolean,
    default: false
  },
  encryptionAlgorithm: String,
  keyId: String,
  
  // Digital signature
  signed: {
    type: Boolean,
    default: false
  },
  signature: String,
  signatureAlgorithm: String,
  
  // Virus scanning
  virusScanned: {
    type: Boolean,
    default: false
  },
  virusScanDate: Date,
  virusScanResult: {
    type: String,
    enum: ['clean', 'infected', 'suspicious', 'error'],
    default: 'clean'
  },
  virusScanEngine: String,
  
  // Content filtering
  contentFiltered: {
    type: Boolean,
    default: false
  },
  contentFlags: [String], // e.g., ['pii', 'sensitive', 'confidential']
  
  // Quarantine
  quarantined: {
    type: Boolean,
    default: false
  },
  quarantineReason: String,
  quarantineDate: Date
}, { _id: false });

// Schema for file processing
const FileProcessingSchema = new mongoose.Schema({
  // Thumbnail generation
  thumbnailGenerated: {
    type: Boolean,
    default: false
  },
  thumbnailPath: String,
  thumbnailSize: String,
  
  // Text extraction
  textExtracted: {
    type: Boolean,
    default: false
  },
  extractedText: String,
  ocrPerformed: {
    type: Boolean,
    default: false
  },
  ocrConfidence: Number,
  
  // Preview generation
  previewGenerated: {
    type: Boolean,
    default: false
  },
  previewPath: String,
  previewFormat: String,
  
  // Compression
  compressed: {
    type: Boolean,
    default: false
  },
  originalSize: Number,
  compressionRatio: Number,
  
  // Processing status
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  processingError: String,
  processedAt: Date
}, { _id: false });

// Main File Attachment Schema
const FileAttachmentSchema = new mongoose.Schema({
  // File identification
  fileId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  
  // File properties
  mimeType: {
    type: String,
    required: true,
    index: true
  },
  fileExtension: {
    type: String,
    required: true,
    index: true
  },
  size: {
    type: Number,
    required: true,
    index: true
  },
  
  // Storage information
  storagePath: {
    type: String,
    required: true
  },
  storageProvider: {
    type: String,
    enum: ['local', 's3', 'azure', 'gcp', 'ftp'],
    default: 'local'
  },
  bucket: String,
  region: String,
  
  // File hashes for integrity
  md5Hash: String,
  sha256Hash: String,
  
  // File metadata
  metadata: FileMetadataSchema,
  
  // Security and compliance
  security: FileSecuritySchema,
  
  // Processing information
  processing: FileProcessingSchema,
  
  // Relationships
  attachedTo: {
    resourceType: {
      type: String,
      enum: ['sop_submission', 'sop_template', 'user', 'location', 'audit_log', 'report'],
      required: true,
      index: true
    },
    resourceId: {
      type: String,
      required: true,
      index: true
    }
  },
  
  // Versioning
  version: {
    type: Number,
    default: 1
  },
  parentFile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FileAttachment'
  },
  versions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FileAttachment'
  }],
  
  // Upload information
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadDate: {
    type: Date,
    default: Date.now,
    required: true
  },
  uploadSource: {
    type: String,
    enum: ['web', 'mobile', 'api', 'import', 'system'],
    default: 'web'
  },
  uploadSession: String,
  
  // Access tracking
  downloadCount: {
    type: Number,
    default: 0
  },
  lastAccessed: Date,
  accessHistory: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    action: {
      type: String,
      enum: ['view', 'download', 'edit', 'delete'],
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    ipAddress: String,
    userAgent: String
  }],
  
  // Status and lifecycle
  status: {
    type: String,
    enum: ['uploading', 'processing', 'active', 'archived', 'deleted'],
    default: 'uploading',
    index: true
  },
  
  // Compliance and retention
  retentionPeriod: {
    type: Number,
    default: 2555 // 7 years in days
  },
  retentionDate: Date,
  complianceFlags: [String],
  usdaRelevant: {
    type: Boolean,
    default: false,
    index: true
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  
  // Location context
  location: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location'
  },
  
  // Tags and categorization
  tags: [String],
  category: {
    type: String,
    enum: ['document', 'image', 'video', 'audio', 'archive', 'data', 'other'],
    default: 'document',
    index: true
  },
  
  // Sharing and permissions
  shared: {
    type: Boolean,
    default: false
  },
  shareToken: String,
  shareExpiry: Date,
  permissions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role'
    },
    permissions: [String] // ['read', 'write', 'delete', 'share']
  }],
  
  // Backup and archival
  backedUp: {
    type: Boolean,
    default: false
  },
  backupDate: Date,
  backupLocation: String,
  archived: {
    type: Boolean,
    default: false
  },
  archiveDate: Date,
  
  // Additional metadata
  description: String,
  notes: String,
  customFields: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Indexes for performance
FileAttachmentSchema.index({ 'attachedTo.resourceType': 1, 'attachedTo.resourceId': 1 });
FileAttachmentSchema.index({ uploadedBy: 1, uploadDate: -1 });
FileAttachmentSchema.index({ uploadDate: -1 });
FileAttachmentSchema.index({ tenant: 1, status: 1 });
FileAttachmentSchema.index({ mimeType: 1, category: 1 });
FileAttachmentSchema.index({ size: 1 });
FileAttachmentSchema.index({ tags: 1 });
FileAttachmentSchema.index({ retentionDate: 1 });

// Pre-save middleware
FileAttachmentSchema.pre('save', function(next) {
  // Set retention date if not set
  if (!this.retentionDate && this.retentionPeriod) {
    this.retentionDate = new Date(Date.now() + (this.retentionPeriod * 24 * 60 * 60 * 1000));
  }
  
  // Generate file ID if not set
  if (!this.fileId) {
    this.fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  // Set category based on MIME type
  if (!this.category || this.category === 'other') {
    if (this.mimeType.startsWith('image/')) {
      this.category = 'image';
    } else if (this.mimeType.startsWith('video/')) {
      this.category = 'video';
    } else if (this.mimeType.startsWith('audio/')) {
      this.category = 'audio';
    } else if (this.mimeType.includes('pdf') || this.mimeType.includes('document')) {
      this.category = 'document';
    } else if (this.mimeType.includes('zip') || this.mimeType.includes('archive')) {
      this.category = 'archive';
    }
  }
  
  next();
});

// Methods
FileAttachmentSchema.methods.trackAccess = function(userId, action, ipAddress, userAgent) {
  this.accessHistory.push({
    user: userId,
    action,
    timestamp: new Date(),
    ipAddress,
    userAgent
  });
  
  if (action === 'download') {
    this.downloadCount += 1;
  }
  
  this.lastAccessed = new Date();
  
  // Limit access history to last 100 entries
  if (this.accessHistory.length > 100) {
    this.accessHistory = this.accessHistory.slice(-100);
  }
  
  return this.save();
};

FileAttachmentSchema.methods.createVersion = async function(newFileData) {
  // Create new version
  const newVersion = new this.constructor({
    ...newFileData,
    parentFile: this._id,
    version: this.version + 1,
    attachedTo: this.attachedTo,
    tenant: this.tenant
  });
  
  await newVersion.save();
  
  // Update parent's versions array
  this.versions.push(newVersion._id);
  await this.save();
  
  return newVersion;
};

FileAttachmentSchema.methods.generateShareToken = function(expiryHours = 24) {
  const crypto = require('crypto');
  this.shareToken = crypto.randomBytes(32).toString('hex');
  this.shareExpiry = new Date(Date.now() + (expiryHours * 60 * 60 * 1000));
  this.shared = true;
  return this.save();
};

FileAttachmentSchema.methods.revokeShare = function() {
  this.shared = false;
  this.shareToken = undefined;
  this.shareExpiry = undefined;
  return this.save();
};

// Static methods
FileAttachmentSchema.statics.findByResource = function(resourceType, resourceId) {
  return this.find({
    'attachedTo.resourceType': resourceType,
    'attachedTo.resourceId': resourceId,
    status: { $ne: 'deleted' }
  }).sort({ uploadDate: -1 });
};

FileAttachmentSchema.statics.getStorageStats = function(tenantId) {
  return this.aggregate([
    { $match: { tenant: mongoose.Types.ObjectId(tenantId), status: { $ne: 'deleted' } } },
    {
      $group: {
        _id: '$category',
        totalSize: { $sum: '$size' },
        count: { $sum: 1 },
        avgSize: { $avg: '$size' }
      }
    },
    { $sort: { totalSize: -1 } }
  ]);
};

FileAttachmentSchema.statics.findExpiredFiles = function() {
  return this.find({
    retentionDate: { $lt: new Date() },
    status: { $ne: 'deleted' }
  });
};

module.exports = mongoose.model('FileAttachment', FileAttachmentSchema);