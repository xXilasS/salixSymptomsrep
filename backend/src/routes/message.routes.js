const express = require('express');
const {
  editMessage,
  deleteMessage,
  addReaction,
  removeReaction,
  markAsRead
} = require('../controllers/message.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();



// Message-specific routes
router.route('/:id')
  .put(editMessage)
  .delete(deleteMessage);

router.post('/:id/reactions', addReaction);
router.delete('/:id/reactions', removeReaction);
router.post('/:id/read', markAsRead);

module.exports = router;
