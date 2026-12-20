import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  CATEGORIES,
  ID_PATTERN,
  HANDLE_PATTERN,
  LIMITS,
  estimateReadTime,
  extractExcerpt,
  isSafeImageUrl,
  sanitizeHandle,
  slugify,
  type Comment,
  type Post,
  type UserProfile,
} from './shared/types.ts';
import { SEED_ESSAYS } from './shared/editorialSeed.ts';
import { optionalAuth, requireAuth } from './server/auth.ts';
import {
  FirestoreRestError,
  commitFirestoreWrites,
  docResourceName,
  getFirestoreDoc,
  runFirestoreQuery,
  toFirestoreFields,
  type WriteOperation,
} from './server/firestoreRest.ts';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for AI Studio iframe hosting
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Input validation schemas synchronized with firebase-blueprint.json
const PostInputSchema = z.object({
  title: z.string().trim().min(LIMITS.TITLE_MIN).max(LIMITS.TITLE_MAX),
  subtitle: z.string().trim().max(LIMITS.SUBTITLE_MAX).default(''),
  content: z.string().trim().min(LIMITS.CONTENT_MIN).max(LIMITS.CONTENT_MAX),
  category: z.enum(CATEGORIES),
  tags: z
    .array(z.string().trim().min(1).max(LIMITS.TAG_MAX_LEN))
    .max(LIMITS.TAGS_MAX_COUNT)
    .default([]),
  coverImage: z
    .string()
    .trim()
    .max(LIMITS.PHOTO_URL_MAX)
    .refine(isSafeImageUrl, 'Cover image URL must start with https:// or /src/assets/.')
    .default(''),
  status: z.enum(['draft', 'published']).default('published'),
});

const CommentInputSchema = z.object({
  content: z.string().trim().min(LIMITS.COMMENT_MIN).max(LIMITS.COMMENT_MAX),
  parentId: z
    .string()
    .trim()
    .max(LIMITS.ID_MAX)
    .refine((v) => v === '' || ID_PATTERN.test(v), 'Invalid parent comment ID.')
    .default(''),
});

const CommentUpdateSchema = z.object({
  content: z.string().trim().min(LIMITS.COMMENT_MIN).max(LIMITS.COMMENT_MAX),
});

const ProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(LIMITS.DISPLAY_NAME_MIN).max(LIMITS.DISPLAY_NAME_MAX),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .min(LIMITS.HANDLE_MIN)
    .max(LIMITS.HANDLE_MAX)
    .refine((v) => HANDLE_PATTERN.test(v), 'Handle may only contain lowercase letters, numbers, and underscores.'),
  bio: z.string().trim().max(LIMITS.BIO_MAX).default(''),
  photoURL: z
    .string()
    .trim()
    .max(LIMITS.PHOTO_URL_MAX)
    .refine(isSafeImageUrl, 'Photo URL must be an https:// URL.')
    .default(''),
});

function handleApiError(res: Response, err: unknown): void {
  if (err instanceof z.ZodError) {
    res.status(400).json({
      error: err.issues[0]?.message || 'Invalid request data.',
      issues: err.issues,
    });
    return;
  }
  if (err instanceof FirestoreRestError) {
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    const message =
      status === 403
        ? 'You do not have permission to perform this action.'
        : status === 404
          ? 'The requested resource could not be found.'
          : err.message;
    res.status(status).json({ error: message });
    return;
  }
  console.error('API Error:', err);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
}

function validateIdParam(id: unknown): string | null {
  if (typeof id !== 'string') return null;
  if (id.length < 1 || id.length > LIMITS.ID_MAX) return null;
  if (!ID_PATTERN.test(id)) return null;
  return id;
}

