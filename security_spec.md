# Security Specification & Threat Model — Tablecraft

## 1. Data Invariants
1. Every restaurant document has a permanent `restaurantId` and `ownerId` tied to a verified Firebase Auth UID.
2. Users can only read/write their own `/users/{userId}` document (PII isolated).
3. All subcollections under `/restaurants/{restaurantId}/...` derive access strictly from the parent restaurant document's `ownerId` (Master Gate), or verified admin role.
4. No user can self-assign `plan: 'agency'` or admin privileges or alter `status: 'suspended'`.
5. `createdAt` must equal `request.time` on creation and remain immutable; `updatedAt` must equal `request.time` on update.
6. All document IDs match `^[a-zA-Z0-9_\-]+$` and are at most 128 characters.
7. Every string and numeric field enforces strict type and upper-bound size limits.
8. `activity_logs` are append-only (no client update/delete).
9. `contact_inquiries` allow validated public `create` only, with `read`/`update`/`delete` restricted to verified admins.
10. All `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid` or parent ownership/admin check.
11. Published/rejected workflow transitions require explicit owner or admin authorization; no shadow fields are permitted.
12. `GEMINI_API_KEY`, `META_APP_SECRET`, and `STRIPE_SECRET_KEY` live exclusively in server-side `process.env`.

## 2. Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. **Cross-tenant restaurant read**: User B attempts `get /restaurants/rest-A`.
2. **Identity spoofing on create**: User A creates `/restaurants/rest-X` with `ownerId: "user-B"`.
3. **Self-promotion to suspended->active**: Suspended user updates own `status` to `"active"`.
4. **Shadow field injection**: User A adds `isAdmin: true` to `/users/{uid}`.
5. **Email spoofing**: Unverified token (`email_verified: false`) with admin email attempts `list /users`.
6. **Subcollection orphan write**: User A writes to `/restaurants/rest-B/menus/m1`.
7. **Timestamp forgery**: Client submits `createdAt: "2020-01-01"` instead of `request.time`.
8. **ID poisoning**: Client attempts create at `/restaurants/a$b!c...200chars`.
9. **Activity log tampering**: User A attempts `delete /restaurants/rest-A/activity_logs/log1`.
10. **PII blanket list**: Authenticated non-admin runs `list /users`.
11. **Public contact scraping**: Non-admin runs `list /contact_inquiries`.
12. **Value poisoning on design update**: User A sends `caption` exceeding 2200 characters.
