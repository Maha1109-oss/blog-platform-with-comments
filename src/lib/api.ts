import type { Category, Comment, Post, PostFormPayload, UserProfile } from '../../shared/types.ts';
import { getIdTokenOrNull } from './firebase.ts';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = false,
): Promise<T> {
  const token = await getIdTokenOrNull();
  if (requireAuth && !token) {
    throw new ApiError(401, 'Please sign in to perform this action.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // ignore parse failure
    }
    throw new ApiError(res.status, message);
  }

  return (await res.json()) as T;
}

export async function fetchPosts(params?: {
  category?: Category | 'All';
  q?: string;
  mine?: boolean;
}): Promise<Post[]> {
  const search = new URLSearchParams();
  if (params?.category && params.category !== 'All') search.set('category', params.category);
  if (params?.q && params.q.trim()) search.set('q', params.q.trim());
  if (params?.mine) search.set('mine', 'true');
  const qs = search.toString();
  const res = await apiFetch<{ posts: Post[] }>(
    `/api/posts${qs ? `?${qs}` : ''}`,
    { method: 'GET' },
    Boolean(params?.mine),
  );
  return res.posts;
}

export async function fetchPostById(id: string): Promise<Post> {
  const res = await apiFetch<{ post: Post }>(`/api/posts/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
  return res.post;
}

export async function createPost(payload: PostFormPayload): Promise<Post> {
  const res = await apiFetch<{ post: Post }>(
    '/api/posts',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  );
  return res.post;
}

export async function updatePost(id: string, payload: PostFormPayload): Promise<Post> {
  const res = await apiFetch<{ post: Post }>(
    `/api/posts/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  );
  return res.post;
}

export async function deletePost(id: string): Promise<void> {
  await apiFetch(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
}

export async function togglePostLike(id: string): Promise<{ liked: boolean; likesCount: number }> {
  return apiFetch<{ liked: boolean; likesCount: number }>(
    `/api/posts/${encodeURIComponent(id)}/like`,
    { method: 'POST' },
    true,
  );
}

export async function fetchComments(postId: string): Promise<Comment[]> {
  const res = await apiFetch<{ comments: Comment[] }>(
    `/api/posts/${encodeURIComponent(postId)}/comments`,
    { method: 'GET' },
  );
  return res.comments;
}

export async function createComment(
  postId: string,
  content: string,
  parentId = '',
): Promise<{ comment: Comment; commentCount: number }> {
  return apiFetch<{ comment: Comment; commentCount: number }>(
    `/api/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    },
    true,
  );
}

export async function updateComment(
  postId: string,
  commentId: string,
  content: string,
): Promise<Comment> {
  const res = await apiFetch<{ comment: Comment }>(
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ content }),
    },
    true,
  );
  return res.comment;
}

export async function deleteComment(
  postId: string,
  commentId: string,
): Promise<{ commentCount: number }> {
  return apiFetch<{ commentCount: number }>(
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE' },
    true,
  );
}

export async function fetchMyProfile(): Promise<UserProfile> {
  return apiFetch<UserProfile>('/api/users/me', { method: 'GET' }, true);
}

export async function updateMyProfile(payload: {
  displayName: string;
  handle: string;
  bio: string;
  photoURL: string;
}): Promise<UserProfile> {
  return apiFetch<UserProfile>(
    '/api/users/me',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  );
}

export async function seedStarterArchive(): Promise<{ seeded: number }> {
  return apiFetch<{ seeded: number }>('/api/seed', { method: 'POST' }, true);
}
