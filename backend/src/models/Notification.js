const mongoose = require('mongoose');

const CATEGORIES = ['payments', 'groups', 'reminders', 'security', 'chat'];

const NotificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, enum: CATEGORIES, required: true },
  // e.g. contribution_received, payout_sent, member_joined, contribution_due
  type: { type: String, required: true },
  title: { type: String, required: true, maxlength: 120 },
  body: { type: String, default: '', maxlength: 500 },
  // Where a tap should go: { screen, groupId, transactionId }
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  readAt: { type: Date, default: null },
  // Stops the same reminder being created twice
  dedupeKey: { type: String }
}, { timestamps: true });

NotificationSchema.index({ user: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, readAt: 1 });
NotificationSchema.index(
  { user: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);
// Clean up after 120 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 120 * 24 * 60 * 60 });

module.exports = mongoose.model('Notification', NotificationSchema);
module.exports.CATEGORIES = CATEGORIES;
