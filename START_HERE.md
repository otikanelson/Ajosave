# AjoSave: how to put this in

The zip has two folders. `mobile` replaces your whole mobile project. `backend` holds only the files that changed, so it does not touch the website.

This replaces every earlier AjoSave-v6.zip. If you already copied one in, follow the same steps again.

The backend files were checked against your website commit 455afac (27 December), which changed nothing in `backend`.

## 1. Mobile repo (Ajosave-mobile)

The app now uses Expo SDK 58, the version Expo Go needs. Check that `node -v` says 22.13 or newer (22, 24 or 26).

1. Commit or push what you have, so you can go back.
2. Delete everything in the folder **except the hidden `.git` folder**.
3. Copy everything from `mobile` in, including the files that start with a dot.
4. Run `npm install`, then `npx expo start --go` and scan the code with your phone.

If you would rather delete by name, remove: `app`, `assets`, `components`, `constants`, `contexts`, `hooks`, `services`, `types`, `utils`, `.vscode`, `node_modules`, `package-lock.json`, `babel.config.js`, `jest.setup.js`, `ONBOARDING_FLOW.md`. If you leave the old `app` folder, old screens will still open.

## 2. Backend (the `backend` folder in the Ajosave repo)

1. Copy the contents of `backend` over your `backend` folder and accept "replace". Delete nothing.
2. If your website chat has also changed backend files, commit those first and compare, so neither change is lost.
3. In Vercel, on the backend project, add:

| Name | Value |
| --- | --- |
| `FIREBASE_PROJECT_ID` | The project ID from Firebase |
| `CRON_SECRET` | Any long random text. Vercel uses it for the daily reminder job. |

4. Deploy the backend **before** you give anyone the new app.

On first start the backend replaces two database indexes (BVN and NIN) by itself, so more than one person can sign up without them.

## 3. Firebase

1. Put the web `apiKey` in `mobile/.env`, `mobile/.env.production` and both empty `EXPO_PUBLIC_FIREBASE_API_KEY` lines in `mobile/eas.json`.
2. Put `google-services.json` in the `mobile` folder, next to `app.json`. The build finds it by itself.
3. Upload the service account key for push at expo.dev only. Never put it in the repo.

Until you do this, sign-up still works: it emails a code and shows the spam warning. Push notifications do not work, but the inbox inside the app does.

## 4. Build

This version adds native parts (push, secure storage), so an over-the-air update is not enough:

`eas build --profile preview --platform android`

People will need to sign in again after updating.
