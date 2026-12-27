const mongoose = require('mongoose');

/**
 * A message in a group chat.
 *
 * kind 'text'   - written by a member
 * kind 'system' - written by AjoSave (someone joined, paid, collected)
 *
 * Who has read what lives in ChatState, not here, so a busy group does not
 * grow a read list on every message.
 */
const MessageSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  kind: { type: String, enum: ['text', 'system'], default: 'text' },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  senderName: { type: String, default: 'AjoSave' },
  text: { type: String, trim: true, maxlength: 2000, default: '' },

  // For system messages: member_joined, group_started, contribution, payout...
  event: { type: String },

  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },

  reactions: [{
    _id: false,
    emoji: { type: String, required: true },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],

  // Made by the app, so a retry after a dropped connection is not sent twice
  clientId: { type: String },

  editedAt: { type: Date },
  deletedAt: { type: Date }
}, { timestamps: true });

MessageSchema.index({ group: 1, createdAt: -1 });
MessageSchema.index({ group: 1, updatedAt: 1 });
MessageSchema.index(
  { group: 1, sender: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } }
);

module.exports = mongoose.model('Message', MessageSchema);
