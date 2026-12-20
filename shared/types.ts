export const CATEGORIES = [
  'Architecture',
  'Typography',
  'Essays',
  'Design',
  'Engineering',
  'Craft',
  'Field Notes',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type PostStatus = 'draft' | 'published';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  ID_MAX: 128,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  HANDLE_MIN: 2,
  HANDLE_MAX: 32,
  BIO_MAX: 280,
  PHOTO_URL_MAX: 512,
  EMAIL_MAX: 254,
  TITLE_MIN: 3,
  TITLE_MAX: 140,
  SUBTITLE_MAX: 240,
  SLUG_MIN: 2,
  SLUG_MAX: 160,
  CONTENT_MIN: 10,
  CONTENT_MAX: 50000,
  EXCERPT_MAX: 320,
  TAGS_MAX_COUNT: 5,
  TAG_MAX_LEN: 32,
  COMMENT_MIN: 1,
  COMMENT_MAX: 2000,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HANDLE_PATTERN = /^[a-z0-9_]+$/;
export const SLUG_PATTERN = /^[a-z0-9-]+$/;

export interface UserProfile {
  uid: string;
  displayName: string;
  handle: string;
  bio: string;
  photoURL: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  excerpt: string;
  category: Category;
  tags: string[];
  coverImage: string;
  readTimeMinutes: number;
  status: PostStatus;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhotoURL: string;
  likesCount: number;
  commentCount: number;
  lastCommentId: string;
  createdAt: string;
  updatedAt: string;
  likedByMe?: boolean;
  isArchivePreview?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  parentId: string;
  content: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhotoURL: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostFormPayload {
  title: string;
  subtitle: string;
  content: string;
  category: Category;
  tags: string[];
  coverImage: string;
  status: PostStatus;
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const trimmed = base.slice(0, LIMITS.SLUG_MAX);
  return trimmed.length >= LIMITS.SLUG_MIN ? trimmed : `essay-${Date.now().toString(36)}`;
}

export function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(120, Math.ceil(words / 220)));
}

export function extractExcerpt(content: string, subtitle?: string): string {
  if (subtitle && subtitle.trim().length > 0) {
    return subtitle.trim().slice(0, LIMITS.EXCERPT_MAX);
  }
  const plain = content
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= LIMITS.EXCERPT_MAX) return plain;
  return plain.slice(0, LIMITS.EXCERPT_MAX - 1).trimEnd() + '…';
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.length > LIMITS.PHOTO_URL_MAX) return false;
  return url.startsWith('https://') || url.startsWith('/src/assets/');
}

export function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, LIMITS.HANDLE_MAX);
  return cleaned.length >= LIMITS.HANDLE_MIN ? cleaned : `writer_${Date.now().toString(36).slice(-4)}`;
}
