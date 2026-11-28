# Huddle: Activity Discovery Platform

A location-based platform where people host activities (badminton, cafe hops, study groups, photo walks) and others nearby ask to join. Hosts approve or decline requests. Built with Node.js, Express, MongoDB and React.

**Live app:** https://huddle-mu-black.vercel.app
**Live API:** https://huddle-l0wt.onrender.com/api/health
**Demo account:** register your own account on the live app
**Demo video:** _add your recording link here_

> **Note:** the API runs on Render's free tier, so the first request after a period of inactivity can take up to a minute to respond.


## How it works

1. A user registers and logs in, then browses activities on the Explore page (list or map) or on their dashboard.
2. A host creates an activity: title, description, category, date and time, capacity, cover image and a pin on the map. The host is automatically the first participant.
3. Another user opens the activity and sends a join request. The button always shows their exact state (request, pending, joined, declined, full and so on).
4. The host opens My Activities, then Requests, and accepts or declines. Accepting adds the person to the activity, and it can never go over capacity.
5. Participants can leave, and hosts can edit, cancel or delete their activities.
6. If a host chooses to share their email, signed-in members can contact them before joining.

**Who can see what:** the landing page, Explore, activity details and profiles work without an account. Creating activities, requesting to join, My Activities and the dashboard need a login. Email addresses are never shown unless their owner opted in and the viewer is signed in. Everything that changes data is checked on the server: only a host can edit, cancel, delete or respond to requests for their own activity.

## Features

- **Auth:** register and login, JWT, bcrypt password hashing, protected routes, automatic sign-out when a session expires.
- **Activities:** create with image upload and map pin, view, edit, cancel and delete. Date, time and capacity are validated on the server.
- **Discovery:** debounced search, category, date and distance filters, sorting, server-side pagination, and a list or map view. Filters live in the URL, so any view is shareable.
- **Join flow:** request to join, host accepts or declines, participants can leave. Duplicate requests are blocked and accepting is concurrency-safe.
- **Maps and location:** Leaflet with OpenStreetMap. Near me uses browser location only after a click, or you can pick a search point on the map if permission is denied.
- **Profiles:** public profile with photo, bio, interests and hosted and joined counts. Optional contact email for hosts.
- **Dashboard:** your upcoming activities, recommendations matched to your interests, activities near you and popular categories.
- **Extras:** loading skeletons, empty and error states, responsive layout, keyboard-friendly controls, rate limiting.

## Tech stack

- **Backend:** Node.js 20+, Express 5, Mongoose, jsonwebtoken, bcrypt, Multer, Cloudinary SDK, express-rate-limit, cors
- **Frontend:** React (Vite), React Router, Tailwind CSS, React Hook Form, Axios, React Hot Toast, Lucide icons
- **Maps:** Leaflet, React Leaflet, OpenStreetMap tiles
- **Database:** MongoDB Atlas, with 2dsphere geospatial indexes
- **Images:** Cloudinary

## Folder structure

```
backend/
  config/        database connection and Cloudinary setup
  models/        User, Activity, JoinRequest
  controllers/   auth, user, activity, joinRequest, upload
  middleware/    authenticate (protect, optionalAuth), error handler, rate limiter, upload
  routes/        route table for each resource
  utils/         validation, token, privacy and formatting helpers
  server.js
frontend/src     pages, components, hooks, services, context, utils
                 (see frontend/README.md for the detailed breakdown)
```

## Run it locally

You need Node 20 or newer and a MongoDB Atlas cluster. Atlas runs a replica set, which the accept-request transaction requires, so a plain local `mongod` will not work. You also need a free Cloudinary account for image uploads.

**Backend**

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Open `.env` first and set `MONGO_URI`, a long random `JWT_SECRET` and the Cloudinary values. The API runs at http://localhost:5000, and `/api/health` should respond.

**Frontend** (in a second terminal)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The app runs at http://localhost:5173 and expects `VITE_API_URL=http://localhost:5000/api`.

### Backend environment variables

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string, including a database name |
| `JWT_SECRET` | Secret used to sign tokens (required) |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `CLIENT_URL` | Allowed frontend origin for CORS, no trailing slash |
| `NODE_ENV` | `development` or `production` (production hides error stack traces) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials for image uploads |

