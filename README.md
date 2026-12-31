# Aurel web

Open Aurel in VS Code. In one terminal, enter `backend` and run `npm run dev`. In a second terminal, enter `frontend` and run `npm run dev`. The two folders have separate packages and lockfiles. A fresh checkout needs `npm ci` in each folder. Use Node 22.18 or later.

The web app runs on Vite and sends requests through its built-in API proxy. All secrets belong in [backend/.env](../backend/.env.example). The frontend needs no environment file.

## First visit

Create an account and keep its recovery code somewhere private. Each account starts with eleven editable categories and an empty list. Add items, choose a cover, and attach photos, videos, notes and links. Press Ctrl K or Cmd K to search.

[Using Aurel](docs/overview.md) · [Development and verification](DEVELOPMENT.md) · [Architecture](docs/architecture.md) · [Design system](docs/design-system.md) · [Backend](../backend/README.md)

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the full web client with hot reload |
| `npm run build` | Check TypeScript and produce the static site in `dist` |
| `npm run lint` | Run ESLint on JavaScript and check TypeScript |
| `npm run preview` | Serve the built application locally with the API proxy |
| `npm run design` | Open the earlier isolated branding study with temporary fixture data |
