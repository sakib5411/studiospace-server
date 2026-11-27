# StudioSpace — Server

Express + MongoDB REST API for the [StudioSpace](../studiospace-client) peer-to-peer creative workspace marketplace.

## Submission Links

- **Your client-side code GitHub repository:** https://github.com/YOUR_USERNAME/studiospace-client
- **Your server-side code GitHub repository:** https://github.com/YOUR_USERNAME/studiospace-server
- **Your live website link:** https://studiospace.vercel.app *(replace with your deployed URL after hosting)*

## Features

- JWT authentication stored in **HTTPOnly cookies** (Challenge 1)
- Protected `POST /api/studios`, `PUT/DELETE /api/studios/:id`, `POST /api/bookings` → `401` when unauthorized
- Double-booking prevention against `Confirmed` bookings (Challenge 2)
- Studio CRUD, category/search/price filters, `.limit(6)` featured query
- Bookings with status workflow (Pending → Confirmed → Completed / Cancelled)
- Wishlist endpoints
- Google sign-in via ID-token verification

## Local setup

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
# fill MONGODB_URI, JWT_SECRET, CLIENT_URL, GOOGLE_CLIENT_ID
npm run seed             # optional demo data
npm run dev              # http://localhost:5000
```

## Environment

| Variable | Description |
| --- | --- |
| `PORT` | Server port (default `5000`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `DB_NAME` | Database name (default `studiospace`) |
| `JWT_SECRET` | Long random secret used to sign tokens |
| `CLIENT_URL` | Allowed CORS origin (default `http://localhost:3000`) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `DNS_SERVERS` | Optional comma-separated resolvers (e.g. `8.8.8.8,1.1.1.1`) when the local DNS refuses Atlas SRV lookups |

## API routes

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | – | Register with validation (uppercase, lowercase, min 6) |
| POST | `/api/auth/login` | – | Login, sets HTTPOnly cookie |
| POST | `/api/auth/google` | – | Google ID token login |
| GET | `/api/auth/me` | ✅ | Restore session |
| POST | `/api/auth/logout` | – | Clear cookie |
| GET | `/api/studios` | – | List / filter / search / `featured=true` |
| GET | `/api/studios/:id` | – | Studio details |
| GET | `/api/studios/owner/me` | ✅ | My listings |
| POST | `/api/studios` | ✅ | Create listing |
| PUT | `/api/studios/:id` | ✅ owner | Update listing |
| DELETE | `/api/studios/:id` | ✅ owner | Delete listing |
| POST | `/api/bookings` | ✅ | Book a slot (overlap check) |
| GET | `/api/bookings/me` | ✅ | My bookings |
| PATCH | `/api/bookings/:id/cancel` | ✅ customer | Cancel pending booking |
| PATCH | `/api/bookings/:id/status` | ✅ host | Confirm / complete / cancel |
| GET/POST/DELETE | `/api/wishlist/...` | ✅ | Saved studios |

## Additional endpoints

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/studios/:id/availability?date=YYYY-MM-DD` | – | Booked slots for a date |
| GET | `/api/studios/:id/reviews` | – | Studio reviews |
| POST | `/api/studios/:id/reviews` | ✅ | Add a review (rating 1–5) |
| PATCH | `/api/auth/me` | ✅ | Update name / photo URL |
| GET | `/api/bookings/host?status=Pending` | ✅ host | Reservations for my studios |

All booking list routes accept an optional `?status=` filter (`Pending`, `Confirmed`, `Completed`, `Cancelled`).

## Tests

```bash
npm test           # unit tests for time-overlap logic
npm run test:api   # smoke test against a running server
```

## Deployment

A `render.yaml` blueprint and a `Dockerfile` are included. Set `MONGODB_URI`, `JWT_SECRET`,
`CLIENT_URL` (your deployed client URL) and `GOOGLE_CLIENT_ID` in the hosting dashboard.
`CLIENT_URL` accepts a comma-separated list if you run multiple frontends.

## Demo credentials

`tester@studiospace.app` / `Test123`
