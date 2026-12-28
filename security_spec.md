# Security Specification (Firestore Rules TDD)

## 1. Data Invariants
1. No unauthenticated or unverified (`email_verified != true`) user may read or write any document.
2. No PROGRES passwords, session tokens, emails, phone numbers, or other sensitive PII are stored in Firestore.
3. `/users/{userId}` can only be accessed (`get`, `create`, `update`, `delete`) by the exact user whose `request.auth.uid == userId`. Collection listing on `/users` is denied.
4. `/users/{userId}/pushSubscriptions/{subscriptionId}` enforces the Master Gate: the parent `/users/{userId}` document must exist and have `ownerId == request.auth.uid`.
5. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must match `request.time`.
6. Every document ID matches `^[a-zA-Z0-9_\-]+$` and has length `<= 128`.
7. Every write validates exact required and allowed keys (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), preventing shadow/ghost fields.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/alice`.
2. **Cross-user read** of `/users/alice` by authenticated user `bob`.
3. **Unverified email write** (`email_verified: false`) to `/users/alice`.
4. **Identity spoofing** on create: `/users/alice` with `ownerId: "bob"`.
5. **Shadow/ghost field injection**: `/users/alice` create containing `isAdmin: true`.
6. **PROGRES credential leak attempt**: `/users/alice` update containing `progresToken: "..."`.
7. **Invalid enum value**: `/users/alice` with `theme: "neon-purple"` or `lang: "xx"`.
8. **Immutable field tampering**: updating `ownerId` or `createdAt` on `/users/alice`.
9. **Client-forged timestamp**: creating `/users/alice` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **ID poisoning**: creating `/users/alice/pushSubscriptions/bad$id!...` or 1.5KB ID string.
11. **SSRF/non-HTTPS push endpoint**: creating a subscription with `endpoint: "http://127.0.0.1/hook"`.
12. **Blanket list scraping**: listing `/users` collection or listing `/users/alice/pushSubscriptions` as `bob`.

## 3. Red Team Audit Outcomes
- `hasAll` + `hasOnly` enforced in create checks.
- `isValidUserPreferences` / `isValidPushSubscription` wrap every `create` and `update`.
- `allow list` on `/users` is denied; `allow list` on `pushSubscriptions` enforces `resource.data.ownerId == request.auth.uid` and parent ownership.
- Zero reliance on client filtering or custom auth claims.
