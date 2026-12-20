import { Search, ArrowRight } from 'lucide-react';
import { CATEGORIES, type Category, type Post, type UserProfile } from '../../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';

interface FeedViewProps {
  posts: Post[];
  loading: boolean;
  isPreviewMode: boolean;
  selectedCategory: Category | 'All';
  searchQuery: string;
  currentUser: UserProfile | null;
  seeding: boolean;
  onCategoryChange: (cat: Category | 'All') => void;
  onSearchChange: (q: string) => void;
  onSelectPost: (post: Post) => void;
  onStartWrite: () => void;
  onSignIn: () => void;
  onSeedArchive: () => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function FeedView({
  posts,
  loading,
  isPreviewMode,
  selectedCategory,
  searchQuery,
  currentUser,
  seeding,
  onCategoryChange,
  onSearchChange,
  onSelectPost,
  onStartWrite,
  onSignIn,
  onSeedArchive,
}: FeedViewProps) {
  const lead = posts[0];
  const secondary = posts.slice(1, 3);
  const archive = posts.slice(3);

  const tabs: Array<Category | 'All'> = ['All', ...CATEGORIES];

  return (
    <main className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-24">
      {/* Tier 1: Lead Editorial Story */}
      {!loading && lead && selectedCategory === 'All' && !searchQuery.trim() && (
        <section className="py-10 sm:py-14 border-b border-[#E4DDD2]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-1">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5F5A52]">
                  <span className="font-medium text-[#1E3A8A]">{lead.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDate(lead.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{lead.readTimeMinutes} min read</span>
                </div>

                <h1
                  onClick={() => onSelectPost(lead)}
                  className="mt-4 font-serif text-[clamp(2.25rem,4vw,3.35rem)] leading-[1.08] font-medium tracking-tight text-[#1C1917] cursor-pointer hover:text-[#1E3A8A] transition-colors"
                >
                  {lead.title}
                </h1>

                <p className="mt-5 text-[16px] leading-[1.68] text-[#44403C] max-w-[46ch]">
                  {lead.excerpt}
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E4DDD2] flex items-center justify-between gap-4">
                <div className="text-sm text-[#5F5A52] min-w-0 truncate">
                  <span className="text-[#1C1917] font-medium">{lead.authorName}</span>
                  {!lead.isArchivePreview && (
                    <>
                      <span className="mx-2 text-[#CEC5B6]" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-xs">
                        {lead.commentCount} {lead.commentCount === 1 ? 'comment' : 'comments'}
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPost(lead)}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#1E3A8A] hover:text-[#172E6E] transition-colors whitespace-nowrap shrink-0"
                >
                  Read essay
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <button
                type="button"
                onClick={() => onSelectPost(lead)}
                className="block w-full h-full min-h-[280px] sm:min-h-[380px] overflow-hidden bg-[#EBE5DA] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
              >
                <SafeImage
                  src={lead.coverImage}
                  alt={lead.title}
                  fallbackTitle={lead.title}
                  className="w-full h-full aspect-[16/10] lg:aspect-auto object-cover hover:scale-[1.015] transition-transform duration-500"
                />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Calm banner when displaying starter preview collection */}
      {isPreviewMode && !loading && (
        <section className="mt-8 px-5 sm:px-6 py-4 bg-[#FBF9F5] border border-[#E4DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#44403C]">
            Viewing the starter editorial collection.{' '}
            {currentUser
              ? 'Publish these 5 essays into your database to enable live likes, edits, and comments.'
              : 'Sign in to publish your own essays, edit drafts, and join reader discussions.'}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedArchive}
                className="px-4 py-2 text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                {seeding ? 'Publishing…' : 'Seed 5 essays'}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-white hover:bg-[#332E2A] transition-colors whitespace-nowrap"
              >
                Sign in to publish
              </button>
            )}
          </div>
        </section>
      )}

      {/* Department Filter Tabs & Search */}
      <section className="py-7 border-b border-[#E4DDD2] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div
          className="flex items-center gap-5 overflow-x-auto pb-1 lg:pb-0"
          role="tablist"
          aria-label="Filter essays by department"
        >
          {tabs.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat)}
                className={`text-sm whitespace-nowrap shrink-0 pb-1.5 border-b transition-colors ${
                  active
                    ? 'text-[#1C1917] font-medium border-[#1E3A8A]'
                    : 'text-[#5F5A52] border-transparent hover:text-[#1C1917]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#787166] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search essays…"
            aria-label="Search essays"
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#FBF9F5] border border-[#E4DDD2] text-[#1C1917] placeholder:text-[#8A8277] focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
      </section>

      {/* Loading & Empty States */}
      {loading ? (
        <div className="py-20 text-center text-sm text-[#787166]">Loading journal essays…</div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center max-w-md mx-auto">
          <h2 className="font-serif text-2xl font-medium text-[#1C1917]">No essays found</h2>
          <p className="mt-2.5 text-sm text-[#5F5A52] leading-relaxed">
            {searchQuery || selectedCategory !== 'All'
              ? 'Try clearing your filter or searching with another term.'
              : 'Be the first contributor to publish an essay in Folio.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {(searchQuery || selectedCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('All');
                  onSearchChange('');
                }}
                className="px-4 py-2 text-sm font-medium border border-[#CEC5B6] text-[#1C1917] hover:border-[#1C1917] transition-colors"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={onStartWrite}
              className="px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors"
            >
              Write an essay
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Tier 2: Featured 2-Column Grid */}
          {(selectedCategory === 'All' && !searchQuery.trim() ? secondary : posts).length > 0 && (
            <section className="py-12 border-b border-[#E4DDD2]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-12">
                {(selectedCategory === 'All' && !searchQuery.trim() ? secondary : posts).map(
                  (post) => (
                    <article key={post.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => onSelectPost(post)}
                        className="block w-full aspect-[4/3] overflow-hidden bg-[#EBE5DA] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
                      >
                        <SafeImage
                          src={post.coverImage}
                          alt={post.title}
                          fallbackTitle={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        />
                      </button>

                      <div className="mt-5 flex flex-wrap items-center gap-x-2 text-xs text-[#5F5A52]">
                        <span className="font-medium text-[#1E3A8A]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatDate(post.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{post.readTimeMinutes} min read</span>
                      </div>

                      <h2
                        onClick={() => onSelectPost(post)}
                        className="mt-2.5 font-serif text-2xl sm:text-[1.65rem] font-medium leading-snug tracking-tight text-[#1C1917] cursor-pointer group-hover:text-[#1E3A8A] transition-colors"
                      >
                        {post.title}
                      </h2>

                      <p className="mt-2.5 text-[15px] leading-relaxed text-[#5F5A52] line-clamp-3">
                        {post.excerpt}
                      </p>

                      <div className="mt-4 pt-3 text-xs text-[#5F5A52] flex items-center gap-2">
                        <span className="font-medium text-[#1C1917]">{post.authorName}</span>
                        {!post.isArchivePreview && (
                          <>
                            <span className="text-[#CEC5B6]" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'}
                            </span>
                            <span className="text-[#CEC5B6]" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
                            </span>
                          </>
                        )}
                      </div>
                    </article>
                  ),
                )}
              </div>
            </section>
          )}

          {/* Tier 3: Recent Archive List */}
          {selectedCategory === 'All' && !searchQuery.trim() && archive.length > 0 && (
            <section className="pt-12">
              <div className="flex items-baseline justify-between mb-6">
                <h2 className="font-serif text-2xl font-medium text-[#1C1917]">More from the journal</h2>
                <span className="text-xs font-mono tabular-nums text-[#787166]">
                  {archive.length} {archive.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              <div className="divide-y divide-[#E4DDD2] border-y border-[#E4DDD2]">
                {archive.map((post) => (
                  <article
                    key={post.id}
                    onClick={() => onSelectPost(post)}
                    className="group py-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center cursor-pointer"
                  >
                    <div className="md:col-span-8">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5F5A52]">
                        <span className="font-medium text-[#1E3A8A]">{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatDate(post.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{post.readTimeMinutes} min read</span>
                      </div>

                      <h3 className="mt-2 font-serif text-xl sm:text-2xl font-medium text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors">
                        {post.title}
                      </h3>

                      <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#5F5A52] line-clamp-2 max-w-2xl">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="md:col-span-4">
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#EBE5DA]">
                        <SafeImage
                          src={post.coverImage}
                          alt={post.title}
                          fallbackTitle={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
