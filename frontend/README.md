# Huddle: Frontend

The React client for **Huddle**, a location-based platform for discovering and hosting activities with people nearby. This folder contains the web app only. For the product overview, API reference and backend setup, see the [root README](../README.md).

> **Live demo:** _add your Vercel link here after deployment_

## Tech stack

| Purpose | Library |
|---|---|
| Framework and build | React with Vite (JavaScript) |
| Routing | React Router |
| Styling | Tailwind CSS v4 (design tokens in `src/index.css`) |
| Forms | React Hook Form |
| HTTP | Axios |
| Notifications | React Hot Toast |
| Icons | Lucide React |
| Maps | Leaflet and React Leaflet with OpenStreetMap tiles |

## Getting started

Requires Node.js 20 or newer and a running backend (see the root README).

```bash
cd frontend
npm install
cp .env.example .env     # set VITE_API_URL
npm run dev              # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Serve the production build locally (good for a final check) |
| `npm run lint` | Run ESLint |

### Environment variables

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the API, e.g. `http://localhost:5000/api` |

Vite exposes every `VITE_` variable to the browser, so never put secrets in this file. Restart the dev server after changing it.

## Routes

| Path | Access | Page |
|---|---|---|
| `/` | Public | Landing page with live featured activities |
| `/login`, `/register` | Public | Authentication |
| `/explore` | Public | Search, filters, list and map views |
| `/activities/:id` | Public | Details, map, participants and the Join button |
| `/profile/:id` | Public | Profile; edit controls appear only on your own |
| `/dashboard` | Signed in | Personalised home |
| `/create-activity` | Signed in | Create form |
| `/activities/:id/edit` | Signed in | Edit form (host only) |
| `/my-activities` | Signed in | Created, Joined and Requests tabs (`?tab=created\|joined\|requests`) |
| `*` | Public | Not found page |

Signed-out visitors who open a protected page are sent to login and returned to where they were headed.

**Explore URL parameters:** `q` (search text), `category`, `date` (`YYYY-MM-DD`), `sort` (`newest`; upcoming is the default), `page`, and `view` (`map`). Invalid values are ignored rather than breaking the page. A search point from "Near me" or the map is deliberately kept out of the URL so sharing a link never reveals your location.

## Project structure

```
src/
  components/
    common/        Button, Avatar, EmptyState, FormField, ImageUpload, Pagination,
                   ConfirmDialog, ContactLink
    layout/        Layout, Navbar, Footer
    activities/    ActivityCard, ActivityCardSkeleton, ActivitySection, CategoryGrid,
                   ExploreFilters, ActivityForm, LocationPicker, LocationMap,
                   ActivitiesMap, OsmTileLayer, JoinButton, MyActivityRow, RequestRow
    profile/       AvatarUpload, ProfileForm
  context/         AuthContext (user, login, register, logout, updateUser)
  hooks/           useAuth, useFetch, useDebounce, useGeolocation, useImageUpload
  pages/           Landing, Login, Register, Dashboard, Explore, ActivityDetails,
                   CreateActivity, EditActivity, MyActivities, Profile,
                   ComingSoon, NotFound
  routes/          AppRoutes, ProtectedRoute
  services/        api.js plus one file per API area
  utils/           categories, formatDate, geo, leafletIcon, joinState, activityPhase
  index.css        Tailwind import and theme tokens
  main.jsx         Providers: router, auth, toasts
```

## How the app is put together

### Data flow

```
Page  ->  useFetch(fetcher)  ->  service function  ->  api.js (Axios)  ->  backend
```

