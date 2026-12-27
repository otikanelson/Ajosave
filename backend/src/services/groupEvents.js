const Message = require('../models/Messages');
const { notify } = require('./notificationService');

/**
 * What happens around a group event: a line in the group chat and a
 * notification to the right people. Controllers call one function each.
 * Nothing here throws, so a failed message can't undo a payment.
 */

const naira = (amount) => `₦${Number(amount || 0).toLocaleString('en-NG')}`;
const everyone = (group) => group.members.map((m) => String(m._id || m));
const others = (group, userId) => everyone(group).filter((id) => id !== String(userId));
const nameOf = (group, userId) =>
  group.membersList.find((m) => String(m.userId?._id || m.userId) === String(userId))?.name || 'A member';

const say = async (group, event, text) => {
  try {
    await Message.create({ group: group._id, kind: 'system', event, text });
  } catch (error) {
    console.error('⚠️ Could not post to the group chat:', error.message);
  }
};

const groupData = (group, extra = {}) => ({ screen: 'group', groupId: String(group._id), ...extra });

const onGroupCreated = (group) =>
  say(group, 'group_created', `${nameOf(group, group.admin)} created this group`);

const onMemberJoined = async (group, userId) => {
  const name = nameOf(group, userId);
  const spots = group.maxMembers - group.members.length;
  await say(group, 'member_joined', `${name} joined`);
  await notify({
    userIds: others(group, userId),
    category: 'groups',
    type: 'member_joined',
    title: `${name} joined ${group.name}`,
    body: spots > 0 ? `${spots} ${spots === 1 ? 'place' : 'places'} left.` : 'Every place is filled.',
    data: groupData(group)
  });
};

const onStatusChanged = async (group, previous) => {
  if (group.status === previous) return;
  const copy = {
    active: [`${group.name} has started`, `Everyone puts in ${naira(group.contributionAmount)}.`, 'The group has started'],
    completed: [`${group.name} is complete`, 'Every member has had a turn.', 'The group is complete'],
    cancelled: [`${group.name} was cancelled`, 'The group admin cancelled it.', 'The group was cancelled']
  }[group.status];
  if (!copy) return;
  await say(group, `group_${group.status}`, copy[2]);
  await notify({
    userIds: others(group, group.admin),
    category: 'groups',
    type: `group_${group.status}`,
    title: copy[0],
    body: copy[1],
    data: groupData(group)
  });
};

const onContribution = async (group, userId, transaction) => {
  const name = nameOf(group, userId);
  const amount = naira(transaction.amount);
  await say(group, 'contribution', `${name} paid ${amount}`);
  await Promise.all([
    notify({
      userIds: [userId],
      category: 'payments',
      type: 'contribution_sent',
      title: `${amount} paid to ${group.name}`,
      body: 'Your contribution is recorded and your group can see it.',
      data: groupData(group, { transactionId: String(transaction._id) })
    }),
    notify({
      userIds: others(group, userId),
      category: 'groups',
      type: 'contribution_received',
      title: `${name} paid ${amount}`,
      body: `${group.name} now has ${naira(group.totalPool)} in the pot.`,
      data: groupData(group)
    })
  ]);
};

const onPayout = async (group, recipientId, transaction, { toBank = false } = {}) => {
  const name = nameOf(group, recipientId);
  const amount = naira(transaction.amount);
  const next = group.membersList.find((m) => m.status === 'current');
  await say(group, 'payout', `${name} collected ${amount}`);

  const jobs = [
    notify({
      userIds: [recipientId],
      category: 'payments',
      type: 'payout_received',
      title: `You collected ${amount}`,
      body: toBank ? `Your ${group.name} payout is on its way to your bank.` : `Your ${group.name} payout is in your wallet.`,
      data: { screen: 'transaction', transactionId: String(transaction._id), groupId: String(group._id) }
    }),
    notify({
      userIds: others(group, recipientId).filter((id) => id !== String(next?.userId)),
      category: 'groups',
      type: 'payout_made',
      title: `${name} collected ${amount}`,
      body: next ? `${next.name} is next in ${group.name}.` : `${group.name} is complete.`,
      data: groupData(group)
    })
  ];
  if (next) {
    jobs.push(notify({
      userIds: [next.userId],
      category: 'groups',
      type: 'your_turn_next',
      title: "You're next to collect",
      body: `${name} just collected. The next ${group.name} payout is yours.`,
      data: groupData(group)
    }));
  }
  await Promise.all(jobs);
};

module.exports = { onGroupCreated, onMemberJoined, onStatusChanged, onContribution, onPayout, naira };
