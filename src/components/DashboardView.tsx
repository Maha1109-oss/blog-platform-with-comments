import { useState, useMemo } from 'react';
import { PenLine, Pencil, Trash2, Eye } from 'lucide-react';
import type { Post, UserProfile } from '../../shared/types.ts';
import { ConfirmModal } from './ConfirmModal.tsx';

interface DashboardViewProps {
  user: UserProfile | null;
  posts: Post[];
  loading: boolean;
  seeding: boolean;
  onSignIn: () => void;
  onStartWrite: () => void;
  onOpenPost: (post: Post) => void;
  onEditPost: (post: Post) => void;
  onDeletePost: (post: Post) => Promise<void>;
  onTogglePublish: (post: Post) => Promise<void>;
  onOpenProfile: () => void;
  onSeedArchive: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function DashboardView({
  user,
  posts,
  loading,
  seeding,
  onSignIn,
  onStartWrite,
  onOpenPost,
  onEditPost,
  onDeletePost,
  onTogglePublish,
  onOpenProfile,
  onSeedArchive,
}: DashboardViewProps) {
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [pendingDelete, setPendingDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === 'published').length;
    const drafts = posts.length - published;
    const likes = posts.reduce((acc, p) => acc + p.likesCount, 0);
    const comments = posts.reduce((acc, p) => acc + p.commentCount, 0);
    return { total: posts.length, published, drafts, likes, comments };
  }, [posts]);

  const filtered = useMemo(() => {
    if (filter === 'all') return posts;
    return posts.filter((p) => p.status === filter);
  }, [posts, filter]);

  if (!user) {
    return (
      <main className="max-w-[680px] mx-auto px-5 sm:px-8 py-24 text-center">
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-[#1C1917]">
          Your writing desk
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-[#5F5A52]">
          Sign in to draft new essays, edit published work, manage reader comments, and customize your public author profile.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-8 px-6 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap"
        >
          Sign in to continue
        </button>
      </main>
    );
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeletePost(pendingDelete);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-[#E4DDD2]">
        <div>
          <h1 className="font-serif text-[clamp(2rem,3.5vw,2.75rem)] font-medium tracking-tight text-[#1C1917]">
            My Work
          </h1>
          <p className="mt-2 text-sm text-[#5F5A52]">
            {user.displayName}{' '}
            <span className="text-[#CEC5B6] mx-1.5" aria-hidden="true">·</span>
            <span className="font-mono text-xs text-[#787166]">@{user.handle}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-4 py-2 text-sm font-medium border border-[#CEC5B6] bg-white text-[#1C1917] hover:border-[#1C1917] transition-colors whitespace-nowrap"
          >
            Edit profile
          </button>
          <button
            type="button"
            onClick={onStartWrite}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap"
          >
            <PenLine className="w-4 h-4" />
            New essay
          </button>
        </div>
      </div>

      {/* Unboxed Summary Strip */}
      <div className="py-7 border-b border-[#E4DDD2] grid grid-cols-2 sm:grid-cols-5 gap-6">
        {[
          { label: 'Essays', value: stats.total },
          { label: 'Published', value: stats.published },
          { label: 'Drafts', value: stats.drafts },
          { label: 'Recommends', value: stats.likes },
          { label: 'Responses', value: stats.comments },
        ].map((item) => (
          <div key={item.label}>
            <p className="text-xs text-[#787166]">{item.label}</p>
            <p className="mt-1 font-serif text-3xl font-medium tabular-nums text-[#1C1917]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="py-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DDD2]">
        <div className="flex items-center gap-6">
          {(['all', 'published', 'draft'] as const).map((tab) => {
            const active = filter === tab;
            const label = tab === 'all' ? 'All work' : tab === 'published' ? 'Published' : 'Drafts';
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`text-sm pb-1 border-b transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#1C1917] font-medium border-[#1E3A8A]'
                    : 'text-[#5F5A52] border-transparent hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={seeding}
          onClick={onSeedArchive}
          className="text-xs font-medium text-[#1E3A8A] hover:text-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-50"
        >
          {seeding ? 'Adding starter essays…' : 'Import 5 starter essays'}
        </button>
      </div>

      {/* Work Table */}
      {loading ? (
        <p className="py-16 text-center text-sm text-[#787166]">Loading your essays…</p>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-xl text-[#1C1917]">No essays in this view yet</p>
          <p className="mt-2 text-sm text-[#5F5A52]">
            Start a fresh draft or publish your first essay to open reader discussions.
          </p>
          <button
            type="button"
            onClick={onStartWrite}
            className="mt-6 px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors"
          >
            Write an essay
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#E4DDD2] border-b border-[#E4DDD2]">
          {filtered.map((post) => (
            <div
              key={post.id}
              className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="min-w-0 max-w-2xl">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5F5A52]">
                  <span
                    className={
                      post.status === 'published'
                        ? 'font-medium text-[#14532D]'
                        : 'font-medium text-[#78350F]'
                    }
                  >
                    {post.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDate(post.updatedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{post.likesCount} likes</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{post.commentCount} comments</span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="mt-1.5 font-serif text-xl sm:text-2xl font-medium text-[#1C1917] hover:text-[#1E3A8A] transition-colors text-left block truncate max-w-full"
                >
                  {post.title}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5F5A52] hover:text-[#1C1917] border border-[#E4DDD2] bg-white transition-colors whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View
                </button>
                <button
                  type="button"
                  onClick={() => onEditPost(post)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C1917] border border-[#CEC5B6] bg-white hover:border-[#1C1917] transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void onTogglePublish(post)}
                  className="px-3 py-1.5 text-xs font-medium text-[#1E3A8A] border border-[#E4DDD2] bg-white hover:border-[#1E3A8A] transition-colors whitespace-nowrap"
                >
                  {post.status === 'published' ? 'Move to draft' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(post)}
                  aria-label={`Delete ${post.title}`}
                  className="p-1.5 text-[#787166] hover:text-[#7F1D1D] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={pendingDelete !== null}
        title="Delete essay"
        description={`“${pendingDelete?.title ?? ''}” will be permanently removed from your account and database.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  );
}
