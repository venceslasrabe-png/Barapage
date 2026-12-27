# Security Specification — Bara Page Firestore Rules

## 1. Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
2. `users/{userId}` holds PII (`email`) and may only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and whose email is verified (`request.auth.token.email_verified == true`).
3. `users/{userId}/preferences/{prefId}` inherits ownership strictly from the parent `users/{userId}` document via `get()` (Master Gate) and requires `ownerId == request.auth.uid == userId`.
4. All document IDs are hardened with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
5. All timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
6. No `allow list` rules exist on `users` or `preferences` to prevent enumeration/scraping.
7. Immutable identity/creation fields (`uid`, `ownerId`, `createdAt`) cannot change on update.

## 2. The "Dirty Dozen" Payloads (all must return PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice`.
2. Unauthenticated write to `/users/alice`.
3. Cross-user read: Bob reads `/users/alice` (PII leak attempt).
4. Cross-user create: Bob creates `/users/alice` with `uid: "alice"`.
5. Identity spoofing: Alice creates `/users/alice` with `uid: "bob"`.
6. Shadow field injection: Alice creates `/users/alice` with extra field `isAdmin: true`.
7. Unverified email write: Alice (`email_verified: false`) writes `/users/alice`.
8. Client timestamp spoofing: Alice writes `createdAt: Timestamp(2020-01-01)`.
9. Oversized string poisoning: Alice writes `displayName` of 5000 chars.
10. ID poisoning: Alice writes `/users/<1500-char-id>`.
11. Orphaned preference: Alice writes `/users/alice/preferences/default` without parent `/users/alice` existing.
12. Immutable field mutation: Alice updates `/users/alice` changing `uid` or `createdAt`.
