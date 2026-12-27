const crypto = require('crypto');
const Notification = require('../models/Notification');
const PushToken = require('../models/PushToken');
const User = require('../models/Users');
const { countUnreadChats } = require('../services/chatService');
const { sendDueReminders } = require('../services/reminderService');
const { asyncErrorHandler, ValidationError, NotFoundError, AuthenticationError } = require('../middlewares/errorHandler');

const { CATEGORIES } = Notification;
const PREFERENCE_KEYS = ['push', 'payments', 'groups', 'reminders', 'chat'];

const ok = (res, data = {}, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data, timestamp: new Date().toISOString() });

const toJSON = (n) => ({
  id: String(n._id),
  category: n.category,
  type: n.type,
  title: n.title,
  body: n.body,
  data: n.data || {},
  read: !!n.readAt,
  createdAt: n.createdAt
});

const readPreferences = (user) => {
  const saved = user.preferences?.notifications || {};
  return Object.fromEntries(PREFERENCE_KEYS.map((key) => [key, saved[key] !== false]));
};

/** GET /api/notifications?limit=20&before=<createdAt>&category=payments&unread=true */
const listNotifications = asyncErrorHandler(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const query = { user: req.user._id };

  if (req.query.category) {
    if (!CATEGORIES.includes(req.query.category)) throw new ValidationError('Unknown category');
    query.category = req.query.category;
  }
  if (req.query.unread === 'true') query.readAt = null;
  if (req.query.before) {
    const before = new Date(req.query.before);
    if (Number.isNaN(before.getTime())) throw new ValidationError('"before" must be a date');
    query.createdAt = { $lt: before };
  }

  const [rows, unread] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).limit(limit + 1),
    Notification.countDocuments({ user: req.user._id, readAt: null })
  ]);
  const page = rows.slice(0, limit);

  ok(res, {
    notifications: page.map(toJSON),
    unread,
    nextBefore: rows.length > limit ? page[page.length - 1].createdAt : null
  });
});

/** GET /api/notifications/summary - one cheap call for both badges in the app */
const getSummary = asyncErrorHandler(async (req, res) => {
  const [unreadNotifications, unreadChats] = await Promise.all([
    Notification.countDocuments({ user: req.user._id, readAt: null }),
    countUnreadChats(req.user._id)
  ]);
  ok(res, { unreadNotifications, unreadChats });
});

/** PATCH /api/notifications/:id/read */
const markRead = asyncErrorHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, user: req.user._id });
  if (!notification) throw new NotFoundError('Notification not found');
  if (!notification.readAt) {
    notification.readAt = new Date();
    await notification.save();
  }
  ok(res, { notification: toJSON(notification) });
});

/** POST /api/notifications/read-all */
const markAllRead = asyncErrorHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  ok(res, { unread: 0 }, 'All notifications marked as read');
});

/** DELETE /api/notifications/:id */
const deleteNotification = asyncErrorHandler(async (req, res) => {
  const { deletedCount } = await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new NotFoundError('Notification not found');
  ok(res, {}, 'Notification deleted');
});

/** GET /api/notifications/preferences */
const getPreferences = asyncErrorHandler(async (req, res) => {
  ok(res, { preferences: readPreferences(req.user) });
});

/** PUT /api/notifications/preferences  { push?, payments?, groups?, reminders?, chat? } */
const updatePreferences = asyncErrorHandler(async (req, res) => {
  const changes = {};
  for (const key of PREFERENCE_KEYS) {
    if (req.body?.[key] === undefined) continue;
    if (typeof req.body[key] !== 'boolean') throw new ValidationError(`"${key}" must be true or false`);
    changes[`preferences.notifications.${key}`] = req.body[key];
  }
  if (!Object.keys(changes).length) throw new ValidationError('Nothing to update');

  await User.updateOne({ _id: req.user._id }, { $set: changes });
  const user = await User.findById(req.user._id);
  ok(res, { preferences: readPreferences(user) }, 'Notification settings saved');
});

/** POST /api/notifications/devices  { token, platform, deviceName } */
const registerDevice = asyncErrorHandler(async (req, res) => {
  const { token, platform, deviceName } = req.body || {};
  if (!/^Expo(nent)?PushToken\[.+\]$/.test(String(token || ''))) {
    throw new ValidationError('A valid Expo push token is required');
  }
  await PushToken.updateOne(
    { token },
    {
      $set: {
        user: req.user._id,
        platform: ['ios', 'android', 'web'].includes(platform) ? platform : 'android',
        deviceName: String(deviceName || '').slice(0, 100)
      }
    },
    { upsert: true }
  );
  ok(res, {}, 'This phone will get notifications', 201);
});

/** DELETE /api/notifications/devices  { token } - called on sign out */
const unregisterDevice = asyncErrorHandler(async (req, res) => {
  const token = String(req.body?.token || '');
  if (!token) throw new ValidationError('token is required');
  await PushToken.deleteOne({ token, user: req.user._id });
  ok(res, {}, 'This phone will no longer get notifications');
});

/** GET /api/notifications/cron/reminders - called daily by Vercel Cron, guarded by CRON_SECRET */
const runReminders = asyncErrorHandler(async (req, res) => {
  const secret = process.env.CRON_SECRET || '';
  const given = Buffer.from(String(req.headers.authorization || ''));
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    throw new AuthenticationError('Not allowed');
  }
  ok(res, await sendDueReminders());
});

module.exports = {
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
};
