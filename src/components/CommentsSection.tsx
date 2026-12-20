import { useState, useMemo } from 'react';
import { MessageSquare, CornerDownRight, Pencil, Trash2 } from 'lucide-react';
import { LIMITS, type Comment, type UserProfile } from '../../shared/types.ts';
import { ConfirmModal } from './ConfirmModal.tsx';

interface CommentsSectionProps {
  comments: Comment[];
  loading: boolean;
  postAuthorId: string;
  currentUser: UserProfile | null;
  isArchivePreview: boolean;
  onAddComment: (content: string, parentId: string) => Promise<void>;
  onEditComment: (commentId: string, content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onSignIn: () => void;
  onSeedArchive?: () => void;
  seeding?: boolean;
}

function formatCommentDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function CommentsSection({
  comments,
  loading,
  postAuthorId,
  currentUser,
  isArchivePreview,
  onAddComment,
  onEditComment,
  onDeleteComment,
  onSignIn,
  onSeedArchive,
  seeding = false,
}: CommentsSectionProps) {
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { topLevel, repliesByParent } = useMemo(() => {
    const tops: Comment[] = [];
    const map = new Map<string, Comment[]>();
    for (const c of comments) {
      if (!c.parentId) {
        tops.push(c);
      } else {
        const list = map.get(c.parentId) ?? [];
        list.push(c);
        map.set(c.parentId, list);
      }
    }
    return { topLevel: tops, repliesByParent: map };
  }, [comments]);

  async function submitTopLevel(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newContent.trim();
    if (!trimmed) return;
    setError('');
    setSubmitting(true);
    try {
      await onAddComment(trimmed, '');
      setNewContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post comment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReply(parentId: string) {
    const trimmed = replyContent.trim();
    if (!trimmed) return;
    setError('');
    setReplySubmitting(true);
    try {
      await onAddComment(trimmed, parentId);
      setReplyContent('');
      setReplyingTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post reply.');
    } finally {
      setReplySubmitting(false);
    }
  }

  async function submitEdit(commentId: string) {
    const trimmed = editContent.trim();
    if (!trimmed) return;
    setError('');
    setEditSubmitting(true);
    try {
      await onEditComment(commentId, trimmed);
      setEditingId(null);
      setEditContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update comment.');
    } finally {
      setEditSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteComment(pendingDelete);
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete comment.');
    } finally {
      setDeleting(false);
    }
  }

  function renderCommentRow(comment: Comment, isReply: boolean) {
    const isAuthor = currentUser?.uid === comment.authorId;
    const canDelete = isAuthor || currentUser?.uid === postAuthorId;
    const isEditing = editingId === comment.id;
    const edited = comment.updatedAt && comment.updatedAt !== comment.createdAt;

    return (
      <article
        key={comment.id}
        className={`${isReply ? 'ml-6 sm:ml-10 pt-5 mt-5 border-t border-[#ECE6DB]' : 'py-6 border-b border-[#E4DDD2]'}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {comment.authorPhotoURL ? (
              <img
                src={comment.authorPhotoURL}
                alt={comment.authorName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-[#E8E2D8] text-[#1C1917] text-xs font-medium flex items-center justify-center shrink-0">
                {comment.authorName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="font-medium text-[#1C1917] truncate">{comment.authorName}</span>
                {comment.authorId === postAuthorId && (
                  <span className="text-xs text-[#1E3A8A] font-medium">Author</span>
                )}
                <span className="text-[#CEC5B6]" aria-hidden="true">·</span>
                <span className="text-xs text-[#787166] font-mono tabular-nums">
                  {formatCommentDate(comment.createdAt)}
                </span>
                {edited && (
                  <>
                    <span className="text-[#CEC5B6]" aria-hidden="true">·</span>
                    <span className="text-xs text-[#787166]">Edited</span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#787166] font-mono truncate">@{comment.authorHandle}</p>
            </div>
          </div>

          {(isAuthor || canDelete) && !isEditing && (
            <div className="flex items-center gap-2 shrink-0">
              {isAuthor && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(comment.id);
                    setEditContent(comment.content);
                  }}
                  aria-label="Edit comment"
                  className="p-1.5 text-[#787166] hover:text-[#1C1917] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setPendingDelete(comment.id)}
                  aria-label="Delete comment"
                  className="p-1.5 text-[#787166] hover:text-[#7F1D1D] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="mt-4 space-y-3">
            <textarea
              rows={3}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              maxLength={LIMITS.COMMENT_MAX}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CEC5B6] text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={editSubmitting || !editContent.trim()}
                onClick={() => submitEdit(comment.id)}
                className="px-4 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors disabled:opacity-50"
              >
                {editSubmitting ? 'Saving…' : 'Save edit'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setEditContent('');
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-[#5F5A52] hover:text-[#1C1917] transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-3.5 text-[15px] leading-[1.7] text-[#292524] whitespace-pre-wrap">
            {comment.content}
          </p>
        )}

        {!isReply && !isEditing && !isArchivePreview && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                if (!currentUser) {
                  onSignIn();
                  return;
                }
                setReplyingTo(replyingTo === comment.id ? null : comment.id);
                setReplyContent('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F5A52] hover:text-[#1E3A8A] transition-colors"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              Reply
            </button>
          </div>
        )}

        {!isReply && replyingTo === comment.id && (
          <div className="ml-6 sm:ml-10 mt-4 pt-4 border-t border-[#ECE6DB] space-y-3">
            <textarea
              rows={2}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              maxLength={LIMITS.COMMENT_MAX}
              placeholder={`Reply to ${comment.authorName}…`}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CEC5B6] text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={replySubmitting || !replyContent.trim()}
                onClick={() => submitReply(comment.id)}
                className="px-4 py-1.5 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors disabled:opacity-50"
              >
                {replySubmitting ? 'Posting…' : 'Post reply'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(null);
                  setReplyContent('');
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-[#5F5A52] hover:text-[#1C1917] transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!isReply &&
          (repliesByParent.get(comment.id) ?? []).map((reply) => renderCommentRow(reply, true))}
      </article>
    );
  }

  return (
    <section id="discussion" className="mt-16 pt-12 border-t border-[#E4DDD2]">
      <div className="flex items-baseline justify-between gap-4 mb-8">
        <h2 className="font-serif text-2xl sm:text-[1.75rem] font-medium text-[#1C1917]">
          Reader discussion
        </h2>
        <span className="text-sm text-[#787166] font-mono tabular-nums">
          {comments.length} {comments.length === 1 ? 'response' : 'responses'}
        </span>
      </div>

      {isArchivePreview ? (
        <div className="bg-[#FBF9F5] border border-[#E4DDD2] p-6 sm:p-8 mb-8">
          <p className="text-sm text-[#292524] leading-relaxed">
            This is a preview essay from the starter collection.{' '}
            {currentUser
              ? 'Publish the starter collection to your database to open live comments and likes on every essay.'
              : 'Sign in to publish the starter collection or write your own essays with live comments.'}
          </p>
          <div className="mt-4">
            {currentUser && onSeedArchive ? (
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedArchive}
                className="px-4 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors disabled:opacity-50"
              >
                {seeding ? 'Publishing starter essays…' : 'Open discussion on starter essays'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors"
              >
                Sign in to participate
              </button>
            )}
          </div>
        </div>
      ) : currentUser ? (
        <form onSubmit={submitTopLevel} className="mb-10 bg-white border border-[#E4DDD2] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-medium text-[#1C1917]">
              Commenting as {currentUser.displayName}
            </span>
            <span className="text-xs font-mono tabular-nums text-[#787166]">
              {newContent.length}/{LIMITS.COMMENT_MAX}
            </span>
          </div>
          <textarea
            rows={4}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            maxLength={LIMITS.COMMENT_MAX}
            placeholder="Share a thoughtful reflection, question, or counterpoint…"
            className="w-full px-3.5 py-2.5 text-[15px] leading-relaxed bg-[#FBF9F5] border border-[#CEC5B6] text-[#1C1917] placeholder:text-[#8A8277] focus:outline-none focus:border-[#1E3A8A] resize-y"
          />
          {error && <p className="mt-2.5 text-sm text-[#7F1D1D]">{error}</p>}
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting || !newContent.trim()}
              className="px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {submitting ? 'Posting…' : 'Post response'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-10 bg-[#FBF9F5] border border-[#E4DDD2] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-[#5F5A52] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#1C1917]">Join the conversation</p>
              <p className="text-sm text-[#5F5A52] mt-0.5">
                Sign in with your account to respond to this essay and reply to readers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Sign in
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#787166] py-8">Loading responses…</p>
      ) : topLevel.length === 0 ? (
        <p className="text-sm text-[#787166] py-8 border-t border-[#E4DDD2]">
          No responses yet. Start the discussion with a note above.
        </p>
      ) : (
        <div className="border-t border-[#E4DDD2]">
          {topLevel.map((comment) => renderCommentRow(comment, false))}
        </div>
      )}

      <ConfirmModal
        open={pendingDelete !== null}
        title="Delete comment"
        description="This response will be permanently removed from the discussion thread."
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
