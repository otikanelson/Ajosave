const mongoose = require('mongoose');

// What one person has seen in one group's chat, and whether they muted it.
const ChatStateSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  lastReadAt: { type: Date, default: null },
  muted: { type: Boolean, default: false }
}, { timestamps: true });

ChatStateSchema.index({ user: 1, group: 1 }, { unique: true });
ChatStateSchema.index({ group: 1 });

module.exports = mongoose.model('ChatState', ChatStateSchema);
