const express = require('express');
const {
  requireMember,
  getChats,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  toggleReaction,
  readChat,
  muteChat
} = require('../controllers/chatController');
const { protect, userRateLimit } = require('../middlewares/authMiddleware');

const router = express.Router();
router.use(protect);

router.get('/', getChats);

router.use('/:groupId', requireMember);
router.get('/:groupId/messages', getMessages);
router.post('/:groupId/messages', userRateLimit(60, 60 * 1000), sendMessage);
router.patch('/:groupId/messages/:messageId', editMessage);
router.delete('/:groupId/messages/:messageId', deleteMessage);
router.post('/:groupId/messages/:messageId/reactions', userRateLimit(120, 60 * 1000), toggleReaction);
router.post('/:groupId/read', readChat);
router.put('/:groupId/mute', muteChat);

module.exports = router;
