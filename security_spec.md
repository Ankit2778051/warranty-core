# Security Specification — WarrantyCore

## 1. Data Invariants
1. Every document across `pcrs`, `logsheets`, `claims`, `wcrParts`, `deliveryChalans`, and `statusEvents` MUST carry a verified creator UID (`createdBy == request.auth.uid`) and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`).
2. `createdBy` and `createdAt` are immutable once created (`incoming().createdBy == existing().createdBy`, `incoming().createdAt == existing().createdAt`).
3. New records in `pcrs`, `logsheets`, `claims`, `wcrParts`, and `deliveryChalans` MUST start in `status == 'Pending'`.
4. Terminal states (`Approved`, `Rejected`) lock records against further non-admin mutations. Only `isAdmin()` can override a terminal record.
5. `statusEvents` documents are append-only (`allow update, delete: if false;`) so the real-time status audit trail cannot be forged or erased.
6. Document IDs and identifier fields match `^[a-zA-Z0-9_\-]+$` and enforce strict length limits to prevent ID poisoning or Denial-of-Wallet payloads.
7. List queries require `isVerifiedSignedIn()` and enforce `isAdmin() || resource.data.createdBy == request.auth.uid` on the server rules side.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempts to create a `PCR` claiming admin email `ankitrai6395@gmail.com`. -> **PERMISSION_DENIED**
2. **Identity Spoofing on Create**: User `uid_A` creates a `ClaimRecord` with `createdBy: "uid_B"`. -> **PERMISSION_DENIED**
3. **Shadow Field Injection**: User includes an undocumented ghost field `isAdminApproved: true` on `create` or `update`. -> **PERMISSION_DENIED**
4. **State Shortcutting on Create**: User creates a `PcrRecord` directly with `status: "Approved"`. -> **PERMISSION_DENIED**
5. **Client Timestamp Forgery**: User passes a backdated `createdAt` or `updatedAt` instead of `request.time`. -> **PERMISSION_DENIED**
6. **Terminal State Mutation**: Non-admin user attempts to edit `partName` or revert `status` to `"Pending"` after a `WcrPartRecord` is `"Approved"`. -> **PERMISSION_DENIED**
7. **Immutable Creator Tampering**: User attempts to reassign `createdBy` during a `DeliveryChalanRecord` edit. -> **PERMISSION_DENIED**
8. **ID Poisoning**: Client writes to `/pcrs/<200-char-invalid-id!@#>` or uses oversized `serialNumber`. -> **PERMISSION_DENIED**
9. **Value Type Poisoning**: User updates `claimAmount` or `quantity` with a negative number or string `"unlimited"`. -> **PERMISSION_DENIED**
10. **Cross-Tenant List Scraping**: Non-admin user executes an unfiltered `getDocs(collection(db, 'claims'))` without `where('createdBy', '==', uid)`. -> **PERMISSION_DENIED**
11. **Audit Log Tampering**: User attempts to update or delete a `/statusEvents/{eventId}` entry to erase a rejection. -> **PERMISSION_DENIED**
12. **Self-Assigned Admin Escalation**: Non-admin user writes a doc to `/admins/{theirUid}`. -> **PERMISSION_DENIED**
