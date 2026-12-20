/**
 * Security Rule Verification Scenarios (Payload-First TDD)
 * Documents expected PERMISSION_DENIED outcomes for the Dirty Dozen payloads
 * defined in security_spec.md.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Spoofed authorId on post create',
    path: '/posts/post-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().authorId == request.auth.uid rejects mismatched UIDs.',
  },
  {
    id: 2,
    name: 'Shadow field injection (isAdmin: true)',
    path: '/posts/post-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'keys().hasOnly([...]) strictly rejects unknown keys.',
  },
  {
    id: 3,
    name: 'Invalid document ID poisoning',
    path: '/posts/bad id with spaces',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId(postId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars.',
  },
  {
    id: 4,
    name: 'Unbounded tags array (>5 items)',
    path: '/posts/post-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidTags caps tags.size() <= 5.',
  },
  {
    id: 5,
    name: 'Non-string tag element',
    path: '/posts/post-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidTags validates tags[0] is string.',
  },
  {
    id: 6,
    name: 'Reading another user private email',
    path: '/users/victim/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'allow get checks isOwner(userId).',
  },
  {
    id: 7,
    name: 'Unverified email write',
    path: '/posts/post-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isVerified() requires request.auth.token.email_verified == true.',
  },
  {
    id: 8,
    name: 'Spoofed client timestamp',
    path: '/posts/post-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().createdAt == request.time enforces server timestamps.',
  },
  {
    id: 9,
    name: 'Non-atomic comment creation',
    path: '/posts/post-1/comments/c-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'getAfter checks commentCount + 1 and lastCommentId == commentId.',
  },
  {
    id: 10,
    name: 'Commenting on a draft post',
    path: '/posts/draft-1/comments/c-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isPostPublished(postId) blocks comments on drafts.',
  },
  {
    id: 11,
    name: 'Mutating another user post content',
    path: '/posts/post-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Action 1 checks existing().authorId == request.auth.uid.',
  },
  {
    id: 12,
    name: 'Standalone likesCount / commentCount tampering',
    path: '/posts/post-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'Actions 2 & 3 require existsAfter/!existsAfter proof on the paired doc.',
  },
];
