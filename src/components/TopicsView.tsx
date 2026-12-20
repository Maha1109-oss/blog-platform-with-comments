import { ArrowRight } from 'lucide-react';
import { CATEGORIES, type Category, type Post } from '../../shared/types.ts';

interface TopicsViewProps {
  posts: Post[];
  onOpenCategory: (category: Category) => void;
  onSelectPost: (post: Post) => void;
}

const DEPARTMENT_DESCRIPTIONS: Record<Category, string> = {
  Architecture: 'Civic rooms, daylight proportions, timber structure, and spaces built for attention.',
  Typography: 'Measure, leading, optical sizing, and the craft of readable prose across print and glass.',
  Essays: 'Unhurried reflections on work, notebooks, digital life, and long-term creative discipline.',
  Design: 'Clarity over ornament, typographic hierarchy, and interfaces that age without fatigue.',
  Engineering: 'Reliable backend systems, data modeling, RESTful APIs, and maintainable architecture.',
  Craft: 'Ceramics, letterpress, joinery, and physical tolerances that illuminate digital practice.',
  'Field Notes': 'Short dispatches gathered outdoors, in transit, or mid-project.',
};

export function TopicsView({ posts, onOpenCategory, onSelectPost }: TopicsViewProps) {
  return (
    <main className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 sm:py-16 pb-24">
      <div className="max-w-2xl pb-10 border-b border-[#E4DDD2]">
        <h1 className="font-serif text-[clamp(2rem,3.5vw,2.85rem)] font-medium tracking-tight text-[#1C1917]">
          Departments &amp; Topics
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[#5F5A52]">
          Browse published essays organized across seven recurring editorial subjects.
        </p>
      </div>

      <div className="divide-y divide-[#E4DDD2] border-b border-[#E4DDD2]">
        {CATEGORIES.map((category, index) => {
          const matching = posts.filter((p) => p.category === category);
          return (
            <section
              key={category}
              className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-5">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs tabular-nums text-[#787166]">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCategory(category)}
                    className="font-serif text-2xl font-medium text-[#1C1917] hover:text-[#1E3A8A] transition-colors text-left"
                  >
                    {category}
                  </button>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#5F5A52] pl-7 max-w-md">
                  {DEPARTMENT_DESCRIPTIONS[category]}
                </p>
              </div>

              <div className="lg:col-span-5 lg:pl-6">
                {matching.length === 0 ? (
                  <p className="text-sm text-[#787166] italic pt-1">
                    No published essays in this department yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {matching.slice(0, 3).map((post) => (
                      <li key={post.id} className="text-sm">
                        <button
                          type="button"
                          onClick={() => onSelectPost(post)}
                          className="font-serif text-[1.08rem] text-[#1C1917] hover:text-[#1E3A8A] transition-colors text-left"
                        >
                          {post.title}
                        </button>
                        <div className="mt-0.5 text-xs text-[#787166] flex items-center gap-2">
                          <span>{post.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{post.readTimeMinutes} min read</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="lg:col-span-2 flex lg:justify-end items-center pt-1">
                <button
                  type="button"
                  onClick={() => onOpenCategory(category)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:text-[#172E6E] transition-colors whitespace-nowrap"
                >
                  <span className="font-mono tabular-nums text-xs text-[#787166] mr-1">
                    {matching.length}
                  </span>
                  Browse
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
