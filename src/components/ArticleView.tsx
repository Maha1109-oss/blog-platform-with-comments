import { useEffect, useState } from 'react';
import { ArrowLeft, Heart, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import type { Comment, Post, UserProfile } from '../../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { CommentsSection } from './CommentsSection.tsx';
import { ConfirmModal } from './ConfirmModal.tsx';

interface ArticleViewProps {
  post: Post;
  comments: Comment[];
  commentsLoading: boolean;
  currentUser: UserProfile | null;
  liking: boolean;
  seeding: boolean;
  onBack: () => void;
  onEdit: (post: Post) => void;
  onDelete: (post: Post) => Promise<void>;
  onToggleLike: (post: Post) => Promise<void>;
  onAddComment: (content: string, parentId: string) => Promise<void>;
  onEditComment: (commentId: string, content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onSignIn: () => void;
  onSeedArchive: () => void;
}

function formatFullDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ArticleView({
  post,
  comments,
  commentsLoading,
  currentUser,
  liking,
  seeding,
  onBack,
  onEdit,
  onDelete,
  onToggleLike,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onSignIn,
  onSeedArchive,
}: ArticleViewProps) {
  const [readProgress, setReadProgress] = useState(0);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isAuthor = currentUser?.uid === post.authorId && !post.isArchivePreview;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [post.id]);

  useEffect(() => {
    function handleScroll() {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDelete(post);
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <article className="pb-24">
      {/* Hairline reading progress bar */}
      <div className="fixed top-16 left-0 right-0 z-30 h-[2px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-[#1E3A8A] transition-[width] duration-100"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="max-w-[1040px] mx-auto px-5 sm:px-8 pt-8 sm:pt-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#5F5A52] hover:text-[#1C1917] transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to journal
        </button>

        {/* Editorial Header */}
        <header className="max-w-[740px]">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5F5A52]">
            <span className="font-medium text-[#1E3A8A]">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatFullDate(post.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{post.readTimeMinutes} min read</span>
            {post.status === 'draft' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#78350F] font-medium">Draft (private)</span>
              </>
            )}
          </div>

          <h1 className="mt-4 font-serif text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.08] font-medium tracking-tight text-[#1C1917]">
            {post.title}
          </h1>

          {post.subtitle && (
            <p className="mt-5 text-lg sm:text-xl leading-relaxed text-[#44403C]">
              {post.subtitle}
            </p>
          )}

          <div className="mt-8 pt-6 border-t border-[#E4DDD2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {post.authorPhotoURL ? (
                <img
                  src={post.authorPhotoURL}
                  alt={post.authorName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <span className="w-10 h-10 rounded-full bg-[#E8E2D8] text-[#1C1917] font-serif text-base font-medium flex items-center justify-center">
                  {post.authorName.charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <p className="text-sm font-medium text-[#1C1917]">{post.authorName}</p>
                <p className="text-xs font-mono text-[#787166]">@{post.authorHandle}</p>
              </div>
            </div>

            {isAuthor && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#1C1917] border border-[#CEC5B6] bg-white hover:border-[#1C1917] transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit essay
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#7F1D1D] border border-[#E4DDD2] bg-white hover:border-[#7F1D1D] transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Feature Photograph */}
        {post.coverImage && (
          <figure className="mt-10 sm:mt-12">
            <div className="w-full aspect-[16/9] overflow-hidden bg-[#EBE5DA]">
              <SafeImage
                src={post.coverImage}
                alt={post.title}
                fallbackTitle={post.title}
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="mt-2.5 text-xs font-serif italic text-[#787166]">
              Fig. 1 — {post.category} dispatch accompanying “{post.title}”.
            </figcaption>
          </figure>
        )}

        {/* Long-form Reading Column */}
        <div className="mt-12 max-w-[680px] mx-auto">
          <MarkdownRenderer content={post.content} enableDropCap />

          {/* Clean Unboxed Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="mt-10 pt-6 border-t border-[#E4DDD2] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5F5A52]">
              <span className="text-[#787166]">Filed under</span>
              {post.tags.map((tag, idx) => (
                <span key={tag} className="inline-flex items-center gap-3">
                  <span className="font-mono text-[#1C1917]">{tag}</span>
                  {idx < post.tags.length - 1 && (
                    <span className="text-[#CEC5B6]" aria-hidden="true">/</span>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Reader Interaction Bar */}
          {!post.isArchivePreview && post.status === 'published' && (
            <div className="mt-8 py-4 border-y border-[#E4DDD2] flex items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  disabled={liking}
                  onClick={() => {
                    if (!currentUser) {
                      onSignIn();
                      return;
                    }
                    void onToggleLike(post);
                  }}
                  className={`inline-flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                    post.likedByMe
                      ? 'text-[#1E3A8A]'
                      : 'text-[#5F5A52] hover:text-[#1C1917]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${post.likedByMe ? 'fill-[#1E3A8A] text-[#1E3A8A]' : ''}`}
                  />
                  <span className="font-mono tabular-nums">{post.likesCount}</span>
                  <span>{post.likesCount === 1 ? 'Recommend' : 'Recommends'}</span>
                </button>

                <a
                  href="#discussion"
                  className="inline-flex items-center gap-2 text-sm text-[#5F5A52] hover:text-[#1C1917] transition-colors whitespace-nowrap"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span className="font-mono tabular-nums">{comments.length}</span>
                  <span>{comments.length === 1 ? 'Response' : 'Responses'}</span>
                </a>
              </div>
            </div>
          )}

          {/* Threaded Comments Section */}
          {post.status === 'published' && (
            <CommentsSection
              comments={comments}
              loading={commentsLoading}
              postAuthorId={post.authorId}
              currentUser={currentUser}
              isArchivePreview={Boolean(post.isArchivePreview)}
              onAddComment={onAddComment}
              onEditComment={onEditComment}
              onDeleteComment={onDeleteComment}
              onSignIn={onSignIn}
              onSeedArchive={onSeedArchive}
              seeding={seeding}
            />
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete essay"
        description={`“${post.title}” will be permanently removed from Folio. This action cannot be undone.`}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </article>
  );
}
