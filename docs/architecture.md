# Aurel architecture

The project has two top-level folders. Each owns its own npm installation and scripts.

| Location | Responsibility |
| --- | --- |
| `frontend/src/main.tsx` | Session entry, routing, navigation and workspace state |
| `frontend/src/core.ts` | API requests, query cache, current editor and design draft |
| `frontend/src/components` | Keyboard controls, dialogs, media pickers, icons and drag handles |
| `frontend/src/features` | Account, collections, dashboard, categories, item editing and personalization |
| `frontend/src/styles` and `frontend/public/branding` | Layout, motion, theme tokens and local typography |
| `backend/shared` and `frontend/src/shared.ts` | API schemas and the web client's versioned copy |
| `backend/src` | Express router, middleware, controllers, Mongoose models, storage and validation |
| `backend/test` | API and browser checks backed by a disposable database |

## Request lifecycle

Vite proxies relative API requests. Express validates the request origin and client header, authenticates the cookie or bearer token, looks up the session and scopes queries to its owner. Request data passes through Zod before persistence. Mongoose stores user settings and journal documents. The upload service validates file signatures before writing bytes to private storage. The web client refetches affected records after a mutation.

React Router handles navigation. TanStack Query manages server state. Zustand retains the current search, overlay, custom alerts and unsaved customization preview. The router checks for real changes before leaving the editor. The saved account preferences supply CSS variables and uploaded font faces. React Hook Form handles the access form, Floating UI positions menus, dnd-kit manages reordering and Motion animates cards and progress.

## Local development

Run each package separately as described in the [client README](../README.md). Each repository has its own build. When changing the API contracts in `backend/shared/index.ts`, run `npm run sync:shared` in the frontend and commit the updated `src/shared.ts` there.

The design study under `frontend/preview` is an independent entry. It holds no saved journal data. The native client is a future project and can use the [same API](https://github.com/SanuJaison/Aurel-Backend/blob/main/docs/mobile-integration-guide.md).
