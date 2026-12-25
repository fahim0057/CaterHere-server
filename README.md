# CaterHere Server

The REST API for CaterHere, a catering service marketplace. Built with Express and MongoDB.

## Purpose

It handles packages, categories, bookings, payments, reviews, notifications, administration and analytics, with role-based access for customers, catering managers and admins.

## Live URL

| Part | URL |
|---|---|
| API (server) | https://caterhere-server.vercel.app |
| Web app (client) | https://cater-here-client.vercel.app |

## Key features
- JWT verification against the Better Auth JWKS
- Role middleware; role and account status are read from the database on each protected request
- Modular structure (model, controller, route)
- Package search, filtering, sorting and pagination through query parameters
- Packages are soft deleted, so booking history stays intact
- Booking totals calculated on the server
- Stripe Checkout with server-side verification and protection against duplicate payments
- Dashboard statistics built with MongoDB aggregation pipelines

## Main routes

| Route | Access |
|---|---|
| `/categories`, `/packages`, `/reviews` | Public reads; changes are role protected |
| `/bookings`, `/payments` | Logged-in users, by role |
| `/notifications`, `/stats` | Logged-in users |
| `/admin` | Admin only |

## npm packages used

| Package | Used for |
|---|---|
| express | HTTP API framework |
| mongodb | Database driver |
| jose | JWT verification |
| stripe | Checkout Sessions and verification |
| cors | Allowed origin |
| dotenv | Environment variables |
| nodemon (dev) | Restarts the server during development |

## Run locally

Create `.env`:

```
PORT=8000
MONGODB_URI=
DB_NAME=CaterHere
CLIENT_URL=http://localhost:3000
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

Then run `npm install` and `npm run dev`.
