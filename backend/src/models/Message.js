const mongoose = require('mongoose');

/**
 * Message Model for Private Messaging System
 * Supports text, file attachments, and SOP references
 */

// Schema for message attachments
const AttachmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  originalName: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  path: {
    type: String // Server file path
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

// Schema for SOP references in messages
const SOPReferenceSchema = new mongoose.Schema({
  sopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOPSubmission',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  documentNumber: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['form', 'template', 'submission'],
    default: 'submission'
  },
  status: String // Current status of the SOP
}, { _id: true });

// Schema for message reactions
const ReactionSchema = new mongoose.Schema({
  emoji: {
    type: String,
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const MessageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required() {
      return this.type === 'text' || this.type === 'system';
    },
    maxlength: [2000, 'Message content cannot be more than 2000 characters']
  },
  type: {
    type: String,
    enum: ['text', 'file', 'system', 'sop-reference'],
    required: true,
    default: 'text'
  },
  // Message status
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent'
  },
  // Edit tracking
  edited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date
  },
  originalContent: {
    type: String // Store original content when edited
  },
  // Reply functionality
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  // Attachments for file messages
  attachments: [AttachmentSchema],
  // SOP reference for sop-reference messages
  sopReference: SOPReferenceSchema,
  // Message reactions
  reactions: [ReactionSchema],
  // Read receipts
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Delivery tracking
  deliveredTo: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    deliveredAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Message metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    platform: String
  },
  // Soft delete
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes for performance
MessageSchema.index({ conversation: 1, createdAt: -1 });
MessageSchema.index({ sender: 1 });
MessageSchema.index({ type: 1 });
MessageSchema.index({ 'sopReference.sopId': 1 });
MessageSchema.index({ replyTo: 1 });
MessageSchema.index({ isDeleted: 1 });

// Virtual for formatted timestamp
MessageSchema.virtual('formattedTimestamp').get(function() {
  return this.createdAt.toISOString();
});

// Method to mark message as read by user
MessageSchema.methods.markAsRead = function(userId) {
  const existingRead = this.readBy.find(r => r.user.toString() === userId.toString());
  if (!existingRead) {
    this.readBy.push({
      user: userId,
      readAt: new Date()
    });
  }
  return this;
};

// Method to add reaction
MessageSchema.methods.addReaction = function(userId, emoji) {
  // Remove existing reaction from this user
  this.reactions = this.reactions.filter(r => r.user.toString() !== userId.toString());

  // Add new reaction
  this.reactions.push({
    user: userId,
    emoji,
    addedAt: new Date()
  });

  return this;
};

// Method to remove reaction
MessageSchema.methods.removeReaction = function(userId) {
  this.reactions = this.reactions.filter(r => r.user.toString() !== userId.toString());
  return this;
};

// Static method to find messages for conversation
MessageSchema.statics.findForConversation = function(conversationId, limit = 50, before = null) {
  const query = {
    conversation: conversationId,
    isDeleted: false
  };

  if (before) {
    query.createdAt = { $lt: before };
  }

  return this.find(query)
    .populate('sender', 'name email role')
    .populate('replyTo', 'content sender')
    .populate('reactions.user', 'name')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Pre-save middleware
MessageSchema.pre('save', async function(next) {
  // Update conversation's lastMessage and lastActivity
  if (this.isNew) {
    await mongoose.model('Conversation').findByIdAndUpdate(
      this.conversation,
      {
        lastMessage: this._id,
        lastActivity: new Date()
      }
    );
  }

  next();
});

module.exports = mongoose.model('Message', MessageSchema);
