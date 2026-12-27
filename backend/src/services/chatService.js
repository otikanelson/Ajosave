const Group = require('../models/Groups');
const Message = require('../models/Messages');
const ChatState = require('../models/ChatState');

const id = (value) => String(value?._id || value || '');

/** A message as the apps see it. A deleted message keeps its place but loses its text. */
const toMessage = (message, viewerId, replies = new Map()) => {
  const parent = message.replyTo ? replies.get(id(message.replyTo)) : null;
  return {
    id: id(message),
    groupId: id(message.group),
    kind: message.kind,
    event: message.event || null,
    text: message.deletedAt ? '' : message.text,
    sender: message.kind === 'text' ? { id: id(message.sender), name: message.senderName } : null,
    mine: message.kind === 'text' && id(message.sender) === id(viewerId),
    clientId: message.clientId || null,
    replyTo: parent
      ? { id: id(parent), name: parent.senderName, text: parent.deletedAt ? 'Message deleted' : parent.text.slice(0, 140) }
      : null,
    reactions: message.deletedAt
      ? []
      : message.reactions
        .filter((r) => r.users.length)
        .map((r) => ({ emoji: r.emoji, count: r.users.length, mine: r.users.some((u) => id(u) === id(viewerId)) })),
    edited: !!message.editedAt,
    deleted: !!message.deletedAt,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt
  };
};

const toMessages = async (messages, viewerId) => {
  const parentIds = messages.map((m) => m.replyTo).filter(Boolean);
  const parents = parentIds.length ? await Message.find({ _id: { $in: parentIds } }) : [];
  const replies = new Map(parents.map((p) => [id(p), p]));
  return messages.map((m) => toMessage(m, viewerId, replies));
};

const joinedAt = (group, userId) =>
  group.membersList.find((m) => id(m.userId) === id(userId))?.joinDate || group.createdAt;

const countUnread = (group, userId, state) =>
  Message.countDocuments({
    group: group._id,
    kind: 'text',
    deletedAt: null,
    sender: { $ne: userId },
    createdAt: { $gt: state?.lastReadAt || joinedAt(group, userId) }
  });

const statesFor = async (userId, groups) => {
  const states = await ChatState.find({ user: userId, group: { $in: groups.map((g) => g._id) } });
  return new Map(states.map((s) => [id(s.group), s]));
};

/** Every group chat a person is in, newest activity first. */
const listChats = async (userId) => {
  const groups = await Group.find({ members: userId });
  const states = await statesFor(userId, groups);

  const chats = await Promise.all(
    groups.map(async (group) => {
      const state = states.get(id(group));
      const [last, unread] = await Promise.all([
        Message.findOne({ group: group._id }).sort({ createdAt: -1 }),
        countUnread(group, userId, state)
      ]);
      return {
        groupId: id(group),
        name: group.name,
        status: group.status,
        memberCount: group.members.length,
        memberNames: group.membersList.slice(0, 4).map((m) => m.name),
        muted: !!state?.muted,
        unread,
        lastMessage: last ? toMessage(last, userId) : null,
        lastActivityAt: last?.createdAt || group.createdAt
      };
    })
  );
  return chats.sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
};

/** Unread messages across all chats, leaving out muted ones. */
const countUnreadChats = async (userId) => {
  const groups = await Group.find({ members: userId });
  const states = await statesFor(userId, groups);
  const counts = await Promise.all(
    groups
      .filter((group) => !states.get(id(group))?.muted)
      .map((group) => countUnread(group, userId, states.get(id(group))))
  );
  return counts.reduce((sum, n) => sum + n, 0);
};

/** Move the "read up to here" mark forward. It never goes back. */
const markRead = async (userId, groupId, at = new Date()) => {
  await ChatState.updateOne({ user: userId, group: groupId }, { $max: { lastReadAt: at } }, { upsert: true });
};

module.exports = { listChats, countUnreadChats, markRead, toMessages, id };
