# Aurel web

Use Node 22.18 or later. Run `npm ci` and `npm run dev` in this repository. The web client builds independently of the [backend repository](https://github.com/SanuJaison/Aurel-Backend).

Vite uses port **5173** for development. Requests to `/api` go through the Vite proxy. Keep all MongoDB, JWT and Cloudinary secrets in the backend.

## Install Aurel

Build with `npm run build` and serve `dist` over HTTPS. The build generates the public app shell cache and the manifest names the app icons. Use **Settings → Install Aurel** or your browser's install menu. On iPhone and iPad use Safari's **Share → Add to Home Screen**.

The app can launch offline and display its connection screen. User data, unlock credentials and uploaded files are excluded from the offline cache. An unlocked visit reports presence every 30 seconds. The web and mobile apps no longer request location estimates, coordinates or extra device details. The server still receives basic sign-in information.

## App lock

Finish drawing a pattern to unlock. PINs and passphrases are checked after a short typing pause. Press Enter for an immediate check. Creating or changing your app lock still requires confirmation.

## Appearance

The Anime to Watch cover is [a still from My Neighbor Totoro](https://www.ghibli.jp/gallery/totoro019.jpg), © 1988 Studio Ghibli. [Official gallery and usage note](https://www.ghibli.jp/works/totoro/).

On the sign-in, registration and app-lock screens, the background changes every eight seconds. The arrows switch scenes immediately and restart the timer. Open the sliders beside the Aurel logo to adjust the interval from 4 to 60 seconds and preview display mode, blur, panel opacity, background intensity and corner shape. **Apply** saves these display choices for anyone using this browser. **Cancel** returns to the previous settings. The welcome screen uses bundled photos and artwork only.

Once unlocked, use **Customize → Appearance** for the account's own settings. Select an overall style, then use **Customize parts** to override individual surfaces. **Match all parts** clears only these overrides. Glass and Liquid use the **Clear**, **Frosted** and **Solid** finishes and the blur and opacity sliders. **Live preview** temporarily applies the design while editing. **Save changes** saves it to the account. Background intensity applies to Aurel's artwork. A custom wallpaper uses its own image opacity setting.

## Inbox

Use the bell or **Settings → Help and feedback** to send suggestions and problem reports. The private inbox shows administrator replies and notifications. A reply field appears only when the conversation accepts replies. Messages are available in the app and included in account exports.

## Admin workspace viewer

Run `npm run build:viewer` after changing the workspace UI to export the same components, branding and covers to the sibling `admin/public/space` directory. Commit that export in the admin repository. The independent admin build serves the viewer in its own frame. Its requests go only to the admin's read-only workspace routes and scoped media endpoints. It does not register a service worker or send presence updates.

The [cover photo credits](docs/cover-photos.md) list the bundled photo sources. New items follow their category cover. Existing item covers remain unchanged until edited.

## Deploy on Vercel

1. Import `SanuJaison/Aurel` from GitHub and keep the repository root as the project root. [vercel.json](vercel.json) selects Vite, runs `npm run build` and serves `dist`.
2. Deploy without adding backend credentials or `API_TARGET` to Vercel. Requests under `/api` are proxied to the Render backend. If the backend moves, update the first rewrite destination.
3. Copy the stable production origin (such as `https://your-site.vercel.app`) into `WEB_ORIGIN` on the Render web service and save and deploy. Use the exact origin shown in the browser, without any path. A preview deployment has a different origin.
4. Visit `/api/health` on the frontend domain and check for `ready: true`. Test sign-in and refresh a page such as `/settings` to check the complete connection.

## Connect the API

- **Two local repos** — Keep the repos in sibling folders named `frontend` and `backend`. Run `npm run dev` separately in each. Vite reads `PORT` from the sibling backend's `.env` at startup, falling back to 4100 if absent. Restart Vite if the port changes.
- **Separate local API** — Use `API_PORT` in `.env.local` to override the detected port.
- **Render API with local Vite** — Set `API_TARGET` in `.env.local` to the Render service's HTTPS origin without `/api`. Set `WEB_ORIGIN` on Render to the exact browser origin, usually `http://localhost:5173`. Restart Vite. See [.env.example](.env.example).
- **Hosted frontend** — Build `dist` with `npm run build`. Configure the site host to reverse proxy `/api/*` to the API, preserving the path, origin, cookies and range requests. Put that rule before the SPA fallback to `index.html`. Set `WEB_ORIGIN` on the backend to the site's HTTPS origin. Vite's proxy applies only to dev and preview.

## First visit

Create an account, save the recovery code somewhere private and set a separate PIN, passphrase or pattern. Each account starts with eleven editable categories and an empty list. In Customize → Appearance, change the logo and workspace name independently.

Refreshing the same active tab can resume the current session with a one-use ticket. Hiding the page, opening a new visit or using Lock now still requires the app lock. Save edits before switching away. Use the lock button in the header to lock immediately, or change your lock in Settings → Security. The saved recovery code lets you reset your password and lock together. Private media playback needs service workers, available on localhost and HTTPS.

[Using Aurel](docs/overview.md) · [Development and verification](DEVELOPMENT.md) · [Architecture](docs/architecture.md) · [Design system](docs/design-system.md) · [Backend](https://github.com/SanuJaison/Aurel-Backend)

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the full web client with hot reload |
| `npm run build` | Check TypeScript and produce the static site in `dist` |
| `npm run lint` | Run ESLint on JavaScript and check TypeScript |
| `npm run preview` | Serve the built application locally with the API proxy |
| `npm run design` | Open the earlier isolated branding study with temporary fixture data |
| `npm run sync:shared` | Refresh `src/shared.ts` from the sibling backend after a contract change. Review and commit the updated copy. |
