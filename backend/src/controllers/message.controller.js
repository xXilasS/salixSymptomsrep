const { Message, Conversation } = require('../models');
const { logger } = require('../utils/logger');

/**
 * @desc    Get messages for a conversation
 * @route   GET /api/conversations/:conversationId/messages
 * @access  Private
 */
const getMessages = async(req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, before } = req.query;
    const userId = req.user.id;

    // Verify user has access to this conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    if (!conversation.isParticipant(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this conversation'
      });
    }

    // Get messages
    const messages = await Message.findForConversation(
      conversationId,
      parseInt(limit),
      before ? new Date(before) : null
    );

    // Reverse to get chronological order (oldest first)
    messages.reverse();

    res.json({
      success: true,
      data: messages,
      count: messages.length
    });
  } catch (error) {
    logger.error('Error fetching messages:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

/**
 * @desc    Send a message
 * @route   POST /api/conversations/:conversationId/messages
 * @access  Private
 */
const sendMessage = async(req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, type = 'text', replyTo, sopReference } = req.body;
    const userId = req.user.id;

    // Verify user has access to this conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    if (!conversation.isParticipant(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this conversation'
      });
    }

    // Validate content based on type
    if (type === 'text' && (!content || content.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }

    // Create message
    const messageData = {
      conversation: conversationId,
      sender: userId,
      content: content?.trim(),
      type,
      replyTo,
      sopReference,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    };

    const message = await Message.create(messageData);
    await message.populate('sender', 'name email role');

    if (replyTo) {
      await message.populate('replyTo', 'content sender');
    }

    res.status(201).json({
      success: true,
      data: message,
      message: 'Message sent successfully'
    });
  } catch (error) {
    logger.error('Error sending message:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
};

/**
 * @desc    Edit a message
 * @route   PUT /api/messages/:id
 * @access  Private
 */
const editMessage = async(req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    const message = await Message.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the sender
    if (message.sender.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own messages'
      });
    }

    // Check if message is too old to edit (e.g., 15 minutes)
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    if (message.createdAt < fifteenMinutesAgo) {
      return res.status(400).json({
        success: false,
        message: 'Message is too old to edit'
      });
    }

    // Store original content if not already edited
    if (!message.edited) {
      message.originalContent = message.content;
    }

    // Update message
    message.content = content.trim();
    message.edited = true;
    message.editedAt = new Date();
    await message.save();

    await message.populate('sender', 'name email role');

    res.json({
      success: true,
      data: message,
      message: 'Message updated successfully'
    });
  } catch (error) {
    logger.error('Error editing message:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to edit message',
      error: error.message
    });
  }
};

/**
 * @desc    Delete a message
 * @route   DELETE /api/messages/:id
 * @access  Private
 */
const deleteMessage = async(req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const message = await Message.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check if user is the sender or conversation admin
    const conversation = await Conversation.findById(message.conversation);
    const isOwner = message.sender.toString() === userId;
    const isAdmin = conversation && conversation.isAdmin(userId);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own messages or be a conversation admin'
      });
    }

    // Soft delete
    message.isDeleted = true;
    message.deletedAt = new Date();
    message.deletedBy = userId;
    await message.save();

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting message:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
      error: error.message
    });
  }
};

/**
 * @desc    Add reaction to message
 * @route   POST /api/messages/:id/reactions
 * @access  Private
 */
const addReaction = async(req, res) => {
  try {
    const { id } = req.params;
    const { emoji } = req.body;
    const userId = req.user.id;

    const message = await Message.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Verify user has access to this conversation
    const conversation = await Conversation.findById(message.conversation);
    if (!conversation || !conversation.isParticipant(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Add reaction
    message.addReaction(userId, emoji);
    await message.save();

    res.json({
      success: true,
      message: 'Reaction added successfully'
    });
  } catch (error) {
    logger.error('Error adding reaction:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to add reaction',
      error: error.message
    });
  }
};

/**
 * @desc    Remove reaction from message
 * @route   DELETE /api/messages/:id/reactions
 * @access  Private
 */
const removeReaction = async(req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const message = await Message.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Remove reaction
    message.removeReaction(userId);
    await message.save();

    res.json({
      success: true,
      message: 'Reaction removed successfully'
    });
  } catch (error) {
    logger.error('Error removing reaction:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to remove reaction',
      error: error.message
    });
  }
};

/**
 * @desc    Mark message as read
 * @route   POST /api/messages/:id/read
 * @access  Private
 */
const markAsRead = async(req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const message = await Message.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Mark as read
    message.markAsRead(userId);
    await message.save();

    res.json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    logger.error('Error marking message as read:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
      error: error.message
    });
  }
};

module.exports = {
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  addReaction,
  removeReaction,
  markAsRead
};
