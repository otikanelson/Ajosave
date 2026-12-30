# AjoSave: how to put this in

This replaces every earlier AjoSave-v6.zip. It has two folders:

- `mobile` is the whole app.
- `frontend` has only the website files that changed. They were made from your commit 7e27b29 (27 December). If the website changed after that, commit first and compare, so nothing is lost.

`backend` is not in here, because yours is already up to date.

The PowerShell commands are in the chat. By hand:

## 1. App

1. Commit what you have, so you can go back.
2. In the `mobile` folder, delete everything except `.git`, `.env`, `.env.production`, `eas.json` and `google-services.json`.
3. Copy the contents of `mobile` from the zip in. Keep your own `.env`, `.env.production` and `eas.json` if they already hold your Firebase key.
4. Run `npm install`, then `npx expo start --go`, and scan the code with your phone. Node has to be 22.13 or newer (22, 24 or 26).

## 2. Website

Copy the contents of `frontend` over your `frontend` folder and accept "replace". There is nothing to delete and nothing to install.

## 3. Firebase and Vercel, if you have not done them yet

1. Put the web `apiKey` in `mobile/.env`, `mobile/.env.production` and both `EXPO_PUBLIC_FIREBASE_API_KEY` lines in `mobile/eas.json`.
2. Put `google-services.json` in the `mobile` folder, next to `app.json`.
3. In Vercel, on the backend project, add `FIREBASE_PROJECT_ID` (the project ID) and `CRON_SECRET` (any long random text, for the daily reminder job).
4. Upload the service account key for push at expo.dev only. Never put it in the repo.

Until then, sign-up still works: it emails a code and shows the spam warning.

## 4. Build

`eas build --profile preview --platform android`

The splash screen and app icon changed, and those only show in a new build, not in Expo Go.
