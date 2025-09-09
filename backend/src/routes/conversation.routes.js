const express = require('express');
const {
  getConversations,
  getConversation,
  createConversation,
  addParticipant,
  markAsRead,
  getTeamMembers
} = require('../controllers/conversation.controller');
const {
  getMessages,
  sendMessage
} = require('../controllers/message.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();



// Conversation routes
router.route('/')
  .get(getConversations)
  .post(createConversation);

router.get('/team-members', getTeamMembers);

router.route('/:id')
  .get(getConversation);

router.post('/:id/participants', addParticipant);
router.post('/:id/read', markAsRead);

// Message routes within conversations
router.route('/:conversationId/messages')
  .get(getMessages)
  .post(sendMessage);

module.exports = router;