async function ensureUserProfile(
  uid: string,
  email: string,
  name: string,
  picture: string,
  idToken: string,
): Promise<UserProfile> {
  const existing = await getFirestoreDoc<UserProfile>(`users/${uid}`, idToken);
  if (existing) return existing;

  const fallbackName = (name || email.split('@')[0] || 'Writer').trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
  const handle = sanitizeHandle((email.split('@')[0] || fallbackName) + '_' + uid.slice(0, 4));
  const safePhoto = isSafeImageUrl(picture) ? picture : '';

  const writes: WriteOperation[] = [
    {
      update: {
        name: docResourceName(`users/${uid}`),
        fields: toFirestoreFields({
          uid,
          displayName: fallbackName,
          handle,
          bio: '',
          photoURL: safePhoto,
        }),
      },
      currentDocument: { exists: false },
      updateTransforms: [
        { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
        { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
      ],
    },
    {
      update: {
        name: docResourceName(`users/${uid}/private/info`),
        fields: toFirestoreFields({
          email: email.slice(0, LIMITS.EMAIL_MAX),
        }),
      },
      updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
    },
  ];

  await commitFirestoreWrites(writes, idToken);
  return {
    uid,
    displayName: fallbackName,
    handle,
    bio: '',
    photoURL: safePhoto,
    email,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// ---------- Health Check ----------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'folio-api', timestamp: new Date().toISOString() });
});

// ---------- User Profile Endpoints ----------
app.get('/api/users/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const profile = await ensureUserProfile(user.uid, user.email, user.name, user.picture, user.idToken);
    const priv = await getFirestoreDoc<{ email: string }>(`users/${user.uid}/private/info`, user.idToken);
    res.json({
      ...profile,
      email: priv?.email || user.email,
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.put('/api/users/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const parsed = ProfileUpdateSchema.parse(req.body);
    const existing = await getFirestoreDoc<UserProfile>(`users/${user.uid}`, user.idToken);

    const writes: WriteOperation[] = [
      existing
        ? {
            update: {
              name: docResourceName(`users/${user.uid}`),
              fields: toFirestoreFields({
                displayName: parsed.displayName,
                handle: parsed.handle,
                bio: parsed.bio,
                photoURL: parsed.photoURL,
              }),
            },
            updateMask: { fieldPaths: ['displayName', 'handle', 'bio', 'photoURL'] },
            updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
          }
        : {
            update: {
              name: docResourceName(`users/${user.uid}`),
              fields: toFirestoreFields({
                uid: user.uid,
                displayName: parsed.displayName,
                handle: parsed.handle,
                bio: parsed.bio,
                photoURL: parsed.photoURL,
              }),
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
    ];

    await commitFirestoreWrites(writes, user.idToken);
    const updated = await getFirestoreDoc<UserProfile>(`users/${user.uid}`, user.idToken);
    res.json({ ...updated, email: user.email });
  } catch (err) {
    handleApiError(res, err);
  }
});

// ---------- Posts REST Endpoints ----------
app.get('/api/posts', optionalAuth, async (req: Request, res: Response) => {
  try {
    const mine = req.query.mine === 'true';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const rawLimit = Number(req.query.limit ?? 50);
    const limitCount = Number.isFinite(rawLimit) ? Math.max(1, Math.min(100, rawLimit)) : 50;

    let posts: Post[] = [];

    if (mine) {
      if (!req.authUser) {
        res.status(401).json({ error: 'Sign in to view your drafts and essays.' });
        return;
      }
      posts = await runFirestoreQuery<Post>(
        {
          from: [{ collectionId: 'posts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'authorId' },
              op: 'EQUAL',
              value: { stringValue: req.authUser.uid },
            },
          },
          limit: limitCount,
        },
        '',
        req.authUser.idToken,
      );
    } else {
      posts = await runFirestoreQuery<Post>(
        {
          from: [{ collectionId: 'posts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          limit: limitCount,
        },
        '',
        req.authUser?.idToken,
      );
    }

    if (category && category !== 'All') {
      posts = posts.filter((p) => p.category === category);
    }
    if (q) {
      posts = posts.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }

    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ posts });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.get('/api/posts/:id', optionalAuth, async (req: Request, res: Response) => {
  try {
    const postId = validateIdParam(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post ID.' });
      return;
    }

    const post = await getFirestoreDoc<Post>(`posts/${postId}`, req.authUser?.idToken);
    if (!post) {
      res.status(404).json({ error: 'Essay not found.' });
      return;
    }

    let likedByMe = false;
    if (req.authUser) {
      const likeDoc = await getFirestoreDoc(`posts/${postId}/likes/${req.authUser.uid}`, req.authUser.idToken);
      likedByMe = likeDoc !== null;
    }

    res.json({ post: { ...post, likedByMe } });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.post('/api/posts', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const parsed = PostInputSchema.parse(req.body);
    const profile = await ensureUserProfile(user.uid, user.email, user.name, user.picture, user.idToken);

    const postId = `${slugify(parsed.title).slice(0, 40)}-${crypto.randomBytes(4).toString('hex')}`;
    const slug = slugify(parsed.title);
    const excerpt = extractExcerpt(parsed.content, parsed.subtitle);
    const readTimeMinutes = estimateReadTime(parsed.content);
    const normalizedTags = Array.from(new Set(parsed.tags.map((t) => t.toLowerCase()))).slice(
      0,
      LIMITS.TAGS_MAX_COUNT,
    );

    const data = {
      id: postId,
      title: parsed.title,
      subtitle: parsed.subtitle,
      slug,
      content: parsed.content,
      excerpt,
      category: parsed.category,
      tags: normalizedTags,
      coverImage: parsed.coverImage,
      readTimeMinutes,
      status: parsed.status,
      authorId: user.uid,
      authorName: profile.displayName,
      authorHandle: profile.handle,
      authorPhotoURL: profile.photoURL,
      likesCount: 0,
      commentCount: 0,
      lastCommentId: '',
    };

    await commitFirestoreWrites(
      [
        {
          update: {
            name: docResourceName(`posts/${postId}`),
            fields: toFirestoreFields(data),
          },
          currentDocument: { exists: false },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
      user.idToken,
    );

    const created = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    res.status(201).json({ post: created });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.put('/api/posts/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const postId = validateIdParam(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post ID.' });
      return;
    }

    const parsed = PostInputSchema.parse(req.body);
    const existingPost = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    if (!existingPost) {
      res.status(404).json({ error: 'Essay not found.' });
      return;
    }
    if (existingPost.authorId !== user.uid) {
      res.status(403).json({ error: 'You can only edit your own essays.' });
      return;
    }

    const profile = await ensureUserProfile(user.uid, user.email, user.name, user.picture, user.idToken);
    const slug = slugify(parsed.title);
    const excerpt = extractExcerpt(parsed.content, parsed.subtitle);
    const readTimeMinutes = estimateReadTime(parsed.content);
    const normalizedTags = Array.from(new Set(parsed.tags.map((t) => t.toLowerCase()))).slice(
      0,
      LIMITS.TAGS_MAX_COUNT,
    );

    const updates = {
      title: parsed.title,
      subtitle: parsed.subtitle,
      slug,
      content: parsed.content,
      excerpt,
      category: parsed.category,
      tags: normalizedTags,
      coverImage: parsed.coverImage,
      readTimeMinutes,
      status: parsed.status,
      authorName: profile.displayName,
      authorHandle: profile.handle,
      authorPhotoURL: profile.photoURL,
    };

    await commitFirestoreWrites(
      [
        {
          update: {
            name: docResourceName(`posts/${postId}`),
            fields: toFirestoreFields(updates),
          },
          updateMask: { fieldPaths: Object.keys(updates) },
          updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
        },
      ],
      user.idToken,
    );

    const updated = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    res.json({ post: updated });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.delete('/api/posts/:id', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const postId = validateIdParam(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post ID.' });
      return;
    }

    const existingPost = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    if (!existingPost) {
      res.status(404).json({ error: 'Essay not found.' });
      return;
    }
    if (existingPost.authorId !== user.uid) {
      res.status(403).json({ error: 'You can only delete your own essays.' });
      return;
    }

    await commitFirestoreWrites([{ delete: docResourceName(`posts/${postId}`) }], user.idToken);
    res.json({ deleted: true, id: postId });
  } catch (err) {
    handleApiError(res, err);
  }
});

// ---------- Atomic Post Like Toggle ----------
app.post('/api/posts/:id/like', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const postId = validateIdParam(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post ID.' });
      return;
    }

    const post = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published essay not found.' });
      return;
    }

    const likePath = `posts/${postId}/likes/${user.uid}`;
    const existingLike = await getFirestoreDoc(likePath, user.idToken);

    if (existingLike) {
      await commitFirestoreWrites(
        [
          { delete: docResourceName(likePath) },
          {
            update: {
              name: docResourceName(`posts/${postId}`),
              fields: toFirestoreFields({ likesCount: Math.max(0, post.likesCount - 1) }),
            },
            updateMask: { fieldPaths: ['likesCount'] },
          },
        ],
        user.idToken,
      );
      res.json({ liked: false, likesCount: Math.max(0, post.likesCount - 1) });
    } else {
      await commitFirestoreWrites(
        [
          {
            update: {
              name: docResourceName(likePath),
              fields: toFirestoreFields({ userId: user.uid, postId }),
            },
            currentDocument: { exists: false },
            updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
          },
          {
            update: {
              name: docResourceName(`posts/${postId}`),
              fields: toFirestoreFields({ likesCount: post.likesCount + 1 }),
            },
            updateMask: { fieldPaths: ['likesCount'] },
          },
        ],
        user.idToken,
      );
      res.json({ liked: true, likesCount: post.likesCount + 1 });
    }
  } catch (err) {
    handleApiError(res, err);
  }
});

// ---------- Comments REST Endpoints ----------
app.get('/api/posts/:id/comments', optionalAuth, async (req: Request, res: Response) => {
  try {
    const postId = validateIdParam(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post ID.' });
      return;
    }

    const comments = await runFirestoreQuery<Comment>(
      {
        from: [{ collectionId: 'comments' }],
        limit: 100,
      },
      `posts/${postId}`,
      req.authUser?.idToken,
    );

    comments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    res.json({ comments });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.post('/api/posts/:id/comments', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const postId = validateIdParam(req.params.id);
    if (!postId) {
      res.status(400).json({ error: 'Invalid post ID.' });
      return;
    }

    const parsed = CommentInputSchema.parse(req.body);
    const post = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    if (!post || post.status !== 'published') {
      res.status(404).json({ error: 'Published essay not found.' });
      return;
    }

    const profile = await ensureUserProfile(user.uid, user.email, user.name, user.picture, user.idToken);
    const commentId = `cmt_${crypto.randomBytes(6).toString('hex')}`;

    await commitFirestoreWrites(
      [
        {
          update: {
            name: docResourceName(`posts/${postId}/comments/${commentId}`),
            fields: toFirestoreFields({
              id: commentId,
              postId,
              parentId: parsed.parentId,
              content: parsed.content,
              authorId: user.uid,
              authorName: profile.displayName,
              authorHandle: profile.handle,
              authorPhotoURL: profile.photoURL,
            }),
          },
          currentDocument: { exists: false },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
        {
          update: {
            name: docResourceName(`posts/${postId}`),
            fields: toFirestoreFields({
              commentCount: post.commentCount + 1,
              lastCommentId: commentId,
            }),
          },
          updateMask: { fieldPaths: ['commentCount', 'lastCommentId'] },
        },
      ],
      user.idToken,
    );

    const created = await getFirestoreDoc<Comment>(`posts/${postId}/comments/${commentId}`, user.idToken);
    res.status(201).json({ comment: created, commentCount: post.commentCount + 1 });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.put('/api/posts/:id/comments/:commentId', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const postId = validateIdParam(req.params.id);
    const commentId = validateIdParam(req.params.commentId);
    if (!postId || !commentId) {
      res.status(400).json({ error: 'Invalid post or comment ID.' });
      return;
    }

    const parsed = CommentUpdateSchema.parse(req.body);
    const existingComment = await getFirestoreDoc<Comment>(
      `posts/${postId}/comments/${commentId}`,
      user.idToken,
    );
    if (!existingComment) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (existingComment.authorId !== user.uid) {
      res.status(403).json({ error: 'You can only edit your own comments.' });
      return;
    }

    await commitFirestoreWrites(
      [
        {
          update: {
            name: docResourceName(`posts/${postId}/comments/${commentId}`),
            fields: toFirestoreFields({ content: parsed.content }),
          },
          updateMask: { fieldPaths: ['content'] },
          updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
        },
      ],
      user.idToken,
    );

    const updated = await getFirestoreDoc<Comment>(`posts/${postId}/comments/${commentId}`, user.idToken);
    res.json({ comment: updated });
  } catch (err) {
    handleApiError(res, err);
  }
});

app.delete('/api/posts/:id/comments/:commentId', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const postId = validateIdParam(req.params.id);
    const commentId = validateIdParam(req.params.commentId);
    if (!postId || !commentId) {
      res.status(400).json({ error: 'Invalid post or comment ID.' });
      return;
    }

    const post = await getFirestoreDoc<Post>(`posts/${postId}`, user.idToken);
    const existingComment = await getFirestoreDoc<Comment>(
      `posts/${postId}/comments/${commentId}`,
      user.idToken,
    );
    if (!post || !existingComment) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    if (existingComment.authorId !== user.uid && post.authorId !== user.uid) {
      res.status(403).json({ error: 'You do not have permission to delete this comment.' });
      return;
    }

    const nextCount = Math.max(0, post.commentCount - 1);
    await commitFirestoreWrites(
      [
        { delete: docResourceName(`posts/${postId}/comments/${commentId}`) },
        {
          update: {
            name: docResourceName(`posts/${postId}`),
            fields: toFirestoreFields({
              commentCount: nextCount,
              lastCommentId: commentId,
            }),
          },
          updateMask: { fieldPaths: ['commentCount', 'lastCommentId'] },
        },
      ],
      user.idToken,
    );

    res.json({ deleted: true, commentId, commentCount: nextCount });
  } catch (err) {
    handleApiError(res, err);
  }
});

// ---------- Explicit One-Time Starter Archive Seeding ----------
app.post('/api/seed', requireAuth, async (req: Request, res: Response) => {
  try {
    const user = req.authUser!;
    const profile = await ensureUserProfile(user.uid, user.email, user.name, user.picture, user.idToken);

    let createdCount = 0;
    for (const essay of SEED_ESSAYS) {
      const existing = await getFirestoreDoc<Post>(`posts/${essay.id}`, user.idToken);
      if (existing) continue;

      const data = {
        id: essay.id,
        title: essay.title,
        subtitle: essay.subtitle,
        slug: slugify(essay.title),
        content: essay.content,
        excerpt: extractExcerpt(essay.content, essay.subtitle),
        category: essay.category,
        tags: essay.tags,
        coverImage: essay.coverImage,
        readTimeMinutes: estimateReadTime(essay.content),
        status: 'published',
        authorId: user.uid,
        authorName: profile.displayName,
        authorHandle: profile.handle,
        authorPhotoURL: profile.photoURL,
        likesCount: 0,
        commentCount: 0,
        lastCommentId: '',
      };

      await commitFirestoreWrites(
        [
          {
            update: {
              name: docResourceName(`posts/${essay.id}`),
              fields: toFirestoreFields(data),
            },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ],
        user.idToken,
      );
      createdCount += 1;
    }

    res.json({ seeded: createdCount });
  } catch (err) {
    handleApiError(res, err);
  }
});

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Folio server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
