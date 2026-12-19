import React from 'react';

interface RichTextProps {
  text: string;
  onCitationClick?: (page: number, code: string) => void;
}

/**
 * Safe lightweight inline text formatter supporting **bold**, *italic*, `code`,
 * and clickable [YCA4001 p. 56] citation badges using React JSX only (no HTML injection).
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
            className="mx-0.5 inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-100"
          >
            {code} p. {page}
          </button>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`${lineKey}-b-${i++}`} className="font-semibold text-slate-900">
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
            className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[12px] text-slate-800"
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

  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
      {lines.map((raw, idx) => {
        const trimmed = raw.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
              <span>{renderInline(trimmed.slice(2), `l-${idx}`)}</span>
            </div>
          );
        }
        const numbered = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={idx} className="flex gap-2 pl-1">
              <span className="font-mono text-xs font-semibold text-indigo-600 mt-0.5 shrink-0">
                {numbered[1]}.
              </span>
              <span>{renderInline(numbered[2], `l-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(trimmed, `l-${idx}`)}</p>;
      })}
    </div>
  );
};
