const Group = require('../models/Groups');
const Message = require('../models/Messages');
const ChatState = require('../models/ChatState');
const { listChats, markRead, toMessages, id } = require('../services/chatService');
const { notify } = require('../services/notificationService');
const {
  asyncErrorHandler,
  ValidationError,
  NotFoundError,
  AuthorizationError
} = require('../middlewares/errorHandler');

const MAX_LENGTH = 2000;
const EDIT_WINDOW_MS = 15 * 60 * 1000;
const REACTIONS = ['👍', '❤️', '😂', '🎉', '🙏', '😮'];

const ok = (res, data = {}, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data, timestamp: new Date().toISOString() });

const parseDate = (value, name) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new ValidationError(`"${name}" must be a date`);
  return date;
};

const cleanText = (value) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new ValidationError('Write a message first');
  if (text.length > MAX_LENGTH) throw new ValidationError(`Messages can be up to ${MAX_LENGTH} characters`);
  return text;
};

/** Loads req.group and stops anyone who is not in it. */
const requireMember = asyncErrorHandler(async (req, res, next) => {
  const group = await Group.findById(req.params.groupId);
  if (!group) throw new NotFoundError('Group not found');
  if (!group.members.some((m) => id(m) === id(req.user))) {
    throw new AuthorizationError('You are not a member of this group');
  }
  req.group = group;
  next();
});

const findMessage = async (req) => {
  const message = await Message.findOne({ _id: req.params.messageId, group: req.group._id });
  if (!message || message.kind !== 'text' || message.deletedAt) throw new NotFoundError('Message not found');
  return message;
};

/** GET /api/chats */
const getChats = asyncErrorHandler(async (req, res) => {
  ok(res, { chats: await listChats(req.user._id) });
});

/**
 * GET /api/chats/:groupId/messages
 *   ?limit=30             the latest messages
 *   ?before=<createdAt>   older ones, for scrolling up
 *   ?since=<cursor>       everything new, edited, deleted or reacted to since then
 *
 * Messages come oldest first. Send the returned cursor back as "since" to stay up to date.
 */
const getMessages = asyncErrorHandler(async (req, res) => {
  const { group } = req;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 30, 1), 100);
  let rows;
  let hasMore = false;

  if (req.query.since) {
    rows = await Message.find({ group: group._id, updatedAt: { $gte: parseDate(req.query.since, 'since') } })
      .sort({ updatedAt: 1 })
      .limit(200);
  } else {
    const query = { group: group._id };
    if (req.query.before) query.createdAt = { $lt: parseDate(req.query.before, 'before') };
    rows = await Message.find(query).sort({ createdAt: -1 }).limit(limit + 1);
    hasMore = rows.length > limit;
    rows = rows.slice(0, limit).reverse();
  }

  const newest = rows.reduce((max, m) => Math.max(max, new Date(m.updatedAt).getTime()), 0);
  const states = await ChatState.find({ group: group._id });
  const mine = states.find((s) => id(s.user) === id(req.user));

  ok(res, {
    messages: await toMessages(rows, req.user._id),
    hasMore,
    cursor: newest ? new Date(newest).toISOString() : req.query.since || new Date(0).toISOString(),
    // How far everyone else has read, for "Seen by"
    reads: states
      .filter((s) => id(s.user) !== id(req.user) && s.lastReadAt)
      .map((s) => ({ userId: id(s.user), lastReadAt: s.lastReadAt })),
    muted: !!mine?.muted
  });
});

