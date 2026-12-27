const express = require('express');
const {
  listNotifications,
  getSummary,
  markRead,
  markAllRead,
  deleteNotification,
  getPreferences,
  updatePreferences,
  registerDevice,
  unregisterDevice,
  runReminders
} = require('../controllers/notificationController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

// Not a user route: checks CRON_SECRET itself
router.get('/cron/reminders', runReminders);

router.use(protect);

router.get('/', listNotifications);
router.get('/summary', getSummary);
router.get('/preferences', getPreferences);
router.put('/preferences', updatePreferences);
router.post('/devices', registerDevice);
router.delete('/devices', unregisterDevice);
router.post('/read-all', markAllRead);
router.patch('/:id/read', markRead);
router.delete('/:id', deleteNotification);

module.exports = router;
