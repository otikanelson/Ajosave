const axios = require('axios');
const Notification = require('../models/Notification');
const PushToken = require('../models/PushToken');
const User = require('../models/Users');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_BATCH = 100;

const wants = (user, category) => {
  if (category === 'security') return true;
  return user.preferences?.notifications?.[category] !== false;
};

const wantsPush = (user, category) =>
  category === 'security' || (user.preferences?.notifications?.push !== false && wants(user, category));

/** Send to every phone the given people are signed in on. */
const sendPush = async (userIds, { title, body, data, category }) => {
  if (!userIds.length) return;
  const devices = await PushToken.find({ user: { $in: userIds } });
  if (!devices.length) return;

  for (let i = 0; i < devices.length; i += EXPO_BATCH) {
    const batch = devices.slice(i, i + EXPO_BATCH);
    const response = await axios.post(
      EXPO_PUSH_URL,
      batch.map((device) => ({
        to: device.token,
        title,
        body,
        data: { ...data, category },
        sound: 'default',
        priority: 'high',
        channelId: category
      })),
      {
        timeout: 6000,
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.EXPO_ACCESS_TOKEN && { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` })
        }
      }
    );

    // Forget phones that uninstalled the app
    const tickets = Array.isArray(response.data?.data) ? response.data.data : [];
    const dead = tickets
      .map((ticket, index) => (ticket?.details?.error === 'DeviceNotRegistered' ? batch[index].token : null))
      .filter(Boolean);
    if (dead.length) await PushToken.deleteMany({ token: { $in: dead } });
  }
};

/**
 * Tell people something happened: saves it to their inbox and pushes it to their phones.
 *
 * It never throws. A payment must not fail because a notification did.
 * Await it anyway: on Vercel, work left running after the response is cut off.
 *
 * @param {Object} options
 * @param {Array}   options.userIds
 * @param {string}  options.category  payments | groups | reminders | security | chat
 * @param {string}  options.type      what happened, e.g. 'payout_sent'
 * @param {string}  options.title
 * @param {string} [options.body]
 * @param {Object} [options.data]     { screen, groupId, transactionId } - where a tap goes
 * @param {string} [options.dedupeKey] same key + same person = only once
 * @param {boolean}[options.inbox]    false = push only (chat messages)
 */
const notify = async ({ userIds, category, type, title, body = '', data = {}, dedupeKey, inbox = true }) => {
  try {
    const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
    if (!ids.length) return;

    const users = await User.find({ _id: { $in: ids } }).select('preferences.notifications');
    let recipients = users.filter((user) => wants(user, category));

    if (inbox) {
      const created = await Promise.all(
        recipients.map(async (user) => {
          try {
            await Notification.create({
              user: user._id, category, type, title, body, data,
              ...(dedupeKey && { dedupeKey })
            });
            return user;
          } catch (error) {
            if (error.code === 11000) return null; // already told them
            throw error;
          }
        })
      );
      recipients = created.filter(Boolean);
    }

    const pushTo = recipients.filter((user) => wantsPush(user, category)).map((user) => user._id);
    await sendPush(pushTo, { title, body, data: { ...data, type }, category });
  } catch (error) {
    console.error(`⚠️ Notification "${type}" failed:`, error.message);
  }
};

module.exports = { notify, sendPush };
