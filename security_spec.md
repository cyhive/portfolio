# Security Specification — Kinoframe Video Editor Portfolio

## 1. Data Invariants
1. Public visitors can only READ `/site/profile`, `/videos`, `/services`, and `/testimonials`. They can never mutate them.
2. Public visitors can CREATE `/inquiries/{inquiryId}` only with valid field keys, strict length bounds, email pattern match, `status == 'new'`, and server timestamps (`request.time`). They can never `get`, `list`, `update`, or `delete` any inquiry (strict PII isolation).
3. Only a verified admin (`request.auth != null && request.auth.token.email_verified == true` matching the bootstrapped owner email `mailtoashik2012@gmail.com` or possessing an `/admins/$(request.auth.uid)` record) may write to `/site/profile`, `/videos`, `/services`, `/testimonials`, `/admins`, or read/update/delete `/inquiries`.
4. Every document write enforces strict `hasAll` + `hasOnly` key validation on create and `affectedKeys().hasOnly(...)` on update, plus immutable `createdAt` and server-verified `updatedAt == request.time`.
5. Every document ID path variable is validated with `isValidId()` (`^[a-zA-Z0-9_-]+$`, max length 128).
6. No shadow fields, oversized strings, or unverified email spoofing can bypass any rule.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated video create** — `{ title: "Hack", ... }` without auth -> `PERMISSION_DENIED`.
2. **Non-admin user updating site profile** — Signed-in verified user with unrelated email updates `/site/profile` -> `PERMISSION_DENIED`.
3. **Spoofed unverified admin email** — `email: "mailtoashik2012@gmail.com"`, `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow field on inquiry create** — Valid inquiry + `{ isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Inquiry status shortcut on create** — Valid inquiry with `status: "replied"` instead of `"new"` -> `PERMISSION_DENIED`.
6. **Public PII scrape on inquiries** — Unauthenticated or non-admin `get` / `list` on `/inquiries` -> `PERMISSION_DENIED`.
7. **Oversized message payload (DoW)** — Inquiry `message` with 5,000 characters -> `PERMISSION_DENIED`.
8. **Malformed email in inquiry** — `email: "not-an-email"` -> `PERMISSION_DENIED`.
9. **Client-forged timestamp on create** — Inquiry or video with `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Immutable createdAt mutation** — Admin updating video `createdAt` field -> `PERMISSION_DENIED`.
11. **ID poisoning attack** — Creating `/videos/` with 200-char ID or invalid characters (`../evil`) -> `PERMISSION_DENIED`.
12. **Self-assigned admin escalation** — Non-admin creating `/admins/{theirUid}` -> `PERMISSION_DENIED`.
