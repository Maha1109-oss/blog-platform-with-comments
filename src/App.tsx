import { useState, useEffect, useCallback, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { X } from 'lucide-react';
import {
  type Category,
  type Comment,
  type Post,
  type PostFormPayload,
  type UserProfile,
} from '../shared/types.ts';
import { seedEssaysAsPreviews } from '../shared/editorialSeed.ts';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase.ts';
import {
  createComment,
  createPost,
  deleteComment,
  deletePost,
  fetchComments,
  fetchMyProfile,
  fetchPostById,
  fetchPosts,
  seedStarterArchive,
  togglePostLike,
  updateComment,
  updateMyProfile,
  updatePost,
} from './lib/api.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Header, type AppView } from './components/Header.tsx';
import { FeedView } from './components/FeedView.tsx';
import { TopicsView } from './components/TopicsView.tsx';
import { ArticleView } from './components/ArticleView.tsx';
import { EditorView } from './components/EditorView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ProfileModal } from './components/ProfileModal.tsx';

interface ToastState {
  message: string;
  tone: 'neutral' | 'error';
}

function FolioApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [view, setView] = useState<AppView>('feed');
  const [dbPosts, setDbPosts] = useState<Post[]>([]);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [myPostsLoading, setMyPostsLoading] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [activePost, setActivePost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const [liking, setLiking] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'neutral' | 'error' = 'neutral') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadPublicPosts = useCallback(async () => {
    setPostsLoading(true);
    try {
      const list = await fetchPosts();
      setDbPosts(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load essays.', 'error');
    } finally {
      setPostsLoading(false);
    }
  }, [showToast]);

  const loadMyPosts = useCallback(async () => {
    setMyPostsLoading(true);
    try {
      const list = await fetchPosts({ mine: true });
      setMyPosts(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load your essays.', 'error');
    } finally {
      setMyPostsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await fetchMyProfile();
          setUser(profile);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Unable to load profile.', 'error');
          setUser(null);
        }
      } else {
        setUser(null);
        setMyPosts([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [showToast]);

  useEffect(() => {
    void loadPublicPosts();
  }, [loadPublicPosts]);

  useEffect(() => {
    if (view === 'dashboard' && user) {
      void loadMyPosts();
    }
  }, [view, user, loadMyPosts]);

  const isPreviewMode = !postsLoading && dbPosts.length === 0;
  const displayPool = useMemo(
    () => (isPreviewMode ? seedEssaysAsPreviews() : dbPosts),
    [isPreviewMode, dbPosts],
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayPool.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.subtitle.toLowerCase().includes(q) &&
        !p.authorName.toLowerCase().includes(q) &&
        !p.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [displayPool, selectedCategory, searchQuery]);

  async function handleSignIn() {
    try {
      await signInWithGoogle();
      showToast('Signed in successfully.');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        showToast(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
      }
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setUser(null);
    setMyPosts([]);
    if (view === 'editor') setView('feed');
    showToast('Signed out.');
  }

  async function handleSelectPost(post: Post) {
    setActivePost(post);
    setView('article');
    if (post.isArchivePreview) {
      setComments([]);
      return;
    }

    setCommentsLoading(true);
    try {
      const [fresh, loadedComments] = await Promise.all([
        fetchPostById(post.id),
        fetchComments(post.id),
      ]);
      setActivePost(fresh);
      setComments(loadedComments);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load essay.', 'error');
    } finally {
      setCommentsLoading(false);
    }
  }

  function handleStartWrite() {
    if (!user) {
      void handleSignIn();
      return;
    }
    setEditingPost(null);
    setView('editor');
  }

  function handleEditPost(post: Post) {
    setEditingPost(post);
    setView('editor');
  }

  async function handleSavePost(payload: PostFormPayload, existingId?: string) {
    const saved = existingId ? await updatePost(existingId, payload) : await createPost(payload);
    await loadPublicPosts();
    if (user) {
      await loadMyPosts();
    }
    setActivePost(saved);
    setEditingPost(null);
    setView('article');
    if (saved.status === 'published') {
      const loadedComments = await fetchComments(saved.id);
      setComments(loadedComments);
      showToast(existingId ? 'Essay updated.' : 'Essay published.');
    } else {
      setComments([]);
      showToast('Draft saved privately.');
    }
  }

  async function handleDeletePost(post: Post) {
    await deletePost(post.id);
    await loadPublicPosts();
    if (user) await loadMyPosts();
    if (activePost?.id === post.id) {
      setActivePost(null);
      setView('feed');
    }
    showToast('Essay deleted.');
  }

  async function handleTogglePublish(post: Post) {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      await updatePost(post.id, {
        title: post.title,
        subtitle: post.subtitle,
        content: post.content,
        category: post.category,
        tags: post.tags,
        coverImage: post.coverImage,
        status: nextStatus,
      });
      await Promise.all([loadPublicPosts(), loadMyPosts()]);
      showToast(nextStatus === 'published' ? 'Essay published.' : 'Moved back to drafts.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    }
  }

  async function handleToggleLike(post: Post) {
    if (post.isArchivePreview) return;
    setLiking(true);
    try {
      const result = await togglePostLike(post.id);
      setActivePost((prev) =>
        prev && prev.id === post.id
          ? { ...prev, likedByMe: result.liked, likesCount: result.likesCount }
          : prev,
      );
      setDbPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, likesCount: result.likesCount } : p)),
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update recommendation.', 'error');
    } finally {
      setLiking(false);
    }
  }

  async function handleAddComment(content: string, parentId: string) {
    if (!activePost || activePost.isArchivePreview) return;
    const { comment, commentCount } = await createComment(activePost.id, content, parentId);
    setComments((prev) => [...prev, comment]);
    setActivePost((prev) => (prev ? { ...prev, commentCount } : prev));
    setDbPosts((prev) => prev.map((p) => (p.id === activePost.id ? { ...p, commentCount } : p)));
    showToast('Response posted.');
  }

  async function handleEditComment(commentId: string, content: string) {
    if (!activePost) return;
    const updated = await updateComment(activePost.id, commentId, content);
    setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
    showToast('Response updated.');
  }

  async function handleDeleteComment(commentId: string) {
    if (!activePost) return;
    const { commentCount } = await deleteComment(activePost.id, commentId);
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    setActivePost((prev) => (prev ? { ...prev, commentCount } : prev));
    setDbPosts((prev) => prev.map((p) => (p.id === activePost.id ? { ...p, commentCount } : p)));
    showToast('Response deleted.');
  }

  async function handleSaveProfile(data: {
    displayName: string;
    handle: string;
    bio: string;
    photoURL: string;
  }) {
    const updated = await updateMyProfile(data);
    setUser(updated);
    showToast('Author profile updated.');
  }

  async function handleSeedArchive() {
    if (!user) {
      void handleSignIn();
      return;
    }
    setSeeding(true);
    try {
      const { seeded } = await seedStarterArchive();
      const freshPosts = await fetchPosts();
      setDbPosts(freshPosts);
      if (view === 'dashboard') await loadMyPosts();
      if (activePost?.isArchivePreview) {
        const matched = freshPosts.find((p) => p.id === activePost.id);
        if (matched) {
          await handleSelectPost(matched);
        }
      }
      showToast(
        seeded > 0
          ? `Published ${seeded} starter ${seeded === 1 ? 'essay' : 'essays'} to the database.`
          : 'Starter essays are already in the database.',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to seed starter essays.', 'error');
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EE] text-[#1C1917]">
      <Header
        activeView={view}
        user={user}
        authReady={authReady}
        onNavigate={(next) => {
          setView(next);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onStartWrite={handleStartWrite}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <div className="flex-1">
        {view === 'feed' && (
          <FeedView
            posts={filteredPosts}
            loading={postsLoading}
            isPreviewMode={isPreviewMode}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            currentUser={user}
            seeding={seeding}
            onCategoryChange={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onSelectPost={(post) => void handleSelectPost(post)}
            onStartWrite={handleStartWrite}
            onSignIn={() => void handleSignIn()}
            onSeedArchive={() => void handleSeedArchive()}
          />
        )}

        {view === 'topics' && (
          <TopicsView
            posts={displayPool}
            onOpenCategory={(cat) => {
              setSelectedCategory(cat);
              setSearchQuery('');
              setView('feed');
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            onSelectPost={(post) => void handleSelectPost(post)}
          />
        )}

        {view === 'article' && activePost && (
          <ArticleView
            post={activePost}
            comments={comments}
            commentsLoading={commentsLoading}
            currentUser={user}
            liking={liking}
            seeding={seeding}
            onBack={() => setView('feed')}
            onEdit={handleEditPost}
            onDelete={handleDeletePost}
            onToggleLike={handleToggleLike}
            onAddComment={handleAddComment}
            onEditComment={handleEditComment}
            onDeleteComment={handleDeleteComment}
            onSignIn={() => void handleSignIn()}
            onSeedArchive={() => void handleSeedArchive()}
          />
        )}

        {view === 'editor' && (
          <EditorView
            initialPost={editingPost}
            onSave={handleSavePost}
            onCancel={() => {
              setEditingPost(null);
              setView(activePost ? 'article' : 'feed');
            }}
          />
        )}

        {view === 'dashboard' && (
          <DashboardView
            user={user}
            posts={myPosts}
            loading={myPostsLoading}
            seeding={seeding}
            onSignIn={() => void handleSignIn()}
            onStartWrite={handleStartWrite}
            onOpenPost={(post) => void handleSelectPost(post)}
            onEditPost={handleEditPost}
            onDeletePost={handleDeletePost}
            onTogglePublish={handleTogglePublish}
            onOpenProfile={() => setProfileOpen(true)}
            onSeedArchive={() => void handleSeedArchive()}
          />
        )}
      </div>

      <footer className="border-t border-[#E4DDD2] bg-[#F7F4EE]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#787166]">
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-base font-semibold text-[#1C1917]">Folio</span>
            <span>Independent essays and reader discussions</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setView('feed')}
              className="hover:text-[#1C1917] transition-colors"
            >
              Essays
            </button>
            <button
              type="button"
              onClick={() => setView('topics')}
              className="hover:text-[#1C1917] transition-colors"
            >
              Topics
            </button>
            <button
              type="button"
              onClick={handleStartWrite}
              className="hover:text-[#1C1917] transition-colors"
            >
              Write
            </button>
          </div>
        </div>
      </footer>

      <ProfileModal
        open={profileOpen}
        profile={user}
        onSave={handleSaveProfile}
        onClose={() => setProfileOpen(false)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 text-sm border shadow-sm max-w-sm ${
            toast.tone === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
              : 'bg-[#1C1917] border-[#1C1917] text-white'
          }`}
        >
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 transition-opacity shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FolioApp />
    </ErrorBoundary>
  );
}
