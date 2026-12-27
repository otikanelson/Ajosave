/**
 * Who may pay into a group right now.
 *
 * This is the one place that decides it. turnGuard and the due-date reminders
 * both read it, so nobody is reminded about a payment the server would refuse.
 * The mobile app mirrors it in utils/groups.ts (canContribute).
 */
const mayContribute = (member) => member.status === 'current';

module.exports = { mayContribute };
