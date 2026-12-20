# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Identity & PII Isolation**: Public author profiles live in `/users/{userId}` with zero email/contact fields. Private emails live in `/users/{userId}/private/info` readable and writable exclusively by `request.auth.uid == userId`.
2. **Authorship Integrity**: A post or comment's `authorId` must equal `request.auth.uid` on creation and can never be modified on update.
3. **Draft Privacy**: Draft posts (`status == 'draft'`) can only be read (`get`/`list`), updated, or deleted by their `authorId`. Published posts (`status == 'published'`) are publicly readable.
4. **Master Gate on Subcollections**: Comments and likes can only be created on an existing post whose `status == 'published'`.
5. **Atomic Counters**: Creating a comment must atomically increment parent `posts/{postId}.commentCount` by 1 in the same commit; deleting a comment must atomically decrement it by 1. Creating/deleting a like must atomically adjust `posts/{postId}.likesCount` by +1 / -1.
6. **Immutability & Temporal Integrity**: `createdAt`, `authorId`, `id`, and `postId` are immutable after creation. All `createdAt` / `updatedAt` fields must equal `request.time`.
7. **Strict Boundaries & No Shadow Fields**: Every string field enforces `.size()`, arrays are bounded (`tags.size() <= 5`), IDs match `^[a-zA-Z0-9_\-]+$`, and `hasAll`/`hasOnly`/`affectedKeys().hasOnly()` reject unexpected keys.
8. **Verified Email**: Write operations require `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Spoofed Author ID on Post Create**: `authorId: "victim-uid"` while authenticated as `attacker-uid`. -> `PERMISSION_DENIED`
2. **Ghost / Shadow Field Injection**: Post create includes `isAdmin: true` or `featured: true`. -> `PERMISSION_DENIED`
3. **Invalid ID Poisoning**: Document ID contains spaces, slashes, or exceeds 128 chars. -> `PERMISSION_DENIED`
4. **Unbounded Tags Array**: Post create sends 25 strings in `tags`. -> `PERMISSION_DENIED`
5. **Non-String Tag Element**: Post create sends `tags: [12345]`. -> `PERMISSION_DENIED`
6. **Reading Another User's Private Email**: `get /users/victim/private/info` as `attacker`. -> `PERMISSION_DENIED`
7. **Unverified Email Write**: Write with `email_verified: false`. -> `PERMISSION_DENIED`
8. **Fake Client Timestamp**: Post create sets `createdAt` to a past timestamp instead of `request.time`. -> `PERMISSION_DENIED`
9. **Non-Atomic Comment Creation**: Creating `/posts/{postId}/comments/{c}` without incrementing `commentCount` on parent post. -> `PERMISSION_DENIED`
10. **Commenting on a Draft Post**: Creating a comment under a post whose `status == 'draft'`. -> `PERMISSION_DENIED`
11. **Mutating Another User's Post Content**: Updating `title`/`content` as a non-author. -> `PERMISSION_DENIED`
12. **Value Poisoning on Counter Update**: Updating `likesCount: 99999` instead of `+1` / `-1`. -> `PERMISSION_DENIED`
