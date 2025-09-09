const { Conversation, Message, User } = require('../models');
const { logger } = require('../utils/logger');

/**
 * @desc    Get all conversations for the authenticated user
 * @route   GET /api/conversations
 * @access  Private
 */
const getConversations = async(req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await Conversation.findForUser(userId)
      .populate('lastMessage', 'content type createdAt sender')
      .populate('lastMessage.sender', 'name');

    // Calculate unread count for each conversation
    const conversationsWithUnread = await Promise.all(
      conversations.map(async(conv) => {
        const participant = conv.participants.find(p => p.user._id.toString() === userId);
        const lastReadAt = participant ? participant.lastReadAt : new Date(0);

        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          createdAt: { $gt: lastReadAt },
          sender: { $ne: userId },
          isDeleted: false
        });

        return {
          ...conv.toObject(),
          unreadCount
        };
      })
    );

    res.json({
      success: true,
      data: conversationsWithUnread,
      count: conversationsWithUnread.length
    });
  } catch (error) {
    logger.error('Error fetching conversations:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations',
      error: error.message
    });
  }
};

/**
 * @desc    Get a specific conversation
 * @route   GET /api/conversations/:id
 * @access  Private
 */
const getConversation = async(req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(id)
      .populate('participants.user', 'name email role')
      .populate('admins', 'name email role');

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    // Check if user is a participant
    if (!conversation.isParticipant(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this conversation'
      });
    }

    res.json({
      success: true,
      data: conversation
    });
  } catch (error) {
    logger.error('Error fetching conversation:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversation',
      error: error.message
    });
  }
};

/**
 * @desc    Create a new conversation
 * @route   POST /api/conversations
 * @access  Private
 */
const createConversation = async(req, res) => {
  try {
    const { type, name, description, participants, sopContext } = req.body;
    const userId = req.user.id;

    // Validate participants
    if (!participants || participants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one participant is required'
      });
    }

    // For direct conversations, check if one already exists
    if (type === 'direct' && participants.length === 1) {
      const existingConversation = await Conversation.findDirectConversation(userId, participants[0]);
      if (existingConversation) {
        return res.json({
          success: true,
          data: existingConversation,
          message: 'Existing conversation found'
        });
      }
    }

    // Verify all participants exist
    const participantUsers = await User.find({ _id: { $in: participants } });
    if (participantUsers.length !== participants.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more participants not found'
      });
    }

    // Create conversation
    const conversationData = {
      type,
      name,
      description,
      participants: [
        { user: userId, role: 'admin' },
        ...participants.map(p => ({ user: p, role: 'member' }))
      ],
      admins: [userId],
      sopContext
    };

    const conversation = await Conversation.create(conversationData);
    await conversation.populate('participants.user', 'name email role');

    res.status(201).json({
      success: true,
      data: conversation,
      message: 'Conversation created successfully'
    });
  } catch (error) {
    logger.error('Error creating conversation:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to create conversation',
      error: error.message
    });
  }
};

/**
 * @desc    Add participant to conversation
 * @route   POST /api/conversations/:id/participants
 * @access  Private
 */
const addParticipant = async(req, res) => {
  try {
    const { id } = req.params;
    const { userId: newParticipantId } = req.body;
    const currentUserId = req.user.id;

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    // Check if current user is admin or participant
    if (!conversation.isAdmin(currentUserId) && !conversation.isParticipant(currentUserId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user is already a participant
    if (conversation.isParticipant(newParticipantId)) {
      return res.status(400).json({
        success: false,
        message: 'User is already a participant'
      });
    }

    // Add participant
    conversation.addParticipant(newParticipantId);
    await conversation.save();

    res.json({
      success: true,
      message: 'Participant added successfully'
    });
  } catch (error) {
    logger.error('Error adding participant:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to add participant',
      error: error.message
    });
  }
};

/**
 * @desc    Mark conversation as read
 * @route   POST /api/conversations/:id/read
 * @access  Private
 */
const markAsRead = async(req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    // Check if user is a participant
    if (!conversation.isParticipant(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Update user's lastReadAt
    const participant = conversation.participants.find(p => p.user.toString() === userId);
    if (participant) {
      participant.lastReadAt = new Date();
      await conversation.save();
    }

    res.json({
      success: true,
      message: 'Conversation marked as read'
    });
  } catch (error) {
    logger.error('Error marking conversation as read:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to mark conversation as read',
      error: error.message
    });
  }
};

/**
 * @desc    Get team members for creating conversations
 * @route   GET /api/conversations/team-members
 * @access  Private
 */
const getTeamMembers = async(req, res) => {
  try {
    const currentUserId = req.user.id;

    // Get all users except current user
    const teamMembers = await User.find({
      _id: { $ne: currentUserId }
    }).select('name email role createdAt');

    // Add mock status (in real app, this would come from presence system)
    const membersWithStatus = teamMembers.map(member => ({
      ...member.toObject(),
      status: 'offline', // Mock status
      lastSeen: member.createdAt,
      department: member.role === 'admin' ? 'Administration' :
        member.role === 'qa' ? 'Quality Assurance' : 'USDA Inspection'
    }));

    res.json({
      success: true,
      data: membersWithStatus,
      count: membersWithStatus.length
    });
  } catch (error) {
    logger.error('Error fetching team members:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch team members',
      error: error.message
    });
  }
};

module.exports = {
  getConversations,
  getConversation,
  createConversation,
  addParticipant,
  markAsRead,
  getTeamMembers
};
