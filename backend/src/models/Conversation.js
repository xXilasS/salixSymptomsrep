const mongoose = require('mongoose');

/**
 * Conversation Model for Private Messaging System
 * Supports both direct (1-on-1) and group conversations
 */
const ConversationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['direct', 'group', 'sop-discussion'],
    required: true,
    default: 'direct'
  },
  name: {
    type: String,
    trim: true,
    maxlength: [100, 'Conversation name cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    lastReadAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['member', 'admin'],
      default: 'member'
    }
  }],
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  avatar: {
    type: String // URL to conversation avatar (for groups)
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // For SOP-related discussions
  sopContext: {
    sopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SOPSubmission'
    },
    sopTitle: String,
    documentNumber: String
  },
  // Privacy settings
  settings: {
    allowInvites: {
      type: Boolean,
      default: true
    },
    allowFileSharing: {
      type: Boolean,
      default: true
    },
    retentionDays: {
      type: Number,
      default: 365 // Keep messages for 1 year
    }
  }
}, {
  timestamps: true
});

// Indexes for performance
ConversationSchema.index({ participants: 1 });
ConversationSchema.index({ lastActivity: -1 });
ConversationSchema.index({ type: 1 });
ConversationSchema.index({ 'sopContext.sopId': 1 });
ConversationSchema.index({ name: 1 });

// Virtual for unread count (calculated per user)
ConversationSchema.virtual('unreadCount').get(() => {
  // This will be calculated in the API based on user's lastReadAt
  return 0;
});

// Method to add participant
ConversationSchema.methods.addParticipant = function(userId, role = 'member') {
  const existingParticipant = this.participants.find(p => p.user.toString() === userId.toString());
  if (!existingParticipant) {
    this.participants.push({
      user: userId,
      role,
      joinedAt: new Date(),
      lastReadAt: new Date()
    });
  }
  return this;
};

// Method to remove participant
ConversationSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(p => p.user.toString() !== userId.toString());
  return this;
};

// Method to check if user is participant
ConversationSchema.methods.isParticipant = function(userId) {
  return this.participants.some(p => p.user.toString() === userId.toString());
};

// Method to check if user is admin
ConversationSchema.methods.isAdmin = function(userId) {
  return this.admins.some(adminId => adminId.toString() === userId.toString());
};

// Static method to find conversations for a user
ConversationSchema.statics.findForUser = function(userId) {
  return this.find({
    'participants.user': userId,
    isActive: true
  })
    .populate('participants.user', 'name email role')
    .populate('lastMessage')
    .sort({ lastActivity: -1 });
};

// Static method to find direct conversation between two users
ConversationSchema.statics.findDirectConversation = function(userId1, userId2) {
  return this.findOne({
    type: 'direct',
    'participants.user': { $all: [userId1, userId2] },
    isActive: true
  });
};

// Pre-save middleware to set conversation name for direct messages
ConversationSchema.pre('save', function(next) {
  if (this.type === 'direct' && !this.name && this.participants.length === 2) {
    // For direct messages, name is not needed as it's derived from participants
    this.name = undefined;
  }

  // Update lastActivity when conversation is modified
  this.lastActivity = new Date();

  next();
});

module.exports = mongoose.model('Conversation', ConversationSchema);