`PORT` defaults to 5000 and is provided automatically by hosts such as Render.

## Testing

There is no automated test suite yet (see Future improvements). Before a release, check these by hand:

- Register and login, including duplicate email, weak password and mismatched passwords
- Create, edit, cancel and delete an activity, with image upload and map pin
- Search, filters, sorting, pagination, Near me and the list and map views
- Request to join, accept, decline, leave and request again
- Two accepts racing for the last spot: exactly one succeeds and the other gets `409 Activity is full`
- Ownership: another user cannot edit, delete or respond to requests on someone else's activity (`403`)
- Token tampering, NoSQL operator injection, oversized or wrong-type uploads and rate limiting

## API

Base path: `/api`. Routes marked "Logged in" need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Anyone | Create an account (rate limited) |
| POST | `/auth/login` | Anyone | Returns a token and the user (rate limited) |
| GET | `/auth/me` | Logged in | Current user |
| GET | `/users/:id` | Anyone | Public profile with counts and upcoming activities. Email only if the owner opted in and the viewer is signed in |
| PUT | `/users/profile` | Logged in | Edit your own profile |
| PUT | `/users/profile-image` | Logged in | Set or remove your photo |
| GET | `/activities` | Anyone | Upcoming active activities. Query: `q`, `category`, `from`, `to`, `sort`, `lat`, `lng`, `radius`, `page`, `limit` |
| GET | `/activities/nearby` | Anyone | Closest first within a radius. Query: `lat`, `lng`, `radius`, `limit` |
| GET | `/activities/recommended` | Logged in | Picks matched to your interests |
| GET | `/activities/:id` | Anyone | Details with host and participants |
| POST | `/activities` | Logged in | Create an activity (you become the first participant) |
| PUT | `/activities/:id` | Host | Edit while upcoming, or cancel with `status: "cancelled"` |
| DELETE | `/activities/:id` | Host | Delete the activity and its join requests |
| DELETE | `/activities/:id/leave` | Participant | Leave an upcoming activity |
| POST | `/join-requests/:activityId` | Logged in | Request to join |
| GET | `/join-requests/received` | Logged in | Requests to your activities. Query: `status` |
| GET | `/join-requests/sent` | Logged in | Requests you sent |
| PATCH | `/join-requests/:requestId/accept` | Host | Accept (capacity-safe) |
| PATCH | `/join-requests/:requestId/reject` | Host | Decline |
| GET | `/my-activities/created` | Logged in | Activities you host, with participants |
| GET | `/my-activities/joined` | Logged in | Activities you joined |
| POST | `/uploads/image` | Logged in | Upload a JPG, PNG or WebP up to 5 MB, returns the URL (rate limited) |
| GET | `/health` | Anyone | Health check |

Success responses include `"success": true` plus the data (`activity`, `activities`, `request`, `user` and so on). Errors look like `{ "success": false, "message": "..." }` and use proper status codes: 400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict (duplicate or full), 429 too many requests, 502 image upload failed.

## Database design

MongoDB, three collections. Participants are stored inside the activity document, because the capacity check and the insert must be one atomic operation on a single document.

```
User      1 ──< Activity      (Activity.host)
Activity  >──< User           (Activity.participants, the host is included)
Activity  1 ──< JoinRequest   (JoinRequest.activity)
User      1 ──< JoinRequest   (JoinRequest.requester, JoinRequest.host)
```

| Collection | Main fields | Indexes |
|---|---|---|
| users | name, email, password (hashed, hidden from queries), profileImage, bio, interests, locationLabel, showEmail | unique email |
| activities | title, description, category, coverImage, host, participants, maxParticipants, date, startTime, endTime, location (address and GeoJSON point), status | 2dsphere on location, status + date, host, participants |
| joinrequests | activity, requester, host, status | unique activity + requester, host + status + createdAt, requester + createdAt |

Allowed values: category is Sports, Food and Cafes, Travel and Exploration, Study Groups, Technology and Coding, Photography, Fitness, Entertainment or Other. Activity status is `active`, `cancelled` or `completed`. Join request status is `pending`, `accepted` or `rejected`.

