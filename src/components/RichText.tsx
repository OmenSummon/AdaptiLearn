import React from 'react';

interface RichTextProps {
  text: string;
  onCitationClick?: (page: number, code: string) => void;
}

/**
 * Safe lightweight markdown formatter supporting:
 * - Fenced triple-backtick code / ASCII diagram blocks (```text ... ```)
 * - Headings (### / ##)
 * - **bold**, *italic*, `inline code`, bullet lists, numbered lists
 * - Clickable [YCA4001 p. 56] citation chips
 * Pure React JSX only (zero dangerouslySetInnerHTML).
 */
export const RichText: React.FC<RichTextProps> = ({ text, onCitationClick }) => {
  const renderInline = (line: string, lineKey: string) => {
    const tokenRegex = /(\[([A-Z]{2,5}\d{3,4}[A-Z]?)\s+p\.\s*(\d+)\]|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let i = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (match[2] && match[3]) {
        const code = match[2];
        const page = Number(match[3]);
        parts.push(
          <button
            key={`${lineKey}-cit-${i++}`}
            type="button"
            onClick={() => onCitationClick?.(page, code)}
            className="mx-0.5 inline-flex items-center rounded border border-pine-line bg-pine-soft px-1.5 py-0.5 font-mono text-[11px] font-medium text-pine transition hover:bg-pine hover:text-white"
          >
            {code} p. {page}
          </button>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`${lineKey}-b-${i++}`} className="font-semibold text-ink">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={`${lineKey}-i-${i++}`} className="italic">
            {token.slice(1, -1)}
          </em>
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={`${lineKey}-c-${i++}`}
            className="rounded bg-tray px-1 py-0.5 font-mono text-[12px] text-ink"
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }
    return parts;
  };

  // Split text into alternating prose and fenced code/diagram blocks
  const segments: Array<{ kind: 'prose' | 'code'; content: string; lang?: string }> = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\r?\n?([\s\S]*?)```/g;
  let lastEnd = 0;
  let m: RegExpExecArray | null;

  while ((m = fenceRegex.exec(text)) !== null) {
    if (m.index > lastEnd) {
      segments.push({ kind: 'prose', content: text.slice(lastEnd, m.index) });
    }
    segments.push({ kind: 'code', lang: m[1] || 'diagram', content: m[2].replace(/\n$/, '') });
    lastEnd = fenceRegex.lastIndex;
  }
  if (lastEnd < text.length) {
    segments.push({ kind: 'prose', content: text.slice(lastEnd) });
  }

  return (
    <div className="space-y-2 text-[13.5px] leading-relaxed text-ink-secondary">
      {segments.map((seg, sIdx) => {
        if (seg.kind === 'code') {
          return (
            <div
              key={`code-${sIdx}`}
              className="my-2 overflow-hidden rounded-lg border border-rule bg-ink text-paper"
            >
              <div className="flex items-center justify-between border-b border-ink-secondary/40 px-3 py-1.5 text-[10px] font-medium text-paper/70">
                <span>{seg.lang === 'text' || seg.lang === 'diagram' || !seg.lang ? 'Simple Diagram' : seg.lang}</span>
                <span className="font-mono text-[10px] opacity-70">monospace</span>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-[1.45] whitespace-pre text-paper thin-scrollbar">
                <code>{seg.content}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.content.split(/\r?\n/);
        return (
          <div key={`prose-${sIdx}`} className="space-y-1.5">
            {lines.map((raw, idx) => {
              const trimmed = raw.trim();
              if (!trimmed) return <div key={idx} className="h-0.5" />;
              if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
                const heading = trimmed.replace(/^#{2,3}\s+/, '');
                return (
                  <p key={idx} className="pt-1 text-[14px] font-semibold text-ink">
                    {renderInline(heading, `h-${sIdx}-${idx}`)}
                  </p>
                );
              }
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <div key={idx} className="flex gap-2 pl-1">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pine" />
                    <span>{renderInline(trimmed.slice(2), `l-${sIdx}-${idx}`)}</span>
                  </div>
                );
              }
              const numbered = trimmed.match(/^(\d+)\.\s+(.*)$/);
              if (numbered) {
                return (
                  <div key={idx} className="flex gap-2 pl-1">
                    <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-pine">
                      {numbered[1]}.
                    </span>
                    <span>{renderInline(numbered[2], `n-${sIdx}-${idx}`)}</span>
                  </div>
                );
              }
              return <p key={idx}>{renderInline(trimmed, `p-${sIdx}-${idx}`)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
};
