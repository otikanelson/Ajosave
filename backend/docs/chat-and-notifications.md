# Chat and notifications API

All paths need `Authorization: Bearer <token>` or the website's session cookie. Every answer has the usual shape: `{ success, message, data }`. The website can use the same endpoints.

## Notifications

| Method and path | What it does |
| --- | --- |
| `GET /api/notifications?limit=25&before=<createdAt>&category=payments&unread=true` | The inbox, newest first. Pass `nextBefore` back as `before` for the next page. |
| `GET /api/notifications/summary` | `{ unreadNotifications, unreadChats }` for badges |
| `PATCH /api/notifications/:id/read` | Mark one as read |
| `POST /api/notifications/read-all` | Mark all as read |
| `DELETE /api/notifications/:id` | Delete one |
| `GET /api/notifications/preferences` | `{ push, payments, groups, reminders, chat }` |
| `PUT /api/notifications/preferences` | Send only what changes, for example `{ "chat": false }` |
| `POST /api/notifications/devices` | `{ token, platform, deviceName }` registers a phone for push |
| `DELETE /api/notifications/devices` | `{ token }` forgets it |
| `GET /api/notifications/cron/reminders` | Sends due and late reminders. Needs `Authorization: Bearer <CRON_SECRET>`. Vercel calls it daily at 07:00 UTC. |

Categories: `payments`, `reminders`, `groups`, `security`, `chat`. Security notices are always sent. Chat messages send a push but do not go in the inbox, because chats have their own unread count.

To send one from anywhere in the backend:

```js
const { notify } = require('../services/notificationService');

await notify({
  userIds: [user._id],
  category: 'payments',
  type: 'wallet_funded',
  title: '₦5,000 added to your wallet',
  body: 'Paid by card.',
  data: { screen: 'wallet' } // chat, pay, group, transaction, wallet, groups or profile
});
```

It respects each person's preferences and never throws, so a failed push cannot break a payment.

## Chat

Every group has one chat. Only its members can read or write it.

| Method and path | What it does |
| --- | --- |
| `GET /api/chats` | All my chats with last message and unread count |
| `GET /api/chats/:groupId/messages?limit=40` | Latest messages, oldest first |
| `GET /api/chats/:groupId/messages?before=<createdAt>` | Older ones |
| `GET /api/chats/:groupId/messages?since=<cursor>` | Everything new, edited, deleted or reacted to since the last call |
| `POST /api/chats/:groupId/messages` | `{ text, clientId, replyTo }`. Sending the same `clientId` twice creates one message. |
| `PATCH /api/chats/:groupId/messages/:messageId` | `{ text }`. Your own, for 15 minutes. |
| `DELETE /api/chats/:groupId/messages/:messageId` | Your own, or any if you run the group |
| `POST /api/chats/:groupId/messages/:messageId/reactions` | `{ emoji }`, one of 👍 ❤️ 😂 🎉 🙏 😮. Send again to remove it. |
| `POST /api/chats/:groupId/read` | Mark as read up to now |
| `PUT /api/chats/:groupId/mute` | `{ muted: true }` |

Vercel functions cannot hold a live connection open, so the app asks for changes every 3 seconds while a chat is open. Each answer has a `cursor`: send it back as `since`, and merge the messages you get by `id`.

Joining, paying and collecting post a line in the chat by themselves (`kind: "system"`).