/** POST /api/chats/:groupId/messages  { text, clientId?, replyTo? } */
const sendMessage = asyncErrorHandler(async (req, res) => {
  const { group, user } = req;
  const text = cleanText(req.body?.text);
  const clientId = req.body?.clientId ? String(req.body.clientId).slice(0, 64) : undefined;

  if (clientId) {
    const already = await Message.findOne({ group: group._id, sender: user._id, clientId });
    if (already) return ok(res, { message: (await toMessages([already], user._id))[0] });
  }

  let replyTo;
  if (req.body?.replyTo) {
    const parent = await Message.findOne({ _id: String(req.body.replyTo), group: group._id });
    if (!parent) throw new NotFoundError('The message you are replying to is gone');
    replyTo = parent._id;
  }

  const senderName = `${user.firstName} ${user.lastName}`.trim();
  const message = await Message.create({
    group: group._id,
    kind: 'text',
    sender: user._id,
    senderName,
    text,
    ...(clientId && { clientId }),
    ...(replyTo && { replyTo })
  });
  await markRead(user._id, group._id, message.createdAt);

  const muted = await ChatState.find({ group: group._id, muted: true });
  const mutedIds = new Set(muted.map((s) => id(s.user)));
  await notify({
    userIds: group.members.map(id).filter((m) => m !== id(user) && !mutedIds.has(m)),
    category: 'chat',
    type: 'chat_message',
    title: group.name,
    body: `${user.firstName}: ${text.slice(0, 160)}`,
    data: { screen: 'chat', groupId: id(group) },
    inbox: false // chats have their own unread count
  });

  return ok(res, { message: (await toMessages([message], user._id))[0] }, 'Message sent', 201);
});

/** PATCH /api/chats/:groupId/messages/:messageId  { text } - your own, for 15 minutes */
const editMessage = asyncErrorHandler(async (req, res) => {
  const message = await findMessage(req);
  if (id(message.sender) !== id(req.user)) throw new AuthorizationError('You can only edit your own messages');
  if (Date.now() - message.createdAt.getTime() > EDIT_WINDOW_MS) {
    throw new ValidationError('Messages can be edited for 15 minutes after sending');
  }
  message.text = cleanText(req.body?.text);
  message.editedAt = new Date();
  await message.save();
  ok(res, { message: (await toMessages([message], req.user._id))[0] });
});

/** DELETE /api/chats/:groupId/messages/:messageId - your own, or any if you run the group */
const deleteMessage = asyncErrorHandler(async (req, res) => {
  const message = await findMessage(req);
  const allowed = id(message.sender) === id(req.user) || id(req.group.admin) === id(req.user);
  if (!allowed) throw new AuthorizationError('You can only delete your own messages');
  message.text = '';
  message.reactions = [];
  message.deletedAt = new Date();
  await message.save();
  ok(res, { message: (await toMessages([message], req.user._id))[0] });
});

/** POST /api/chats/:groupId/messages/:messageId/reactions  { emoji } - again to remove it */
const toggleReaction = asyncErrorHandler(async (req, res) => {
  const { emoji } = req.body || {};
  if (!REACTIONS.includes(emoji)) throw new ValidationError(`Choose one of ${REACTIONS.join(' ')}`);

  const message = await findMessage(req);
  const reaction = message.reactions.find((r) => r.emoji === emoji);
  if (!reaction) {
    message.reactions.push({ emoji, users: [req.user._id] });
  } else if (reaction.users.some((u) => id(u) === id(req.user))) {
    reaction.users = reaction.users.filter((u) => id(u) !== id(req.user));
    if (!reaction.users.length) message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
  } else {
    reaction.users.push(req.user._id);
  }
  message.markModified('reactions');
  await message.save();
  ok(res, { message: (await toMessages([message], req.user._id))[0] });
});

/** POST /api/chats/:groupId/read */
const readChat = asyncErrorHandler(async (req, res) => {
  await markRead(req.user._id, req.group._id);
  ok(res);
});

/** PUT /api/chats/:groupId/mute  { muted } */
const muteChat = asyncErrorHandler(async (req, res) => {
  const muted = req.body?.muted;
  if (typeof muted !== 'boolean') throw new ValidationError('"muted" must be true or false');
  await ChatState.updateOne(
    { user: req.user._id, group: req.group._id },
    { $set: { muted } },
    { upsert: true }
  );
  ok(res, { muted });
});

module.exports = {
  requireMember,
  getChats,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  toggleReaction,
  readChat,
  muteChat
};