The `date` field stores the exact start moment as one UTC timestamp. The browser builds it from the chosen date and time in the user's own timezone, so "has this started?" is a plain comparison and never depends on the server's timezone. GeoJSON stores `[longitude, latitude]` while Leaflet uses `[latitude, longitude]`, so a single helper does the conversion.

## Join request logic

When someone requests to join, the server checks that the activity exists, is active and has not started, that the requester is not the host or already a participant, that there is no earlier request (a unique index backs this up), and that there is room.

Accepting is where concurrency matters. Checking `participants.length` in code and then writing leaves a gap that two simultaneous accepts can slip through. Instead the capacity check sits inside the update filter, so MongoDB evaluates it atomically:

```js
Activity.findOneAndUpdate(
  {
    _id: joinRequest.activity,
    host: hostId,
    status: "active",
    date: { $gt: new Date() },
    participants: { $ne: joinRequest.requester },
    $expr: { $lt: [{ $size: "$participants" }, "$maxParticipants"] },
  },
  { $addToSet: { participants: joinRequest.requester } },
  { new: true, session }
);
```

That update and the request's status change run in one MongoDB transaction, so both happen or neither does. If the activity turns out to be full, the transaction aborts and the request goes back to pending with a clear `409`.

Limits: the check at request time is advisory, and the accept is the authoritative one. Nothing notifies users yet, so they see changes the next time they visit.

## Security

- Passwords are hashed with bcrypt and never returned in responses.
- The JWT is checked on every protected request and the user is reloaded from the database, so deleted users lose access at once.
- Ownership is enforced on the server for every write. Anyone but the host gets `403`.
- Request bodies are rebuilt field by field through validation functions, so nobody can set `host`, `participants` or `status` directly (mass assignment).
- Type checks on inputs and query parameters block NoSQL operator injection such as `{ "email": { "$gt": "" } }`.
- Uploads are checked twice: file type and size in Multer, then real image validation by Cloudinary. Only URLs from the app's own Cloudinary account are accepted for cover and profile images.
- Rate limiting on login, register and uploads, a CORS allow-list, the same error message for a wrong email or password, and no stack traces in production.
- Privacy: email is returned only when the owner opted in and the viewer is signed in, decided in one function. Location is requested only after a click, rounded to about 100 m before it is sent, and never put in the URL.

Known trade-off: the frontend stores the JWT in localStorage for simplicity, which is exposed if the site ever has an XSS bug. The hardened option is an httpOnly cookie with CSRF protection.

## Design decisions

- Hosts can edit or cancel an activity only while it is upcoming and active, so it does not change after it has started.
- A declined user cannot request the same activity again, which protects hosts from repeat requests. Leaving an activity removes your request, so you can ask again later.
- Cancel keeps the activity visible as cancelled. Delete removes it and its join requests.
- Email contact is opt-in and visible only to signed-in members. Nothing public ever contains an email.
- Explore filters live in the URL (and are validated on read), so a filtered view is shareable and survives a refresh and the back button.
- Pagination is done on the server with a maximum of 50 items per page. The map view shows up to 50 results.
- Recommendations are keyword matching of profile interests against titles, descriptions and categories, with a fallback to whatever is happening soonest. They are not machine learning.
- Screens refetch from the server after every change instead of patching local state, so the UI cannot drift from the database.

## Deployment

- **Database:** MongoDB Atlas (free tier), with network access allowed so the API can connect.
- **API on Render:** root directory `backend`, build command `npm install`, start command `npm start`. Environment variables: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, `CLIENT_URL` (the frontend URL) and the three Cloudinary values.
- **Frontend on Vercel:** root directory `frontend`, with `VITE_API_URL` set to `<API URL>/api`, plus a `frontend/vercel.json` rewrite so refreshing a deep link does not return a 404.

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

## Future improvements

- Real-time chat (Socket.io) and notifications, in the app and by email
- Reviews and ratings, friends and follows, user verification
- Address search with geocoding, and marker clustering on the map
- Keyboard-accessible location picking
- Automated tests (Jest and Supertest) and a CI pipeline that runs them on every push
- Refresh tokens and an httpOnly cookie for login
- A shared rate-limit store such as Redis, and a cleanup job for abandoned Cloudinary uploads
- Marking activities as completed automatically after they end