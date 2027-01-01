# Aurel development log

The current phase is local web integration. Start the two packages separately with the commands in [README](README.md).

## Verified locally

- [x] Frontend build, lint command and backend type check.
- [x] Separate Vite and Nodemon development commands with a temporary database.
- [x] Registration, revocable login, password recovery and account isolation.
- [x] Item creation, editing, completion, filtering, manual ordering and deletion.
- [x] Custom categories, reassignment, keyboard and pointer reordering.
- [x] Custom colors, typeface uploads, logo replacement and saved labels.
- [x] Private images, video playback, file replacement and referenced-file protection.
- [x] JSON export and ZIP download.
- [x] Light, dark and automatic system mode, theme previews, cancel, save and reset, browser history and discarded drafts.
- [x] Notification settings, sound file upload, custom 404, offline mode and reconnect.
- [x] Email immutability, password confirmation, rejection of password reuse and session rotation.
- [x] Live Vite sign-in and missing-page rendering in a signed-out browser, and API readiness.
- [x] Chrome checks at widths from 320 to 1440 pixels, including scroll locking and a visible scrollbar.

Run `npm run lint` and `npm run build` in frontend. Run `npm run build`, `npm test` and `npm run test:browser` in backend. Browser tests use the frontend build, temporary accounts and local files. They require an installed Chrome browser. See the [backend notes](https://github.com/SanuJaison/Aurel-Backend).

## Remaining verification and limitations

- [ ] Test the owner's database connection in their own development session. Automated checks deliberately use a separate database.
- [ ] Verify the optional Cloudinary provider with authorized credentials if enabled.
- [ ] Review the provisional logo after the website is evaluated. Users can upload their own now.
- [ ] Review native touch behavior in Safari and Android on actual devices. Current mobile checks use Chrome viewport emulation.

Recovery uses a saved code. Reminders are in-app. The ZIP export is assembled in browser memory. A native client and external deployment are outside this local web phase.
