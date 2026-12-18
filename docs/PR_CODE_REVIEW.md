# QuickDine Pull-Request Code Reviews

This document records structured engineering pull-request code reviews across QuickDine's core modules, along with findings verified and addressed before release.

---

## PR #1 — Authentication, JWT & Role-Based Access Control (`user`, `owner`, `admin`)
- **Scope**: `server/src/models/User.ts`, `server/src/middleware/auth.ts`, `server/src/services/authService.ts`
- **Review Status**: **Approved**
- **Review Findings & Safeguards**:
  1. **Password Exclusion**: `password` uses `select: false` on the Mongoose schema *and* a `toJSON`/`toObject` transform that deletes `password` and `__v`. Even when `loginUser` explicitly queries `.select('+password')` to verify credentials, `serializeUser()` returns an explicit DTO without `password`.
  2. **Privilege Escalation Prevention**: `registerSchema` restricts public self-registration to `user` or `owner` only. `admin` accounts must be provisioned via seed or direct database governance.
  3. **Production Secret Guard**: `env.ts` throws on startup if `NODE_ENV === 'production'` and `JWT_SECRET` is missing, preventing accidental deployment with a default dev secret.

---

## PR #2 — Restaurant Modeling, Unique Slugs & Approval Moderation
- **Scope**: `server/src/models/Restaurant.ts`, `server/src/services/restaurantService.ts`, `server/src/services/adminService.ts`
- **Review Status**: **Approved**
- **Review Findings & Safeguards**:
  1. **Unique Slug Collision Handling**: `generateUniqueSlug()` normalizes titles via `toSlug()` and probes existing slugs with an incrementing suffix (`-2`, `-3`, ...), backed by a unique MongoDB index.
  2. **Public Visibility Filter**: `listPublicRestaurants()` strictly filters `{ approvalStatus: 'approved' }`. `getRestaurantBySlugOrId()` blocks unapproved venues for public callers while allowing the owning `owner` or `admin` to preview them.
  3. **Rejection Resubmission Flow**: When an `owner` edits a `rejected` restaurant, `updateRestaurant()` resets `approvalStatus` to `pending` and clears `rejectionReason` for fresh admin review.

---

## PR #3 — Real-Time Slot Availability & Atomic Anti-Overbooking Engine
- **Scope**: `server/src/models/Booking.ts`, `server/src/models/SlotLedger.ts`, `server/src/services/availabilityService.ts`, `server/src/services/bookingService.ts`
- **Review Status**: **Approved**
- **Review Findings & Safeguards**:
  1. **Unapproved Restaurant Block**: `createBooking()` rejects `pending` and `rejected` restaurants with `403 RESTAURANT_NOT_APPROVED`.
  2. **Race-Condition-Safe Seat Locking**: Rather than relying on read-then-write sums (which can overbook under concurrent requests), `createBooking()` performs an atomic conditional `SlotLedger.findOneAndUpdate({ restaurant, date, timeSlot, bookedSeats: { $lte: seatCapacity - guestCount } }, { $inc: { bookedSeats: guestCount } })`. Concurrent requests exceeding remaining capacity receive `409 INSUFFICIENT_SEATS`.
  3. **Rollback & Idempotent State Transitions**: If `Booking.create()` throws after reserving seats, `SlotLedger` rolls back `-guestCount`. Status transitions (`confirmed -> cancelled` or `confirmed -> completed`) use `Booking.findOneAndUpdate({ _id, status: 'confirmed' }, ...)` so concurrent cancellations cannot double-release seats.

---

## PR #4 — Image Uploads (Multer + Cloudinary), Dashboards & Vercel Deployment
- **Scope**: `server/src/middleware/upload.ts`, `server/src/config/cloudinary.ts`, `client/src/pages/*`, `client/vercel.json`, `server/vercel.json`
- **Review Status**: **Approved**
- **Review Findings & Safeguards**:
  1. **Upload Security**: `uploadSingleImage` restricts uploads to `image/jpeg`, `image/png`, `image/webp`, and `image/avif` up to 5 MB in memory, streaming directly to Cloudinary when configured (with local `/uploads` disk fallback for offline local dev, and explicit error guard if Cloudinary env vars are missing in `VERCEL=1`).
  2. **Serverless Readiness**: `server/api/index.ts` exports the Express app without calling `app.listen()`, `connectDB()` caches the Mongoose promise across warm invocations, and both `client/vercel.json` and `server/vercel.json` provide SPA and API rewrites.
