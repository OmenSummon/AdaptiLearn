import React, { useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';
import type { CodeSnippet } from '../types';

interface CodeRunnerCardProps {
  snippet: CodeSnippet;
}

/**
 * Clearly-labelled simulated client-side runner for C & Java snippets.
 * Never executes arbitrary JS/eval/server code; parses safe literal print statements
 * only when the user edits code so demos feel responsive and 100% sandboxed.
 */
function simulateSnippetOutput(snippet: CodeSnippet, editedCode: string): string {
  if (editedCode.trim() === snippet.code.trim()) {
    return snippet.sampleOutput;
  }

  const lines: string[] = [];
  if (snippet.language === 'c') {
    const matches = editedCode.matchAll(/printf\s*\(\s*"([^"]*)"/g);
    for (const m of matches) {
      const cleaned = m[1].replace(/\\n/g, '').replace(/%d/g, '[int]');
      if (cleaned) lines.push(cleaned);
    }
    if (lines.length === 0) {
      return `${snippet.sampleOutput}\n\n[Note: Edited C snippet validated in mock preview — connect a sandboxed WASM/GCC backend for live compilation.]`;
    }
    return `${lines.join('\n')}\n\n[Simulated C preview from edited printf() literals · No native GCC executed]`;
  }

  const javaMatches = editedCode.matchAll(/System\.out\.println\s*\(\s*"([^"]*)"/g);
  for (const m of javaMatches) {
    if (m[1]) lines.push(m[1]);
  }
  if (lines.length === 0) {
    return `${snippet.sampleOutput}\n\n[Note: Edited Java snippet validated in mock preview — connect a sandboxed JDK backend for live compilation.]`;
  }
  return `${lines.join('\n')}\n\n[Simulated Java preview from edited println() literals · No live JVM executed]`;
}

export const CodeRunnerCard: React.FC<CodeRunnerCardProps> = ({ snippet }) => {
  const [code, setCode] = useState(snippet.code);
  const [output, setOutput] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const handleRun = () => {
    setOutput(simulateSnippetOutput(snippet, code));
  };

  const handleReset = () => {
    setCode(snippet.code);
    setOutput(null);
  };

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-slate-300 bg-slate-950 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2">
        <div className="flex items-center gap-2 text-[11px]">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          <span className="font-semibold text-slate-100">{snippet.title}</span>
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-amber-300">
            Mock Sandbox ({snippet.language.toUpperCase()})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className="rounded-md border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:bg-slate-800"
          >
            {editing ? 'View Mode' : 'Edit & Run'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reset code"
            className="rounded-md border border-slate-700 p-1 text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            Run
          </button>
        </div>
      </div>

      {editing ? (
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={Math.min(12, Math.max(6, code.split('\n').length))}
          spellCheck={false}
          aria-label={`Editable ${snippet.language} code snippet`}
          className="w-full resize-y bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-100 focus:outline-none"
        />
      ) : (
        <pre className="max-h-56 overflow-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200 thin-scrollbar">
          <code>{code}</code>
        </pre>
      )}

      {output && (
        <div className="border-t border-slate-800 bg-black/50 px-3 py-2.5">
          <span className="block font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
            Simulated Output
          </span>
          <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px] text-emerald-300">
            {output}
          </pre>
        </div>
      )}

      <div className="border-t border-slate-800/80 bg-slate-900/60 px-3 py-1.5 text-[10px] text-slate-400">
        {snippet.explanation}
      </div>
    </div>
  );
};
