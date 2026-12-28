# Security Spec — LavoFlow Firestore Rules (Phase 0 TDD)

## 1. Data Invariants
1. **Station Isolation (Master Gate)**: No user may read or write any document under `/stations/{stationId}/...` unless they hold an `ACTIVE` membership document in `/stations/{stationId}/members/{request.auth.uid}`.
2. **Owner Bootstrapping Integrity**: A user can only create a `members/{uid}` document as `OWNER` if the parent station created in the same batch (`getAfter`) has `ownerId == request.auth.uid`.
3. **PII Isolation**: User email and phone in `/users/{userId}/private/info` are strictly accessible only to `request.auth.uid == userId`.
4. **Immutable Audit Trail**: `washOrders/{orderId}/events/{eventId}` and `payments/{paymentId}` cannot be updated or deleted by any client role.
5. **Financial Integrity**: All monetary amounts (`basePriceXof`, `subtotalXof`, `discountXof`, `totalXof`, `amountPaidXof`, `amountXof`, `openingAmountXof`, `totalCollectedXof`) must be non-negative integers (`is int && >= 0`).
6. **Terminal State Protection**: Once a `washOrder.status` is `DELIVERED` or `CANCELLED`, non-payment operational status transitions are blocked.
7. **Verified Identity & Strict Timestamps**: All writes require `request.auth.token.email_verified == true` and enforce `createdAt == request.time` / `updatedAt == request.time`.
8. **Size & Key Guarding**: All document IDs match `^[a-zA-Z0-9_\-]+$` (≤ 128 chars), all strings enforce `.size()`, all arrays enforce `.size() <= MAX`, and all writes enforce `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Station Read**: User B attempts `GET /stations/stationA/washOrders/ord1` without membership in `stationA`.
2. **Role Escalation (Self-Admin)**: A `WASHER` attempts `PATCH /stations/s1/members/washerUid` with `{ "role": "OWNER" }`.
3. **Shadow Field Injection**: Owner sends `POST /stations/s1/services/srv1` with extra `"isVerified": true`.
4. **Unverified Email Spoof**: Request with matching email string but `email_verified: false` attempts to write a station.
5. **PII Snooping**: User B attempts `GET /users/userA/private/info`.
6. **ID Poisoning**: Attacker creates `/stations/s1/customers/` with a 1500-char ID or invalid characters (`../bad`).
7. **Negative Payment Fraud**: Receptionist creates a `payment` with `{ "amountXof": -5000 }`.
8. **Audit Log Tampering**: Manager attempts `DELETE /stations/s1/washOrders/ord1/events/evt1`.
9. **Terminal Status Reopen**: Washer attempts to update a `DELIVERED` wash order back to `QUEUED`.
10. **Blanket Query Scraping**: Signed-in non-member runs `LIST /stations` without `ownerId == request.auth.uid`.
11. **Timestamp Forgery**: Client attempts `POST /stations/s1/washOrders/ord1` with backdated `createdAt`.
12. **Array Overflow DoS**: Client pushes 50 items into `servicesSnapshot` or `skillServiceIds`.