- **`services/api.js`** is the single Axios instance. It sets the base URL, attaches the JWT from `localStorage` to every request, and signs the user out when the server rejects the token (login, register and `/auth/me` are excluded so a wrong password isn't treated as an expired session).
- **Service files** (`authService`, `activityService`, `joinRequestService`, `myActivityService`, `userService`, `uploadService`) are thin wrappers around endpoints, so pages never build URLs.
- **`AuthContext`** holds the signed-in user. It restores the session from the saved token on load and exposes `updateUser`, which keeps the navbar in sync after a profile edit.

### Shared hooks

| Hook | Returns | Used for |
|---|---|---|
| `useFetch(fetcher, deps)` | `{ data, loading, error, reload }` | Every data-driven section; ignores stale responses |
| `useDebounce(value, delay)` | The settled value | Search input |
| `useGeolocation()` | `{ coords, locating, error, request, clear }` | Near me, dashboard, location picker; asks only when `request()` is called, rounds to about 100 m |
| `useImageUpload()` | `{ uploading, upload }` | Cover image and avatar uploads, with type and size checks |

### Patterns used throughout

- **URL as state.** Explore filters live in the query string, so views are shareable and survive refresh and the back button.
- **One pure function for the Join button.** `getJoinState(activity, user, request)` returns `host`, `cancelled`, `ended`, `guest`, `joined`, `pending`, `rejected`, `full` or `open`, and `JoinButton` only renders the result.
- **Refetch after every change.** After accepting, leaving, cancelling and similar actions, lists reload from the server instead of patching local state, so the screen can't drift from the database.
- **Every data section has four states:** loading skeleton, error with retry, empty state with a next step, and content.
- **Forms** use React Hook Form. Custom widgets (the map pin and the image uploader) plug in through `Controller`. The same `ActivityForm` powers both Create and Edit.
- **Native `<dialog>`** powers confirmations, which gives focus trapping and Escape handling without a library.

## Maps

- Leaflet's default marker images break under Vite, so `utils/leafletIcon.js` points to them explicitly.
- GeoJSON is `[longitude, latitude]` and Leaflet is `[latitude, longitude]`. `utils/geo.js` (`toLatLng`) does the conversion in one place.
- Map containers need an explicit height, otherwise they render as nothing. They also use Tailwind's `isolate` class so Leaflet's high z-index layers never slide over the sticky navbar.
- `ActivitiesMap` re-fits its view only when the set of results changes (tracked with a key), so it doesn't fight the user while they pan.
- The OpenStreetMap attribution is required and is included in `OsmTileLayer`.

## Styling

Design tokens are defined once in `src/index.css` under `@theme`:

| Token | Value | Used for |
|---|---|---|
| `primary` | `#FF7058` | Brand coral: buttons, icons, accents |
| `surface` | `#FAF9F6` | Page background |
| `peach` | `#FFE7DE` | Soft backgrounds and badges |
| `ink` | `#252525` | Text |
| `success` | `#82A88B` | Positive status badges |

The font is Plus Jakarta Sans, loaded from Google Fonts in `index.html`. The layout is mobile-first and responsive, and interactive elements have visible focus rings.

## Deploying to Vercel

1. Import the repository and set the **root directory** to `frontend`.
2. Add the environment variable `VITE_API_URL` pointing at your deployed API (for example `https://your-api.onrender.com/api`).
3. Add `frontend/vercel.json` so that opening or refreshing a deep link doesn't return a 404:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

4. On the backend, set `CLIENT_URL` to your Vercel URL so CORS allows it.

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Requests fail with a CORS error | The backend's `CLIENT_URL` doesn't match the frontend origin exactly |
| Everything returns network errors | `VITE_API_URL` is missing or wrong; restart `npm run dev` after editing `.env` |
| A page shows the "coming soon" placeholder | A duplicate route earlier in `AppRoutes.jsx` is matching first |
| Map area is blank | The map container has no height, or `leaflet.css` isn't imported |
| Markers show broken images | The marker icon fix in `utils/leafletIcon.js` isn't being used |
| Build works locally but fails on Vercel | File names are case-sensitive on Linux; make sure each import matches the file's exact casing |
| Refreshing a page gives a 404 in production | The `vercel.json` rewrite above is missing |
| Favicon doesn't update | Browsers cache it hard; open a new tab or an incognito window |

## Roadmap

Planned but not built: real-time chat, notifications, reviews and ratings, address search, and marker clustering on the map. Known limitations are listed in the [root README](../README.md#known-limitations-and-roadmap).