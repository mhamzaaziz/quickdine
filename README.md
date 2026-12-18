# QuickDine — Multi-Restaurant Table Booking SaaS

QuickDine is a full-stack multi-restaurant table reservation SaaS built with **React, TypeScript, Node.js, Express, and MongoDB (Mongoose)**. It supports three roles (`user`, `owner`, `admin`), real-time slot availability with atomic anti-overbooking, Multer + Cloudinary image uploads, and separate Vercel deployments for frontend and backend.

---

## Features

- **JWT Authentication & RBAC (`user`, `owner`, `admin`)**
  - Passwords hashed with `bcryptjs` and excluded from all queries and serialized responses (`select: false` + `toJSON`/`toObject` transforms).
  - Public signup supports `user` and `owner`; `admin` accounts are provisioned via seed/DB.
- **Restaurant Management & Moderation**
  - Auto-generated unique `slug` with collision handling (`-2`, `-3`, ...).
  - Approval lifecycle: `pending`, `approved`, `rejected` (with optional rejection reason).
  - Configurable `seatCapacity`, 24-hour `timeSlots`, pricing tier, and photo gallery.
- **Real-Time Slot Availability & Anti-Overbooking**
  - Dynamic slot availability per date & party size (`seatCapacity`, `bookedSeats`, `availableSeats`).
  - **Blocks bookings on unapproved restaurants** (`403 RESTAURANT_NOT_APPROVED`).
  - **Concurrency-safe atomic seat ledger (`SlotLedger`)** prevents overbooking even on simultaneous requests (`409 INSUFFICIENT_SEATS`).
  - Unique booking IDs (`QD-YYYYMMDD-XXXXXX`), guest counts, occasions, special requests, and status lifecycle (`confirmed`, `cancelled`, `completed`).
- **Image Uploads (Multer + Cloudinary)**
  - `POST /api/uploads/image` validates MIME type and 5 MB limit via Multer, streaming to Cloudinary when configured (or local `/uploads` in local development).
- **Frontend Views**
  - **Discover & Detail**: Search/filter approved restaurants, inspect real-time slot seat counts, reserve tables.
  - **Customer Booking & History (`/bookings`)**: View confirmed, completed, and cancelled reservations; cancel upcoming bookings.
  - **Restaurant Owner Studio (`/owner`)**: Submit/edit restaurants, upload cover images, view approval status, and mark reservations `completed` or `cancelled`.
  - **Admin Console (`/admin`)**: Platform KPIs, approve/reject restaurant moderation queue, view all bookings and users.

---

## Project Structure

```text
quickdine/
├── .github/
│   ├── pull_request_template.md
│   └── workflows/ci.yml
├── docs/
│   └── PR_CODE_REVIEW.md
├── client/                  # React + Vite + TypeScript + Tailwind CSS
│   ├── vercel.json          # Frontend Vercel SPA config
│   └── src/
├── server/                  # Express + Mongoose + TypeScript
│   ├── api/index.ts         # Vercel serverless Express entrypoint
│   ├── vercel.json          # Backend Vercel config
│   └── src/
│       ├── config/          # env, db, cloudinary
│       ├── models/          # User, Restaurant, Booking, SlotLedger
│       ├── middleware/      # auth, upload, validate, errorHandler
│       ├── services/        # business logic
│       ├── controllers/
│       ├── routes/
│       ├── seed/            # database seed script
│       └── __tests__/       # Vitest + Supertest integration suite
└── .env.example
```

---

## Local Setup

1. **Install dependencies** (from `quickdine/`):
   ```bash
   npm install
   ```

2. **Configure environment** (copy `.env.example` to `.env`):
   - Set `MONGODB_URI` to your local MongoDB or MongoDB Atlas connection string.
   - Or set `USE_IN_MEMORY_DB=true` for zero-dependency local dev using `mongodb-memory-server`.

3. **Seed demo data**:
   ```bash
   npm run seed
   ```
   Seeded demo accounts (password: `Password123!`):
   - **Admin**: `admin@quickdine.io`
   - **Owners**: `marco@quickdine.io`, `kenji@quickdine.io`
   - **Diners**: `sophia@quickdine.io`, `liam@quickdine.io`

4. **Run dev servers** (API on `:5000`, Web on `:5173`):
   ```bash
   npm run dev
   ```

5. **Run tests & typechecks**:
   ```bash
   npm run lint
   npm test
   npm run build
   ```

---

## Vercel Deployment (`client/vercel.json` & `server/vercel.json`)

Deploy QuickDine as two Vercel projects from the same repository:

1. **Backend (`quickdine/server`)**
   - Root Directory: `server`
   - Uses `server/vercel.json` and `server/api/index.ts`
   - Required env vars: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

2. **Frontend (`quickdine/client`)**
   - Root Directory: `client`
   - Uses `client/vercel.json` (SPA rewrites + security headers)
   - Required env var: `VITE_API_URL=https://<your-backend-domain>.vercel.app/api`
