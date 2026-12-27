const Group = require('../models/Groups');
const { notify } = require('./notificationService');
const { naira } = require('./groupEvents');
const { mayContribute } = require('../utils/contributionRules');

const DAY = 24 * 60 * 60 * 1000;

// Whole days between today and the due date, in Lagos time (UTC+1, no daylight saving)
const lagosDay = (date) => Math.floor((new Date(date).getTime() + 60 * 60 * 1000) / DAY);

const COPY = {
  2: (group) => [`${naira(group.contributionAmount)} due in 2 days`, `Your ${group.name} contribution is coming up.`],
  0: (group) => [`${naira(group.contributionAmount)} is due today`, `Pay your ${group.name} contribution to keep the round on time.`],
  '-1': (group) => ['Your contribution is late', `${naira(group.contributionAmount)} for ${group.name} was due yesterday.`]
};

/** Runs once a day. Reminds people 2 days before, on the day, and a day late. */
const sendDueReminders = async (now = new Date()) => {
  const groups = await Group.find({
    status: 'active',
    nextContribution: { $gte: new Date(now.getTime() - 2 * DAY), $lte: new Date(now.getTime() + 3 * DAY) }
  });

  let sent = 0;
  for (const group of groups) {
    const daysLeft = lagosDay(group.nextContribution) - lagosDay(now);
    const copy = COPY[daysLeft];
    if (!copy) continue;

    const userIds = group.membersList.filter(mayContribute).map((m) => m.userId);
    const [title, body] = copy(group);
    await notify({
      userIds,
      category: 'reminders',
      type: 'contribution_due',
      title,
      body,
      data: { screen: 'pay', groupId: String(group._id) },
      dedupeKey: `due:${group._id}:${lagosDay(group.nextContribution)}:${daysLeft}`
    });
    sent += userIds.length;
  }
  return { groups: groups.length, reminders: sent };
};

/** For a normal server (npm start). On Vercel, vercel.json calls the endpoint instead. */
const startReminderCron = () => {
  require('node-cron').schedule('0 8 * * *', () => {
    sendDueReminders().catch((error) => console.error('❌ Reminders failed:', error.message));
  }, { timezone: 'Africa/Lagos' });
  console.log('⏰ Contribution reminders scheduled (daily, 8am Lagos)');
};

module.exports = { sendDueReminders, startReminderCron };
