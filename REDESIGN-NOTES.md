# AjoSave dashboard redesign

## Installing it

1. In your repo, make a new branch.
2. Copy the `frontend` folder from this zip over your own `frontend` folder.
3. Delete two files that are no longer used:
   - `src/components/admin/layout/AdminSidebar.jsx`
   - `src/components/admin/dashboard/StatCard.jsx`
4. Run `npm install`, then `npm run dev`.

There are no new packages, and nothing in `backend` changed.

## What changed

- **One layout for every page.** Same column width, same title position, same side column. On phones, no page runs off the side any more.
- **The rotation card.** Each group is drawn like an ajo thrift card: one box per member, in turn order, ticked when they collect. It is in `src/components/groups/Rotation.jsx`.
- **Colour.** White and grey pages, dark text. Blue is for actions and for "you". Green, amber and red only mark money in, waiting, and problems. The values are in `tailwind.config.js` (`ink`, `line`, `wash`, `good`, `due`, `bad`).
- **Home.** The group that needs you first, your wallet, your other groups, recent activity. The eight shortcut tiles are gone.
- **Groups.** Rows instead of tall cards. The invitation code shows on a group's own page, and stands out only while there are places left.
- **Pay.** Pay and collect sit side by side. Collect is off until the full amount is in, which is the rule your API applies.
- **Create a group.** One form instead of three steps, with a live summary of what each person pays and collects. The default duration is now 5 months, so it matches the default of 5 monthly members.
- **Chats.** The list and the conversation sit side by side on desktop.
- **Admin.** Same design. Overview, users, groups and group detail.

## Bugs fixed along the way

- Admin pages always showed 0 and empty lists, because `adminServices.js` unwrapped the response and the pages unwrapped it again.
- Admin alerts showed no text (the API sends `title` and `description`, not `message`).
- Money added to the wallet showed as a red minus on Home.
- Every chat was titled "Lagos Savers Club". It now shows the real group name.
- Auto-withdrawal could be turned on with no bank account chosen.

## Removed because they did nothing

- The Settings button on a group's page
- The attachment and emoji buttons in chat
- "View all" on admin activity, which linked to a page that does not exist

## Still to do in your code

- **Contributions are blocked by the API.** `turnGuard.js` only lets the member marked `current` pay, but a member is only marked `current` after someone else's payout. New groups never get a first `current` member, so nobody can pay. `ROTATION_SYSTEM.md` says everyone pays each round.
- **Chat messages are placeholders** in `GroupChat.jsx`. Sending does not reach the server.
- **Invite emails are not sent.** `groupContoller.js` has a TODO there.
- The landing page still shows a picture of the old dashboard (`src/assets/images/webDashboard.png`).

## Where things are

| Path | What it holds |
| --- | --- |
| `src/components/layout/AppShell.jsx` | Sidebar, phone top bar and tab bar, for members and admins |
| `src/components/ui/` | Buttons, fields, dialogs, tabs, tables, page layout, loading and empty states |
| `src/components/groups/` | Rotation card, group row, invitation code, chat list |
| `src/components/Wallet/` | Transaction list, bank account dialog |
| `src/utils/format.js` | Naira, dates, labels |
| `src/utils/rotation.js` | Whose turn it is, rounds, places left |
