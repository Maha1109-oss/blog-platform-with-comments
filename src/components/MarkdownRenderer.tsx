import React from 'react';

interface MarkdownRendererProps {
  content: string;
  enableDropCap?: boolean;
}

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[#1C1917]">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {raw.slice(1, -1)}
        </em>,
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="font-mono text-[0.86em] bg-[#EDE8DE] text-[#1C1917] px-1.5 py-0.5 rounded-[2px]"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (raw.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        tokens.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#1E3A8A] underline decoration-[#1E3A8A]/35 underline-offset-4 hover:decoration-[#1E3A8A] transition-colors"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        tokens.push(linkMatch ? linkMatch[1] : raw);
      }
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function MarkdownRenderer({ content, enableDropCap = false }: MarkdownRendererProps) {
  const blocks: React.ReactNode[] = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  let firstParagraphRendered = false;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <figure key={key++} className="my-8">
          <pre className="overflow-x-auto bg-[#F1ECE3] border border-[#E4DDD2] p-5 text-[13px] leading-relaxed font-mono text-[#1C1917]">
            <code>{codeLines.join('\n')}</code>
          </pre>
          {lang && (
            <figcaption className="mt-2 text-xs text-[#787166] font-mono">{lang}</figcaption>
          )}
        </figure>,
      );
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      blocks.push(
        <h3
          key={key++}
          className="font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#1C1917] mt-10 mb-4"
        >
          {renderInline(line.slice(4))}
        </h3>,
      );
      i++;
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push(
        <h2
          key={key++}
          className="font-serif text-2xl sm:text-[1.75rem] font-medium tracking-tight text-[#1C1917] mt-12 mb-4"
        >
          {renderInline(line.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push(
        <h2
          key={key++}
          className="font-serif text-3xl font-medium tracking-tight text-[#1C1917] mt-12 mb-4"
        >
          {renderInline(line.slice(2))}
        </h2>,
      );
      i++;
      continue;
    }

    // Pull quote / blockquote (hairlines top & bottom, zero thick left border)
    if (line.trim().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={key++}
          className="my-10 py-6 border-y border-[#E4DDD2] font-serif italic text-xl sm:text-2xl leading-snug text-[#292524]"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul
          key={key++}
          className="my-6 pl-5 space-y-2.5 text-[16px] leading-[1.75] text-[#292524] list-disc marker:text-[#787166]"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={key++}
          className="my-6 pl-6 space-y-2.5 text-[16px] leading-[1.75] text-[#292524] list-decimal marker:text-[#787166] marker:font-mono marker:text-sm"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={key++} className="my-10 border-[#E4DDD2]" />);
      i++;
      continue;
    }

    // Regular paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    const useDrop = enableDropCap && !firstParagraphRendered;
    firstParagraphRendered = true;

    blocks.push(
      <p
        key={key++}
        className={`my-5 text-[16px] sm:text-[17px] leading-[1.8] text-[#292524] ${useDrop ? 'drop-cap' : ''}`}
      >
        {renderInline(paraLines.join(' '))}
      </p>,
    );
  }

  return <div>{blocks}</div>;
}
