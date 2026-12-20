import { useRef, useState } from 'react';
import { Heading2, Quote, Code, Bold, Italic, List, ArrowLeft } from 'lucide-react';
import {
  CATEGORIES,
  LIMITS,
  estimateReadTime,
  isSafeImageUrl,
  type Category,
  type Post,
  type PostFormPayload,
  type PostStatus,
} from '../../shared/types.ts';
import { EDITORIAL_COVER_CHOICES } from '../../shared/editorialSeed.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { SafeImage } from './SafeImage.tsx';

interface EditorViewProps {
  initialPost?: Post | null;
  onSave: (payload: PostFormPayload, existingId?: string) => Promise<void>;
  onCancel: () => void;
}

export function EditorView({ initialPost, onSave, onCancel }: EditorViewProps) {
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? '');
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [category, setCategory] = useState<Category>(initialPost?.category ?? 'Essays');
  const [tagsText, setTagsText] = useState((initialPost?.tags ?? []).join(', '));
  const [coverImage, setCoverImage] = useState(
    initialPost?.coverImage ?? EDITORIAL_COVER_CHOICES[0].url,
  );
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [savingStatus, setSavingStatus] = useState<PostStatus | null>(null);
  const [error, setError] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const parsedTags = Array.from(
    new Set(
      tagsText
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    ),
  );

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const readTime = estimateReadTime(content || 'word');

  function insertSnippet(prefix: string, suffix = '', placeholder = 'text') {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  async function handleSubmit(status: PostStatus) {
    setError('');
    const cleanTitle = title.trim();
    const cleanSubtitle = subtitle.trim();
    const cleanContent = content.trim();
    const cleanCover = coverImage.trim();

    if (cleanTitle.length < LIMITS.TITLE_MIN || cleanTitle.length > LIMITS.TITLE_MAX) {
      setError(`Headline must be between ${LIMITS.TITLE_MIN} and ${LIMITS.TITLE_MAX} characters.`);
      return;
    }
    if (cleanContent.length < LIMITS.CONTENT_MIN) {
      setError(`Essay body must be at least ${LIMITS.CONTENT_MIN} characters.`);
      return;
    }
    if (cleanContent.length > LIMITS.CONTENT_MAX) {
      setError(`Essay body exceeds the ${LIMITS.CONTENT_MAX.toLocaleString()} character limit.`);
      return;
    }
    if (parsedTags.length > LIMITS.TAGS_MAX_COUNT) {
      setError(`Please include at most ${LIMITS.TAGS_MAX_COUNT} tags.`);
      return;
    }
    if (parsedTags.some((t) => t.length > LIMITS.TAG_MAX_LEN)) {
      setError(`Each tag must be under ${LIMITS.TAG_MAX_LEN} characters.`);
      return;
    }
    if (!isSafeImageUrl(cleanCover)) {
      setError('Cover image must be a valid https:// URL or a provided gallery photograph.');
      return;
    }

    setSavingStatus(status);
    try {
      await onSave(
        {
          title: cleanTitle,
          subtitle: cleanSubtitle,
          content: cleanContent,
          category,
          tags: parsedTags,
          coverImage: cleanCover,
          status,
        },
        initialPost?.id,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save essay.');
    } finally {
      setSavingStatus(null);
    }
  }

  return (
    <main className="max-w-[980px] mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E4DDD2]">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm text-[#5F5A52] hover:text-[#1C1917] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Cancel
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={savingStatus !== null}
            onClick={() => void handleSubmit('draft')}
            className="px-4 py-2 text-sm font-medium border border-[#CEC5B6] bg-white text-[#1C1917] hover:border-[#1C1917] transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {savingStatus === 'draft' ? 'Saving…' : 'Save draft'}
          </button>
          <button
            type="button"
            disabled={savingStatus !== null}
            onClick={() => void handleSubmit('published')}
            className="px-5 py-2 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {savingStatus === 'published'
              ? 'Publishing…'
              : initialPost?.status === 'published'
                ? 'Update essay'
                : 'Publish essay'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6 px-4 py-3 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#7F1D1D]">
          {error}
        </div>
      )}

      {/* Title & Deck */}
      <div className="mt-8 space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={LIMITS.TITLE_MAX}
          placeholder="Essay headline"
          aria-label="Essay headline"
          className="w-full font-serif text-3xl sm:text-[2.6rem] leading-tight font-medium tracking-tight text-[#1C1917] placeholder:text-[#A8A095] bg-transparent border-0 focus:outline-none"
        />

        <input
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          maxLength={LIMITS.SUBTITLE_MAX}
          placeholder="Add a concise deck or opening summary…"
          aria-label="Essay subtitle"
          className="w-full text-lg text-[#44403C] placeholder:text-[#A8A095] bg-transparent border-0 border-b border-[#E4DDD2] pb-4 focus:outline-none focus:border-[#1E3A8A]"
        />
      </div>

      {/* Metadata Controls */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="ed-category" className="block text-xs font-medium text-[#5F5A52] mb-1.5">
            Department
          </label>
          <select
            id="ed-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CEC5B6] text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="ed-tags" className="block text-xs font-medium text-[#5F5A52]">
              Tags (comma-separated)
            </label>
            <span className="text-xs font-mono tabular-nums text-[#787166]">
              {parsedTags.length}/{LIMITS.TAGS_MAX_COUNT}
            </span>
          </div>
          <input
            id="ed-tags"
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="architecture, design, clarity"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CEC5B6] text-[#1C1917] placeholder:text-[#A8A095] focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
      </div>

      {/* Cover Photograph Picker */}
      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-[#5F5A52]">Cover photograph</span>
          <span className="text-xs text-[#787166]">Choose from gallery or paste an https:// URL</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {EDITORIAL_COVER_CHOICES.map((choice) => {
            const active = coverImage === choice.url;
            return (
              <button
                key={choice.url}
                type="button"
                onClick={() => setCoverImage(choice.url)}
                className={`group relative overflow-hidden aspect-[4/3] border-2 transition-colors ${
                  active ? 'border-[#1E3A8A]' : 'border-transparent hover:border-[#CEC5B6]'
                }`}
                aria-label={`Select ${choice.label} cover`}
              >
                <SafeImage
                  src={choice.url}
                  alt={choice.label}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>

        <input
          type="url"
          value={coverImage}
          onChange={(e) => setCoverImage(e.target.value)}
          placeholder="https://example.com/photo.jpg"
          aria-label="Cover photograph URL"
          className="mt-3 w-full px-3.5 py-2 text-xs font-mono bg-white border border-[#E4DDD2] text-[#5F5A52] focus:outline-none focus:border-[#1E3A8A]"
        />
      </div>

      {/* Write / Preview Mode Bar */}
      <div className="mt-8 pt-4 border-t border-[#E4DDD2] flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EDE8DE]">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'write'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#5F5A52] hover:text-[#1C1917]'
            }`}
          >
            Write
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'preview'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#5F5A52] hover:text-[#1C1917]'
            }`}
          >
            Preview
          </button>
        </div>

        {mode === 'write' ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => insertSnippet('## ', '', 'Section heading')}
              title="Heading"
              aria-label="Insert heading"
              className="p-2 text-[#5F5A52] hover:text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('**', '**', 'bold')}
              title="Bold"
              aria-label="Insert bold text"
              className="p-2 text-[#5F5A52] hover:text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('*', '*', 'italic')}
              title="Italic"
              aria-label="Insert italic text"
              className="p-2 text-[#5F5A52] hover:text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('> ', '', 'Pull quote')}
              title="Quote"
              aria-label="Insert pull quote"
              className="p-2 text-[#5F5A52] hover:text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            >
              <Quote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('- ', '', 'List item')}
              title="List"
              aria-label="Insert bullet list"
              className="p-2 text-[#5F5A52] hover:text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('```\n', '\n```', 'code snippet')}
              title="Code block"
              aria-label="Insert code block"
              className="p-2 text-[#5F5A52] hover:text-[#1C1917] hover:bg-[#EDE8DE] transition-colors"
            >
              <Code className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <span className="text-xs font-mono tabular-nums text-[#787166]">
            Preview · {readTime} min read
          </span>
        )}
      </div>

      {/* Body Area */}
      {mode === 'write' ? (
        <div className="mt-4">
          <textarea
            ref={textareaRef}
            rows={18}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={LIMITS.CONTENT_MAX}
            placeholder="Begin writing your essay in plain text or Markdown (## headings, > pull quotes, - lists, ``` code)…"
            aria-label="Essay body"
            className="w-full min-h-[420px] p-6 text-[16px] leading-[1.8] bg-white border border-[#E4DDD2] text-[#1C1917] placeholder:text-[#A8A095] focus:outline-none focus:border-[#1E3A8A] resize-y"
          />
          <div className="mt-2.5 flex items-center justify-between text-xs font-mono tabular-nums text-[#787166]">
            <span>
              {wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'} · {readTime} min read
            </span>
            <span>
              {content.length.toLocaleString()}/{LIMITS.CONTENT_MAX.toLocaleString()} chars
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-4 bg-white border border-[#E4DDD2] p-6 sm:p-10 min-h-[420px]">
          <div className="max-w-[65ch] mx-auto">
            {coverImage && (
              <div className="aspect-[16/9] w-full overflow-hidden bg-[#EBE5DA] mb-8">
                <SafeImage src={coverImage} alt={title || 'Cover preview'} className="w-full h-full object-cover" />
              </div>
            )}
            <h2 className="font-serif text-3xl font-medium text-[#1C1917]">
              {title || 'Untitled essay'}
            </h2>
            {subtitle && <p className="mt-3 text-lg text-[#44403C]">{subtitle}</p>}
            <div className="mt-8 pt-6 border-t border-[#E4DDD2]">
              {content.trim() ? (
                <MarkdownRenderer content={content} enableDropCap />
              ) : (
                <p className="text-sm text-[#787166] italic">Start writing to see your formatted preview.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
