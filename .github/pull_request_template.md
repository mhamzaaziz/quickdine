## Summary
<!-- Briefly describe what this PR implements or fixes -->

## Linked Scope
- [ ] Backend API / Models / Services
- [ ] Frontend React UI / Dashboards
- [ ] Database Seed / Migration
- [ ] Deployment / Config (`vercel.json`, env)

## Security & Business-Rule Checklist
- [ ] **Password safety**: `User` queries and serialized responses never expose `password` (`select: false` + `toJSON` transform).
- [ ] **RBAC enforced**: Routes verify JWT (`authenticate`) and role (`authorize('owner' | 'admin')`) plus resource ownership.
- [ ] **Unapproved restaurant guard**: Booking creation blocks `pending` and `rejected` restaurants (`403 RESTAURANT_NOT_APPROVED`).
- [ ] **Anti-overbooking**: Slot availability and `SlotLedger` atomic seat reservations prevent concurrent overbooking (`409 INSUFFICIENT_SEATS`).
- [ ] **Uploads validated**: Multer enforces image MIME types and 5 MB size cap before Cloudinary upload.

## Verification
- [ ] `npm run lint` passes (backend + frontend TypeScript)
- [ ] `npm test` passes (integration tests)
- [ ] `npm run build` succeeds for both `server` and `client`
